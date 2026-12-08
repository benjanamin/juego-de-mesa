/*
 * "No lo Digas" con varios celulares.
 *
 * El ANFITRIÓN (quien crea la sala) guarda el estado real de la partida y es el
 * único que lo cambia. Cada celular (incluido el del anfitrión) recibe una
 * "vista" filtrada según su rol — así quien adivina nunca recibe la palabra —
 * y manda acciones (correcto, tabú, pasar...).
 *
 * Rutas:  #/sala            → crear sala (anfitrión)
 *         #/unirse/CODIGO   → entrar a una sala (invitado)
 */
(function () {
  'use strict';
  const { Store, esc, barajar, vibrar, mantenerPantalla } = App.util;
  const N = App.tabuNucleo;
  const Red = App.red;
  const VIGENCIA = 3 * 60 * 60 * 1000; // una sala guardada se puede recuperar por 3 horas

  let app = null;

  // =====================================================================
  //  Sesión: lo que comparten anfitrión e invitado en este aparato
  // =====================================================================
  let ses = null;
  /*
   * ses = {
   *   rol: 'anfitrion' | 'invitado', yo, codigo,
   *   v: última vista recibida, desfase: reloj del anfitrión − reloj local,
   *   conectado, motivo, ultimoEvento, fasePintada, reloj (intervalo), liberar (wake lock),
   *   red, host (solo anfitrión: estado autoritativo)
   * }
   */

  function cerrarSesion() {
    if (!ses) return;
    clearInterval(ses.reloj);
    if (ses.tick) clearInterval(ses.tick);
    if (ses.red) ses.red.cerrar();
    if (ses.liberar) ses.liberar();
    if (ses.oido) { ses.oido.detener(); ses.oido = null; }
    app.setModoJuego(false);
    ses = null;
  }

  function hacer(accion) {
    if (!ses) return;
    if (ses.rol === 'anfitrion') accionHost(ses.yo, accion);
    else if (ses.red) ses.red.enviar(Object.assign({ t: 'acc' }, accion));
  }

  /** Pide un nombre (y código si hace falta). Devuelve por callback. */
  function pantallaNombre({ titulo, codigo, pedirCodigo, boton }, listo) {
    app.render(`
      <section class="card entrar-sala">
        <h2>${titulo}</h2>
        <form id="f" class="form-sala">
          ${pedirCodigo ? `
            <label>Código de la sala
              <input class="input input-codigo" id="codigo" value="${esc(codigo || '')}" maxlength="4"
                autocomplete="off" autocapitalize="characters" placeholder="ABCD" required>
            </label>` : ''}
          <label>Tu nombre
            <input class="input" id="nombre" value="${esc(Store.get('miNombre', ''))}" maxlength="20"
              autocomplete="nickname" placeholder="Ej: Cata" required>
          </label>
          <button class="btn btn-primario btn-grande">${boton}</button>
        </form>
        ${!Red.disponible() ? '<p class="aviso">⚠️ No se pudo cargar el módulo de conexión. Revisa tu internet y recarga.</p>' : ''}
        ${location.protocol === 'file:' ? `<p class="aviso">⚠️ La app está abierta como archivo local.
          Para jugar con varios celulares tiene que estar publicada en internet (https), por ejemplo en GitHub Pages.</p>` : ''}
      </section>
    `, raiz => {
      const inpCodigo = raiz.querySelector('#codigo');
      const inpNombre = raiz.querySelector('#nombre');
      (inpCodigo && !inpCodigo.value ? inpCodigo : inpNombre).focus();
      if (inpCodigo) inpCodigo.addEventListener('input', () => { inpCodigo.value = Red.normalizarCodigo(inpCodigo.value); });
      raiz.querySelector('#f').addEventListener('submit', e => {
        e.preventDefault();
        const nombre = inpNombre.value.trim().slice(0, 20);
        const cod = inpCodigo ? Red.normalizarCodigo(inpCodigo.value) : codigo;
        if (!nombre) { inpNombre.focus(); return; }
        if (inpCodigo && cod.length !== 4) { alert('El código tiene 4 letras.'); inpCodigo.focus(); return; }
        if (!Red.disponible()) { alert('No se pudo cargar el módulo de conexión. Revisa tu internet y recarga la página.'); return; }
        Store.set('miNombre', nombre);
        app.sonido.desbloquear();
        listo(nombre, cod);
      });
    });
  }

  function iniciarSesion(datos) {
    ses = Object.assign({
      v: null, desfase: 0, conectado: false, motivo: null,
      ultimoEvento: null, fasePintada: null, ultimoSeg: null
    }, datos);
    ses.liberar = mantenerPantalla();
    ses.reloj = setInterval(actualizarReloj, 200);
    app.alSalir(() => {
      if (ses && ses.rol === 'anfitrion') Store.quitar('tabu.online');
      try { sessionStorage.removeItem('jdm.enSala'); } catch (e) { /* nada */ }
      cerrarSesion();
    });
    app.setGuardia(() => confirm(ses && ses.rol === 'anfitrion'
      ? '¿Cerrar la sala? Los demás quedarán desconectados.'
      : '¿Salir de la sala?'));
    // Si se recargó la página no hubo toque para activar el audio: se activa con el primero
    document.addEventListener('pointerdown', () => app.sonido.desbloquear(), { once: true });
  }

  // =====================================================================
  //  ANFITRIÓN
  // =====================================================================
  function abrirAnfitrion(a) {
    app = a;
    cerrarSesion();
    const guardada = Store.get('tabu.online', null);
    const recuperable = guardada && guardada.sala && Date.now() - guardada.guardado < VIGENCIA;

    if (recuperable) return crearSala(guardada.sala, guardada.guardado);

    pantallaNombre({ titulo: '📡 Crear sala', boton: 'Crear sala ▶' }, nombre => {
      const yo = Red.miId();
      crearSala({
        codigo: Red.codigoNuevo(),
        anfitrionId: yo,
        cfg: N.cargarConfig(),
        equipos: equiposDeApp(),
        jugadores: [{ id: yo, nombre, equipoId: null, conectado: true }],
        fase: 'sala',
        partida: null,
        turno: null,
        evento: { n: 0, tipo: null },
        registrada: false
      });
    });
  }

  const equiposDeApp = () => app.equipos.map(e => ({ id: e.id, nombre: e.nombre, color: e.color }));

  function crearSala(sala, guardadoEn) {
    const yo = Red.miId();
    // Si el anfitrión volvió desde otra pestaña, se le asigna su nuevo id
    if (sala.anfitrionId !== yo) {
      const viejo = sala.anfitrionId;
      const h = sala.jugadores.find(j => j.id === viejo);
      if (h) h.id = yo;
      if (sala.turno) {
        if (sala.turno.describeId === viejo) sala.turno.describeId = yo;
        if (sala.turno.vigiaId === viejo) sala.turno.vigiaId = yo;
      }
      sala.anfitrionId = yo;
    }
    // Al recuperar: todos figuran desconectados hasta que vuelvan, y el turno en curso se pausa
    sala.jugadores.forEach(j => { j.conectado = j.id === yo; });
    if (guardadoEn && sala.fase === 'turno' && sala.turno && !sala.turno.pausado) {
      sala.turno.restante = Math.max(5000, sala.turno.terminaEn - guardadoEn);
      sala.turno.pausado = true;
      sala.turno.motivo = 'El anfitrión se reconectó';
    }
    if (sala.fase === 'sala') sala.equipos = equiposDeApp();
    const yoJ = sala.jugadores.find(j => j.id === yo);
    if (yoJ && !yoJ.equipoId && sala.fase === 'sala') yoJ.equipoId = equipoMasChico(sala);

    iniciarSesion({ rol: 'anfitrion', yo, codigo: sala.codigo, host: sala, conectado: false, motivo: 'abriendo' });

    ses.red = Red.anfitrion(sala.codigo, {
      alListo() { ses.conectado = true; ses.motivo = null; difundir(); },
      alError(tipo) { ses.motivo = tipo; if (tipo !== 'ocupado') ses.conectado = false; pintar(); },
      alEntrar(id, nombre) { jugadorEntra(id, nombre); },
      alSalir(id) { jugadorSale(id); },
      alMensaje(id, msg) { if (msg.t === 'acc') accionHost(id, msg); }
    });
    // Revisa el fin del tiempo
    ses.tick = setInterval(() => {
      const s = ses && ses.host;
      if (s && s.fase === 'turno' && !s.turno.pausado && Date.now() >= s.turno.terminaEn) {
        finTurno(true);
        difundir();
      }
    }, 200);
    difundir();
  }

  // ----- Ayudantes del estado del anfitrión -----
  const H = () => ses.host;
  const jugador = id => H().jugadores.find(j => j.id === id);
  const equiposEnJuego = () => (H().partida ? H().partida.equipos : H().equipos);

  function equipoMasChico(sala) {
    const lista = sala.partida ? sala.partida.equipos : sala.equipos;
    if (!lista.length) return null;
    const cuenta = id => sala.jugadores.filter(j => j.equipoId === id).length;
    return lista.slice().sort((a, b) => cuenta(a.id) - cuenta(b.id))[0].id;
  }

  function nombreLibre(nombre, idPropio) {
    const usados = H().jugadores.filter(j => j.id !== idPropio).map(j => j.nombre.toLowerCase());
    let n = nombre || 'Jugador', k = 2;
    while (usados.includes(n.toLowerCase())) n = `${nombre} ${k++}`;
    return n;
  }

  function jugadorEntra(id, nombre) {
    const s = H();
    let j = s.jugadores.find(x => x.id === id);
    if (!j) {
      // ¿Alguien que se cayó y volvió desde otra pestaña? Se reconoce por el nombre
      const previo = s.jugadores.find(x => !x.conectado && x.nombre.toLowerCase() === nombre.toLowerCase());
      if (previo) {
        const viejo = previo.id;
        previo.id = id;
        if (s.turno) {
          if (s.turno.describeId === viejo) s.turno.describeId = id;
          if (s.turno.vigiaId === viejo) s.turno.vigiaId = id;
        }
        j = previo;
      } else {
        j = { id, nombre: nombreLibre(nombre, id), equipoId: null, conectado: true };
        // En la sala de espera se ubica solo en el equipo más chico; a mitad de partida entra mirando
        if (s.fase === 'sala') j.equipoId = equipoMasChico(s);
        s.jugadores.push(j);
      }
    }
    j.conectado = true;
    if (s.fase === 'pre' && !s.turno.describeId) prepararTurno();
    difundir();
  }

  function jugadorSale(id) {
    const s = H();
    const j = jugador(id);
    if (!j) return;
    j.conectado = false;
    const t = s.turno;
    if (t && t.describeId === id) {
      if (s.fase === 'turno' && !t.pausado) pausar(`${j.nombre} se desconectó`);
      if (s.fase === 'pre') prepararTurno();
    }
    difundir();
  }

  function moverJugador(id) {
    const s = H();
    const j = jugador(id);
    if (!j) return;
    const destinos = equiposEnJuego().map(e => e.id).concat(null);
    j.equipoId = destinos[(destinos.indexOf(j.equipoId) + 1) % destinos.length];
    if (s.fase === 'pre') prepararTurno();
  }

  function repartir() {
    const s = H();
    const gente = barajar(s.jugadores.filter(j => j.conectado));
    const orden = barajar(s.equipos.slice());
    gente.forEach((j, i) => { j.equipoId = orden[i % orden.length].id; });
  }

  // ----- Partida -----
  function nuevaPartida() {
    const s = H();
    const conGente = s.equipos.filter(e => s.jugadores.some(j => j.equipoId === e.id));
    s.cfg = N.cargarConfig(); // por si cambió los ajustes
    const p = {
      config: Object.assign({}, s.cfg),
      equipos: conGente.map(e => Object.assign({}, e)),
      puntos: {},
      turno: 0,
      mazo: [],
      historial: [],
      desempate: false,
      cuentaDescribe: {},
      cuentaVigia: 0
    };
    p.equipos.forEach(e => { p.puntos[e.id] = 0; });
    // Gente sin equipo o en equipos vacíos queda mirando
    s.jugadores.forEach(j => { if (!p.equipos.some(e => e.id === j.equipoId)) j.equipoId = null; });
    s.partida = p;
    s.registrada = false;
    prepararTurno();
  }

  /** Elige a quién le toca describir (rota dentro del equipo) y quién vigila (rota entre los demás). */
  function prepararTurno() {
    const s = H(), p = s.partida;
    const eq = p.equipos[p.turno % p.equipos.length];
    const miembros = s.jugadores.filter(j => j.equipoId === eq.id);
    const k = p.cuentaDescribe[eq.id] || 0;
    let describe = null;
    for (let i = 0; i < miembros.length; i++) {
      const j = miembros[(k + i) % miembros.length];
      if (j.conectado) { describe = j; break; }
    }
    const rivales = s.jugadores.filter(j => j.conectado && j.equipoId && j.equipoId !== eq.id);
    const vigia = rivales.length ? rivales[p.cuentaVigia % rivales.length] : null;
    s.turno = {
      equipoId: eq.id,
      describeId: describe ? describe.id : null,
      vigiaId: vigia ? vigia.id : null,
      cartas: [], pasesUsados: 0,
      terminaEn: 0, restante: p.config.duracion * 1000,
      pausado: false, motivo: null, porTiempo: false, bloqueo: 0
    };
    s.fase = 'pre';
  }

  function nuevaCarta() {
    const s = H();
    const c = N.sacarCarta(s.partida);
    s.turno.cartas.push({ palabra: c.palabra, alias: c.alias || [], prohibidas: c.prohibidas, categoria: c.categoria, icono: c.icono, img: c.img || null, estado: 'pendiente' });
  }

  function evento(tipo) { const s = H(); s.evento = { n: s.evento.n + 1, tipo }; }

  function pausar(motivo) {
    const t = H().turno;
    t.restante = Math.max(0, t.terminaEn - Date.now());
    t.pausado = true;
    t.motivo = motivo || null;
  }

  function finTurno(porTiempo) {
    const s = H();
    s.turno.porTiempo = !!porTiempo;
    s.turno.pausado = false;
    s.fase = 'resumen';
    evento('fin');
  }

  function cerrarTurno(sumar) {
    const s = H(), p = s.partida, t = s.turno;
    if (sumar) {
      const pts = N.puntosDe(t.cartas, p.config);
      p.puntos[t.equipoId] += pts;
      p.historial.push({
        equipo: t.equipoId, puntos: pts,
        aciertos: t.cartas.filter(c => c.estado === 'ok').length,
        tabues: t.cartas.filter(c => c.estado === 'tabu').length
      });
    }
    const miembros = s.jugadores.filter(j => j.equipoId === t.equipoId);
    const idx = miembros.findIndex(j => j.id === t.describeId);
    p.cuentaDescribe[t.equipoId] = idx >= 0 ? idx + 1 : (p.cuentaDescribe[t.equipoId] || 0) + 1;
    p.cuentaVigia++;
    p.turno++;
    if (N.verificarFin(p)) terminarPartida();
    else prepararTurno();
  }

  function terminarPartida() {
    const s = H(), p = s.partida;
    s.fase = 'final';
    if (!s.registrada) {
      s.registrada = true;
      const max = Math.max(...p.equipos.map(e => p.puntos[e.id]));
      const ganadores = p.equipos.filter(e => p.puntos[e.id] === max);
      app.registrarPartida('tabu', 'No lo Digas',
        p.equipos.map(e => ({ id: e.id, nombre: e.nombre, color: e.color, puntos: p.puntos[e.id] })),
        ganadores.length === 1 ? [ganadores[0].id] : []);
    }
    evento('victoria');
  }

  /** Lado de un jugador en el turno actual: el equipo que juega o los rivales. */
  function ladoDe(j) {
    const t = H().turno;
    if (!t || !j || !j.equipoId) return null;
    return j.equipoId === t.equipoId ? 'turno' : 'rival';
  }
  const otroLado = lado => (lado === 'turno' ? 'rival' : 'turno');
  const hayAlguienDelLado = lado => H().jugadores.some(j => j.conectado && ladoDe(j) === lado);

  /** Todas las acciones pasan por aquí (las del anfitrión y las que llegan por la red). */
  function accionHost(jid, a) {
    const s = H();
    if (!s) return;
    const j = jugador(jid);
    if (!j) return;
    const esHost = jid === s.anfitrionId;
    const t = s.turno;
    const esDescribe = !!t && t.describeId === jid;
    const manda = esHost || esDescribe;
    const ahora = Date.now();

    switch (a.a) {
      // --- Sala de espera / gente ---
      case 'mover':
        if (!esHost || !['sala', 'pre', 'final'].includes(s.fase)) return;
        moverJugador(a.id);
        break;
      case 'quitar': {
        const x = jugador(a.id);
        if (!esHost || !x || x.conectado || x.id === s.anfitrionId) return;
        if (t && (t.describeId === x.id || t.vigiaId === x.id) && s.fase !== 'pre') return;
        s.jugadores = s.jugadores.filter(y => y !== x);
        if (s.fase === 'pre') prepararTurno();
        break;
      }
      case 'repartir':
        if (!esHost || s.fase !== 'sala') return;
        repartir();
        break;
      case 'agregarEquipo':
        if (!esHost || s.fase !== 'sala') return;
        if (!app.agregarEquipo()) return;
        s.equipos = equiposDeApp();
        break;
      case 'empezarPartida': {
        if (!esHost || s.fase !== 'sala') return;
        const conGente = s.equipos.filter(e => s.jugadores.some(x => x.equipoId === e.id));
        if (conGente.length < 2) { alert('Se necesitan al menos 2 equipos con gente.'); return; }
        nuevaPartida();
        break;
      }

      // --- Antes del turno ---
      case 'empezar':
        if (s.fase !== 'pre' || !manda || !t.describeId) return;
        t.terminaEn = ahora + t.restante;
        nuevaCarta();
        s.fase = 'turno';
        evento('inicio');
        break;
      case 'saltar':
        if (!esHost || s.fase !== 'pre') return;
        cerrarTurno(false);
        break;
      case 'terminar':
        if (!esHost || s.fase !== 'pre') return;
        terminarPartida();
        break;

      // --- Turno en juego ---
      case 'ok':
      case 'pase':
      case 'tabu': {
        if (s.fase !== 'turno' || t.pausado || ahora < t.bloqueo) return;
        const esRival = j.equipoId !== t.equipoId; // otros equipos (y quien mira) pueden cantar tabú
        if (a.a === 'tabu' ? !(esDescribe || esRival) : !esDescribe) return;
        const cfg = s.partida.config;
        if (a.a === 'pase' && cfg.pases !== -1 && t.pasesUsados >= cfg.pases) return;
        t.bloqueo = ahora + 350; // evita dobles toques (y que dos personas canten el mismo tabú)
        t.cartas[t.cartas.length - 1].estado = a.a;
        if (a.a === 'pase') t.pasesUsados++;
        if (a.a === 'tabu' && !esDescribe) t.cartas[t.cartas.length - 1].canto = j.nombre;
        nuevaCarta();
        evento(a.a);
        break;
      }
      // 🎤 Lo que escuchó el celular de alguien que adivina: se compara aquí (la palabra nunca sale del anfitrión)
      // 🎤 Lo que escuchó un micrófono. NO marca nada: solo genera un aviso (podría haber escuchado mal).
      // La palabra nunca sale del anfitrión hacia quienes adivinan: se compara aquí.
      case 'oir': {
        if (s.fase !== 'turno' || t.pausado || !s.partida.config.voz || +a.n !== t.cartas.length) return;
        const adivina = j.equipoId === t.equipoId && !esDescribe;
        if (!esDescribe && !adivina) return;
        const carta = t.cartas[t.cartas.length - 1];
        const avisados = carta.avisosVoz || (carta.avisosVoz = []);
        const encontrados = App.voz.detectar(App.voz.normalizar(String(a.texto || '').slice(0, 300)), carta)
          .filter(d => (adivina ? d.tipo === 'palabra' : true));
        const nuevo = encontrados.find(d => !avisados.includes((adivina ? 'A:' : 'D:') + d.termino));
        if (!nuevo) return;
        avisados.push((adivina ? 'A:' : 'D:') + nuevo.termino);
        const alerta = {
          id: (t.alerta ? t.alerta.id : 0) + 1, n: t.cartas.length, at: ahora,
          tipo: adivina ? 'acierto' : nuevo.tipo, termino: nuevo.termino, quien: j.nombre
        };
        if (adivina) {
          t.alerta = alerta;
          t.ultimoAcierto = { n: t.cartas.length, at: ahora };
          break;
        }
        // Lo escuchó el celular de quien describe. Si es la palabra, puede que la haya gritado alguien
        // que adivina: se espera un poco y, si un celular de los que adivinan también la escuchó, no se avisa.
        if (nuevo.tipo === 'palabra') {
          setTimeout(() => {
            const s2 = ses && ses.host, t2 = s2 && s2.turno;
            if (!t2 || t2 !== t || s2.fase !== 'turno' || t2.cartas.length !== alerta.n) return;
            if (t2.ultimoAcierto && t2.ultimoAcierto.n === alerta.n && Math.abs(t2.ultimoAcierto.at - alerta.at) < 3000) return;
            alerta.id = (t2.alerta ? t2.alerta.id : 0) + 1;
            alerta.at = Date.now();
            t2.alerta = alerta;
            difundir();
          }, 1500);
          return;
        }
        t.alerta = alerta;
        break;
      }
      case 'pausa':
        if (s.fase !== 'turno' || t.pausado || !manda) return;
        pausar(`Pausado por ${j.nombre}`);
        break;
      case 'reanudar':
        if (s.fase !== 'turno' || !t.pausado || !manda) return;
        t.terminaEn = ahora + t.restante;
        t.pausado = false;
        t.motivo = null;
        break;
      case 'cortar':
        if (s.fase !== 'turno' || !manda) return;
        finTurno(false);
        break;

      // --- Resumen ---
      // Cualquiera de un equipo propone cambios; los tiene que aceptar alguien del otro lado
      case 'proponer': {
        if (s.fase !== 'resumen' || t.propuesta) return;
        const lado = ladoDe(j);
        if (!lado || !a.cambios || typeof a.cambios !== 'object') return;
        const cambios = {};
        Object.keys(a.cambios).forEach(i => {
          const c = t.cartas[+i], est = a.cambios[i];
          if (c && N.CICLO.includes(est) && c.estado !== est) cambios[+i] = est;
        });
        if (!Object.keys(cambios).length) return;
        t.propuesta = { por: jid, lado, cambios };
        evento('propuesta');
        break;
      }
      case 'aceptar': {
        const pr = t && t.propuesta;
        if (s.fase !== 'resumen' || !pr) return;
        const lado = ladoDe(j);
        if (!((lado && lado !== pr.lado) || (esHost && !hayAlguienDelLado(otroLado(pr.lado))))) return;
        Object.keys(pr.cambios).forEach(i => { t.cartas[+i].estado = pr.cambios[i]; });
        t.propuesta = null;
        evento('ok');
        break;
      }
      case 'rechazar': {
        const pr = t && t.propuesta;
        if (s.fase !== 'resumen' || !pr) return;
        const lado = ladoDe(j);
        if (!(jid === pr.por || (lado && lado !== pr.lado) || esHost)) return;
        t.propuesta = null;
        evento('tabu');
        break;
      }
      case 'confirmar':
        if (s.fase !== 'resumen' || !manda || t.propuesta) return;
        cerrarTurno(true);
        break;

      // --- Final ---
      case 'revancha':
        if (!esHost || s.fase !== 'final') return;
        s.equipos = s.partida.equipos.map(e => {
          const real = app.equipo(e.id);
          return real ? { id: real.id, nombre: real.nombre, color: real.color } : e;
        });
        nuevaPartida();
        break;
      case 'volverSala':
        if (!esHost || !['final', 'pre'].includes(s.fase)) return;
        if (s.fase === 'pre' && !confirm('¿Volver a la sala? Se pierde la partida en curso.')) return;
        s.fase = 'sala';
        s.partida = null;
        s.turno = null;
        s.equipos = equiposDeApp();
        s.jugadores.forEach(x => { if (!s.equipos.some(e => e.id === x.equipoId)) x.equipoId = null; });
        break;
      default:
        return;
    }
    difundir();
  }

  /** Arma lo que ve cada jugador. Quien adivina nunca recibe la palabra en juego. */
  function vista(jid) {
    const s = H(), p = s.partida, t = s.turno;
    const j = jugador(jid) || {};
    const v = {
      fase: s.fase,
      codigo: s.codigo,
      yo: jid,
      esHost: jid === s.anfitrionId,
      anfitrion: (jugador(s.anfitrionId) || {}).nombre,
      miEquipo: j.equipoId || null,
      jugadores: s.jugadores.map(x => ({ id: x.id, nombre: x.nombre, equipoId: x.equipoId, conectado: x.conectado })),
      equipos: equiposEnJuego().map(e => ({ id: e.id, nombre: e.nombre, color: e.color, puntos: p ? p.puntos[e.id] : null })),
      cfg: { duracion: s.cfg.duracion, pases: s.cfg.pases, fin: s.cfg.fin, tabuResta: s.cfg.tabuResta, paseResta: s.cfg.paseResta, voz: !!s.cfg.voz },
      evento: s.evento
    };
    if (p) {
      const n = p.equipos.length;
      const ronda = Math.floor(p.turno / n) + 1;
      const fin = N.FINES[p.config.fin];
      v.cfg = Object.assign(v.cfg, {
        duracion: p.config.duracion, pases: p.config.pases, fin: p.config.fin,
        tabuResta: p.config.tabuResta, paseResta: p.config.paseResta, voz: !!p.config.voz
      });
      v.textoRonda = fin.tipo === 'rondas'
        ? `Ronda ${ronda} de ${Math.max(fin.valor, ronda)}`
        : `Ronda ${ronda} · Meta: ${fin.valor} pts`;
      v.desempate = p.desempate;
    }
    if (t && ['pre', 'turno', 'resumen'].includes(s.fase)) {
      const nombre = id => (jugador(id) || {}).nombre || null;
      const cfg = p.config;
      v.turno = {
        equipoId: t.equipoId,
        describeId: t.describeId, describe: nombre(t.describeId),
        vigiaId: t.vigiaId, vigia: nombre(t.vigiaId),
        pausado: t.pausado, motivo: t.motivo,
        restante: t.pausado || s.fase === 'pre' ? t.restante : null,
        terminaEn: t.terminaEn,
        pts: N.puntosDe(t.cartas, cfg),
        aciertos: t.cartas.filter(c => c.estado === 'ok').length,
        pasesRestantes: cfg.pases === -1 ? -1 : cfg.pases - t.pasesUsados,
        porTiempo: t.porTiempo,
        nCarta: t.cartas.length   // para saber cuándo cambió la carta (sin revelar cuál es)
      };
      const al = t.alerta;
      if (s.fase === 'turno' && al && al.n === t.cartas.length && Date.now() - al.at < 6000) {
        const soyDescribe = jid === t.describeId;
        const soyAdivina = j.equipoId === t.equipoId && !soyDescribe;
        const desc = (jugador(t.describeId) || {}).nombre || 'Quien describe';
        let texto = null, clase = 'voz-tabu';
        if (al.tipo === 'acierto') {
          if (soyDescribe) { texto = `🎤 ${al.quien} dijo «${al.termino}» — si está bien, marca ✓ Correcto`; clase = 'voz-ok'; }
          else if (!soyAdivina) { texto = `🎤 ${al.quien} dijo «${al.termino}»`; clase = 'voz-ok'; }
        } else if (soyAdivina) {
          texto = `⚠️ Ojo: parece que ${desc} dijo una palabra prohibida`;   // sin decir cuál: sería una pista
        } else if (!soyDescribe) {
          texto = al.tipo === 'palabra'
            ? `⚠️ ${desc} dijo «${al.termino}», ¡la palabra misma! — ¿Tabú?`
            : `⚠️ ${desc} dijo «${al.termino}» (prohibida) — ¿Tabú?`;
        }
        if (texto) v.turno.alerta = { id: al.id, texto, clase, at: al.at };
      }
      const veCarta = jid === t.describeId || j.equipoId !== t.equipoId;
      if (s.fase === 'turno' && veCarta && t.cartas.length) {
        const c = t.cartas[t.cartas.length - 1];
        v.turno.carta = { palabra: c.palabra, alias: c.alias || [], prohibidas: c.prohibidas, categoria: c.categoria, icono: c.icono, img: c.img || null, n: t.cartas.length };
      }
      if (s.fase === 'resumen') {
        v.turno.cartas = t.cartas.map(c => ({ palabra: c.palabra, estado: c.estado, canto: c.canto || null, voz: c.voz || null }));
        v.turno.miLado = ladoDe(j);
        const pr = t.propuesta;
        if (pr) {
          const conCambios = t.cartas.map((c, i) => ({ estado: pr.cambios[i] || c.estado }));
          v.turno.propuesta = {
            por: pr.por, porNombre: (jugador(pr.por) || {}).nombre || '', lado: pr.lado, cambios: pr.cambios,
            ptsNuevos: N.puntosDe(conCambios, cfg),
            puedoAceptar: (!!v.turno.miLado && v.turno.miLado !== pr.lado) || (jid === s.anfitrionId && !hayAlguienDelLado(otroLado(pr.lado))),
            puedoRechazar: jid === pr.por || (!!v.turno.miLado && v.turno.miLado !== pr.lado) || jid === s.anfitrionId
          };
        }
      }
    }
    if (s.fase === 'final' && p) {
      v.final = p.equipos.map(e => {
        const h = p.historial.filter(x => x.equipo === e.id);
        return {
          id: e.id, nombre: e.nombre, color: e.color, puntos: p.puntos[e.id],
          aciertos: h.reduce((a, x) => a + x.aciertos, 0),
          tabues: h.reduce((a, x) => a + x.tabues, 0)
        };
      }).sort((a, b) => b.puntos - a.puntos);
    }
    return v;
  }

  function difundir() {
    if (!ses || ses.rol !== 'anfitrion') return;
    const s = H();
    const ahora = Date.now();
    s.jugadores.forEach(j => {
      if (j.id !== ses.yo && j.conectado) ses.red && ses.red.enviarA(j.id, { t: 'estado', v: vista(j.id), ahora });
    });
    Store.set('tabu.online', { sala: s, guardado: ahora });
    ses.v = vista(ses.yo);
    pintar();
  }

  // =====================================================================
  //  INVITADO
  // =====================================================================
  function abrirInvitado(a, codigo) {
    app = a;
    cerrarSesion();
    codigo = Red.normalizarCodigo(codigo);
    let auto = false;
    try { auto = !!codigo && sessionStorage.getItem('jdm.enSala') === codigo && !!Store.get('miNombre', ''); } catch (e) { /* nada */ }

    const conectar = (nombre, cod) => {
      try { sessionStorage.setItem('jdm.enSala', cod); } catch (e) { /* nada */ }
      if (location.hash !== '#/unirse/' + cod) history.replaceState(null, '', '#/unirse/' + cod);
      const yo = Red.miId();
      iniciarSesion({ rol: 'invitado', yo, codigo: cod, motivo: 'conectando' });
      // Los manejadores se pueden reemplazar: si la sala es de otro juego, ese juego toma la conexión
      const h = {
        alConexion(ok, motivo) {
          if (!ses) return;
          ses.conectado = ok;
          ses.motivo = ok ? null : motivo;
          if (motivo === 'navegador') ses.v = null;
          pintar();
        },
        alMensaje(msg) {
          if (!ses) return;
          const otro = msg.juego && msg.juego !== 'tabu' && App.salasJuegos && App.salasJuegos[msg.juego];
          if (otro) {
            const red = ses.red;
            ses.red = null;     // la conexión sigue viva: se la lleva el otro juego
            cerrarSesion();
            otro.tomar(app, { red, h, codigo: cod, yo, msg });
            return;
          }
          if (typeof msg.ahora === 'number') ses.desfase = msg.ahora - Date.now();
          if (msg.t === 'estado') { ses.v = msg.v; pintar(); }
        }
      };
      ses.red = Red.invitado(cod, { id: yo, nombre }, h);
      pintar();
    };

    if (auto) conectar(Store.get('miNombre', ''), codigo);
    else pantallaNombre({ titulo: '🔗 Unirse a una sala', codigo, pedirCodigo: true, boton: 'Entrar ▶' }, conectar);
  }

  // =====================================================================
  //  PANTALLAS (las mismas para anfitrión e invitado)
  // =====================================================================
  const MOTIVOS = {
    abriendo: 'Abriendo la sala…',
    conectando: 'Conectando…',
    ocupado: 'Recuperando el código de la sala… (puede tardar unos segundos)',
    'sin-anfitrion': 'No encontramos la sala. Revisa el código y que el anfitrión tenga la app abierta. Reintentando…',
    red: 'Se cortó la conexión. Reintentando…',
    lento: 'La conexión está lenta. Reintentando…',
    navegador: 'Este navegador no permite jugar en red. Prueba con Chrome, Safari o Firefox actualizados.'
  };

  function pintar() {
    if (!ses || !app) return;
    const v = ses.v;

    // Aún sin estado (invitado conectándose)
    if (!v) {
      app.setModoJuego(false);
      ses.fasePintada = null;
      app.render(`
        <div class="sala-espera">
          <div class="spinner"></div>
          <h2>Sala ${esc(ses.codigo)}</h2>
          <p class="ayuda centrado">${esc(MOTIVOS[ses.motivo] || MOTIVOS.conectando)}</p>
          <button type="button" class="btn btn-sec" data-ir="#/">Cancelar</button>
        </div>`);
      return;
    }

    sonidos(v);
    const al = v.turno && v.turno.alerta;
    if (al && al.id !== ses.ultimaAlerta) {
      ses.ultimaAlerta = al.id;
      app.sonido.pase();
      vibrar([80, 50, 80]);
    }
    app.setModoJuego(v.fase === 'turno');
    if (v.fase !== 'resumen' || !ses.borrador) ses.borrador = {};
    // Borra del borrador lo que ya coincide con el resultado oficial
    if (v.fase === 'resumen') Object.keys(ses.borrador).forEach(i => {
      const c = v.turno.cartas[+i];
      if (!c || c.estado === ses.borrador[i]) delete ses.borrador[i];
    });
    // Los demás celulares piden el permiso cuando la partida empieza (solo si la voz está activada)
    if (v.fase !== 'sala' && v.cfg.voz && v.miEquipo && !ses.permisoPedido && App.voz && App.voz.disponible()) {
      ses.permisoPedido = true;
      App.voz.pedirPermiso().then(ok => { if (!ok && ses) { ses.vozFallo = true; pintar(); } });
    }
    controlarVoz(v);

    const mismaFase = ses.fasePintada === v.fase;
    const y = window.scrollY;
    const html = ({ sala: htmlSala, pre: htmlPre, turno: htmlTurno, resumen: htmlResumen, final: htmlFinal })[v.fase](v);
    app.render(html + bannerConexion(), raiz => {
      raiz.addEventListener('click', e => {
        const borr = e.target.closest('[data-borr]');
        if (borr) { tocarBorrador(+borr.dataset.borr); return; }
        const b = e.target.closest('[data-acc]');
        if (!b || b.disabled) return;
        app.sonido.desbloquear();
        if (b.dataset.acc === 'proponer') {
          hacer({ a: 'proponer', cambios: ses.borrador });
          ses.borrador = {};
          return;
        }
        if (b.dataset.acc === 'descartar') { ses.borrador = {}; pintar(); return; }
        // Al empezar la partida, el anfitrión da permiso de micrófono (solo si la voz está activada)
        if (b.dataset.acc === 'empezarPartida' && N.cargarConfig().voz && App.voz && App.voz.disponible()) {
          ses.permisoPedido = true;
          App.voz.pedirPermiso().then(() => hacer({ a: 'empezarPartida' }));
          return;
        }
        hacer({ a: b.dataset.acc, id: b.dataset.id, i: b.dataset.i });
      });
      montarExtras(raiz, v);
      N.cargarImagenes(raiz);
    });
    if (mismaFase) window.scrollTo(0, y);
    ses.fasePintada = v.fase;
    ses.ultimoSeg = null;
    actualizarReloj();
  }

  function bannerConexion() {
    if (ses.conectado || !ses.v) return '';
    return `<div class="banner-red">🔌 ${esc(MOTIVOS[ses.motivo] || MOTIVOS.red)}</div>`;
  }

  /** Sonido y vibración cuando el anfitrión avisa de algo nuevo. */
  function sonidos(v) {
    const e = v.evento;
    if (!e) return;
    if (ses.ultimoEvento === null) { ses.ultimoEvento = e.n; return; }
    if (e.n <= ses.ultimoEvento) return;
    ses.ultimoEvento = e.n;
    const S = app.sonido;
    if (e.tipo === 'ok') { S.ok(); vibrar(25); }
    else if (e.tipo === 'tabu') { S.error(); vibrar([60, 40, 60]); }
    else if (e.tipo === 'pase') { S.pase(); vibrar(15); }
    else if (e.tipo === 'fin') { S.fin(); vibrar([300, 120, 300]); }
    else if (e.tipo === 'inicio') { S.tick(); vibrar(40); }
    else if (e.tipo === 'victoria') S.victoria();
    else if (e.tipo === 'propuesta') { S.pase(); vibrar([40, 60, 40]); }
  }

  /** Cuenta regresiva local con la hora del anfitrión (cada celular dibuja su propio reloj). */
  function actualizarReloj() {
    if (!ses || !ses.v || ses.v.fase !== 'turno' || !ses.v.turno) return;
    const t = ses.v.turno;
    const total = ses.v.cfg.duracion * 1000;
    const restante = t.pausado ? t.restante : t.terminaEn - (Date.now() + ses.desfase);
    const seg = Math.max(0, Math.ceil(restante / 1000));
    const reloj = document.getElementById('reloj');
    const barra = document.getElementById('barra');
    if (reloj) reloj.textContent = seg;
    if (barra) barra.style.width = Math.max(0, Math.min(100, (restante / total) * 100)) + '%';
    const juego = document.querySelector('.juego');
    if (juego) juego.classList.toggle('apurado', seg <= 10 && !t.pausado);
    const alerta = document.getElementById('alerta-voz');
    if (alerta && Date.now() + ses.desfase - Number(alerta.dataset.at) > 6000) alerta.remove();
    // Pitidos de los últimos segundos: solo en el celular de quien describe
    if (!t.pausado && seg <= 5 && seg > 0 && seg !== ses.ultimoSeg && t.describeId === ses.v.yo) app.sonido.tick();
    ses.ultimoSeg = seg;
  }

  // ----- Componentes -----
  const equipoDe = (v, id) => v.equipos.find(e => e.id === id);

  function miniMarcador(v, resaltarId) {
    return `<div class="mini-marcador">${v.equipos.map(e => `
      <div class="mm-item ${e.id === resaltarId ? 'actual' : ''}" style="--c:${e.color}">
        <span>${esc(e.nombre)}</span><b>${e.puntos}</b>
      </div>`).join('')}</div>`;
  }

  /** Lista de equipos con su gente. El anfitrión puede tocar a alguien para moverlo de equipo. */
  function htmlGente(v) {
    const persona = j => `
      <span class="persona ${j.conectado ? '' : 'desconectado'} ${j.id === v.yo ? 'yo' : ''}">
        ${v.esHost
          ? `<button type="button" class="persona-nombre" data-acc="mover" data-id="${j.id}" title="Tocar para cambiar de equipo">${esc(j.nombre)}</button>`
          : `<span class="persona-nombre">${esc(j.nombre)}</span>`}
        ${!j.conectado ? '<span class="persona-estado" title="Desconectado">📴</span>' : ''}
        ${v.esHost && !j.conectado ? `<button type="button" class="persona-x" data-acc="quitar" data-id="${j.id}" aria-label="Quitar">×</button>` : ''}
      </span>`;
    const grupo = (e, gente) => `
      <div class="equipo-card" style="--c:${e ? e.color : 'var(--borde)'}">
        <div class="equipo-sala-nombre">${e ? esc(e.nombre) : '👀 Mirando (sin equipo)'} <small>${gente.length}</small></div>
        <div class="personas">${gente.length ? gente.map(persona).join('') : '<span class="ayuda">Nadie todavía</span>'}</div>
      </div>`;
    const sinEquipo = v.jugadores.filter(j => !j.equipoId || !equipoDe(v, j.equipoId));
    return `<div class="lista-equipos">
      ${v.equipos.map(e => grupo(e, v.jugadores.filter(j => j.equipoId === e.id))).join('')}
      ${sinEquipo.length ? grupo(null, sinEquipo) : ''}
    </div>`;
  }

  function linkSala(codigo) {
    return location.origin + location.pathname + '#/unirse/' + codigo;
  }

  function qrSvg(texto) {
    if (typeof window.qrcode !== 'function') return '';
    try {
      const q = window.qrcode(0, 'M');
      q.addData(texto);
      q.make();
      return q.createSvgTag({ cellSize: 5, margin: 2, scalable: true, alt: 'Código QR para entrar a la sala' });
    } catch (e) { return ''; }
  }

  // ----- Fase: sala de espera -----
  function htmlSala(v) {
    const cfg = v.cfg;
    const fin = N.FINES[cfg.fin];
    const yo = v.jugadores.find(j => j.id === v.yo);
    const miEq = equipoDe(v, v.miEquipo);
    const conGente = v.equipos.filter(e => v.jugadores.some(j => j.equipoId === e.id)).length;
    const link = linkSala(v.codigo);
    const local = location.protocol === 'file:';

    if (!v.esHost) {
      return `
        <section class="card sala-codigo">
          <small>Estás en la sala</small>
          <div class="codigo-grande">${esc(v.codigo)}</div>
          <p class="ayuda">Anfitrión: <b>${esc(v.anfitrion || '')}</b></p>
        </section>
        <div class="tu-equipo" style="--c:${miEq ? miEq.color : 'var(--borde)'}">
          ${miEq ? `Tu equipo: <b>${esc(miEq.nombre)}</b>` : 'Todavía no estás en un equipo'}
          <small>${esc(yo ? yo.nombre : '')}</small>
        </div>
        <h3 class="subtitulo">Equipos</h3>
        ${htmlGente(v)}
        <p class="ayuda centrado">⏳ Esperando a que el anfitrión empiece la partida…</p>
        <button type="button" class="btn btn-sec btn-chico centrar" data-reglas>📖 Reglas</button>`;
    }

    return `
      <section class="card sala-codigo">
        <small>Código de la sala</small>
        <div class="codigo-grande">${esc(v.codigo)}</div>
        ${!ses.conectado ? `<p class="ayuda">${esc(MOTIVOS[ses.motivo] || MOTIVOS.abriendo)}</p>` : ''}
        ${local
          ? '<p class="aviso">⚠️ Abriste la app como archivo local: los demás no podrán entrar. Publícala en internet (https) para jugar en red.</p>'
          : `<div class="qr">${qrSvg(link)}</div>
             <p class="ayuda">Escaneen el QR, abran el link o entren a <b>🔗 Unirse a una sala</b> con el código.</p>
             <div class="fila-botones">
               <button type="button" class="btn btn-sec" id="compartir">📤 Compartir link</button>
               <button type="button" class="btn btn-sec" id="copiar">📋 Copiar link</button>
             </div>`}
      </section>

      <h3 class="subtitulo">Equipos <small>· ${v.jugadores.filter(j => j.conectado).length} conectados</small></h3>
      <p class="ayuda">Toca a una persona para pasarla al siguiente equipo.</p>
      ${htmlGente(v)}
      <div class="fila-botones">
        <button type="button" class="btn btn-sec" data-acc="repartir" ${v.jugadores.length < 2 ? 'disabled' : ''}>🔀 Repartir al azar</button>
        <button type="button" class="btn btn-sec" data-acc="agregarEquipo" ${v.equipos.length >= 8 ? 'disabled' : ''}>+ Equipo</button>
      </div>

      <p class="ayuda">⚙️ ${cfg.duracion}s por turno · ${esc(fin.label)} ·
        ${cfg.pases === -1 ? 'pases ilimitados' : cfg.pases + ' pases'}
        ${cfg.tabuResta ? '· tabú resta' : ''}${cfg.paseResta ? ' · pasar resta' : ''}
        <span class="nota">(se cambia en los ajustes del juego)</span></p>

      <button type="button" class="btn btn-primario btn-grande" data-acc="empezarPartida" ${conGente < 2 ? 'disabled' : ''}>
        ¡Empezar partida! ▶</button>
      ${conGente < 2 ? '<p class="ayuda centrado">Se necesitan al menos 2 equipos con gente.</p>' : ''}`;
  }

  // ----- Fase: antes del turno -----
  function htmlPre(v) {
    const t = v.turno;
    const eq = equipoDe(v, t.equipoId);
    const yoDescribo = t.describeId === v.yo;
    const miTurno = v.miEquipo === t.equipoId;
    const yoVigilo = t.vigiaId === v.yo;

    let rol;
    if (!t.describeId) {
      rol = `<div class="rol-caja">😶 No hay nadie conectado de <b>${esc(eq.nombre)}</b>.
        ${v.esHost ? 'Puedes esperar a que vuelvan, mover a alguien a ese equipo o saltar el turno.' : 'Esperando al anfitrión…'}</div>`;
    } else if (yoDescribo) {
      rol = `<div class="rol-caja rol-describe">🗣️ <b>¡Te toca describir!</b><br>Que nadie de tu equipo mire tu pantalla.</div>
        <button type="button" class="btn btn-primario btn-gigante" data-acc="empezar" style="--c:${eq.color}">
          ¡Empezar! <small>${v.cfg.duracion}s</small></button>`;
    } else if (miTurno) {
      rol = `<div class="rol-caja">🤔 <b>¡Prepárate para adivinar!</b><br>Describe ${esc(t.describe)}.</div>`;
    } else if (yoVigilo) {
      rol = `<div class="rol-caja rol-vigia">👀 <b>Tú vigilas</b> las palabras prohibidas.<br>Si se escapa una, ¡aprieta Tabú!</div>`;
    } else if (v.miEquipo) {
      rol = `<div class="rol-caja">👀 Vas a ver la carta: si se dice una prohibida, ¡aprieta Tabú!</div>`;
    } else {
      rol = `<div class="rol-caja">👀 Estás mirando. Pídele al anfitrión que te ponga en un equipo.</div>`;
    }

    const extraHost = v.esHost ? `
      ${t.describeId && !yoDescribo ? `<button type="button" class="btn btn-sec" data-acc="empezar">▶ Empezar por ${esc(t.describe)}</button>` : ''}
      ${!t.describeId ? '<button type="button" class="btn btn-sec" data-acc="saltar">⏭ Saltar este turno</button>' : ''}
      <details class="card detalles-gente">
        <summary>👥 Equipos y gente (${v.jugadores.filter(j => j.conectado).length} conectados)</summary>
        <p class="ayuda">Toca a una persona para cambiarla de equipo. Quienes entran a mitad de partida aparecen en "Mirando".</p>
        ${htmlGente(v)}
      </details>
      <div class="fila-botones">
        <button type="button" class="btn btn-sec btn-chico" data-acc="terminar">🏁 Terminar partida aquí</button>
        <button type="button" class="btn btn-sec btn-chico" data-acc="volverSala">↩️ Volver a la sala</button>
      </div>` : '';

    return `
      <div class="pre-turno">
        <div class="ronda-tag">${esc(v.textoRonda || '')}</div>
        ${v.desempate ? '<div class="aviso aviso-centro">⚔️ ¡Empate! Ronda de desempate</div>' : ''}
        ${miniMarcador(v, t.equipoId)}
        <div class="turno-de" style="--c:${eq.color}">
          <small>Le toca a</small>
          <strong>${esc(eq.nombre)}</strong>
          <div class="describe">🗣️ Describe: <b>${esc(t.describe || '—')}</b>
            ${t.vigia ? `<br>👀 Vigila: <b>${esc(t.vigia)}</b>` : ''}</div>
        </div>
        ${rol}
        ${extraHost}
        <button type="button" class="btn btn-sec btn-chico centrar" data-reglas>📖 Reglas</button>
      </div>`;
  }

  // ----- Fase: turno en juego -----
  function htmlCarta(c) {
    return `
      <div class="carta entra">
        <div class="carta-cat">${c.icono} ${esc(c.categoria)}</div>
        <div class="carta-palabra">${esc(c.palabra)}</div>
        ${c.alias && c.alias.length ? `<div class="carta-alias">${c.alias.map(esc).join(' · ')}</div>` : ''}
        ${N.htmlImagen(c)}
        <div class="carta-sep">no puedes decir</div>
        <ul class="carta-prohibidas">${c.prohibidas.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
      </div>`;
  }

  function htmlTurno(v) {
    const t = v.turno;
    const eq = equipoDe(v, t.equipoId);
    const yoDescribo = t.describeId === v.yo;
    const manda = yoDescribo || v.esHost;
    const ev = v.evento && ['ok', 'tabu', 'pase'].includes(v.evento.tipo) ? 'flash-' + v.evento.tipo : '';

    let zona;
    if (t.carta) {
      zona = htmlCarta(t.carta);
    } else {
      zona = `
        <div class="carta carta-adivina">
          <div class="adivina-emoji">🤔</div>
          <div class="carta-palabra">¡Adivina!</div>
          <p>${esc(t.describe || '')} está describiendo</p>
          <div class="adivina-cuenta">✓ ${t.aciertos}</div>
        </div>`;
    }

    let acciones = '';
    if (yoDescribo) {
      acciones = `
        <div class="acciones">
          <button type="button" class="accion accion-tabu" data-acc="tabu"><i>✗</i><span>Tabú</span></button>
          <button type="button" class="accion accion-pase" data-acc="pase" ${t.pasesRestantes === 0 ? 'disabled' : ''}>
            <i>⏭</i><span>Pasar ${t.pasesRestantes > 0 ? `<small>(${t.pasesRestantes})</small>` : ''}</span></button>
          <button type="button" class="accion accion-ok" data-acc="ok"><i>✓</i><span>¡Correcto!</span></button>
        </div>`;
    } else if (t.carta) {
      acciones = `
        <div class="acciones acciones-una">
          <button type="button" class="accion accion-tabu" data-acc="tabu"><i>✗</i><span>¡TABÚ!</span>
            <small>${t.vigiaId === v.yo ? 'Tú vigilas' : 'Si dice una prohibida'}</small></button>
        </div>`;
    }

    const overlay = t.pausado ? `
      <div class="overlay">
        <div class="overlay-caja">
          <div class="overlay-emoji">⏸</div>
          <h2>Pausa</h2>
          ${t.motivo ? `<p>${esc(t.motivo)}</p>` : ''}
          <p>Quedan ${Math.ceil(t.restante / 1000)} segundos.</p>
          ${manda ? `
            <button type="button" class="btn btn-primario btn-grande" data-acc="reanudar">▶ Reanudar</button>
            <button type="button" class="btn btn-sec" data-acc="cortar">Terminar turno ahora</button>`
          : `<p>Esperando a ${esc(t.describe || 'quien describe')}…</p>`}
          <button type="button" class="btn btn-sec" data-reglas>📖 Ver reglas</button>
        </div>
      </div>` : '';

    return `
      <div class="juego" style="--c:${eq.color}">
        <div class="juego-top">
          <div class="juego-equipo">${esc(eq.nombre)} · <small>${esc(t.describe || '')}</small></div>
          <div class="reloj" id="reloj">${v.cfg.duracion}</div>
          <div class="juego-pts"><b>${t.pts}</b><small>pts</small></div>
          ${manda ? '<button type="button" class="btn-icono" data-acc="pausa" aria-label="Pausa">⏸</button>' : ''}
        </div>
        <div class="barra-tiempo"><div id="barra"></div></div>
        ${t.alerta
          ? `<div class="voz-aviso voz-alerta ${t.alerta.clase}" id="alerta-voz" data-at="${t.alerta.at}">${esc(t.alerta.texto)}</div>`
          : escuchoYo(v) && v.cfg.voz
            ? `<div class="voz-aviso ${ses.vozFallo || !App.voz.disponible() ? 'voz-error' : ''}">${
                !App.voz.disponible() ? '🎤 Este navegador no tiene voz' : ses.vozFallo ? '🎤 Sin micrófono' : '🎤 Escuchando…'}</div>` : ''}
        <div class="carta-zona ${ev}">${zona}</div>
        ${acciones}
        ${overlay}
      </div>`;
  }

  // ----- Fase: resumen del turno -----
  /** Toca una palabra del resumen: arma un borrador local de cambios (se manda con "Pedir aprobación"). */
  function tocarBorrador(i) {
    const v = ses.v;
    if (!v || v.fase !== 'resumen' || v.turno.propuesta || !v.turno.miLado) return;
    const c = v.turno.cartas[i];
    if (!c) return;
    const actual = ses.borrador[i] || c.estado;
    const sig = N.CICLO[(N.CICLO.indexOf(actual) + 1) % N.CICLO.length];
    if (sig === c.estado) delete ses.borrador[i]; else ses.borrador[i] = sig;
    pintar();
  }

  function htmlResumen(v) {
    const t = v.turno;
    const eq = equipoDe(v, t.equipoId);
    const manda = t.describeId === v.yo || v.esHost;
    const pr = t.propuesta;
    const borr = ses.borrador || {};
    const hayBorrador = Object.keys(borr).length > 0;
    const puedeEditar = !pr && !!t.miLado;
    const E = N.ESTADOS;

    const item = (c, i) => {
      const nuevo = pr ? pr.cambios[i] : borr[i];
      const est = nuevo || c.estado;
      return `
      <li>
        <button type="button" class="res-item est-${est} ${nuevo ? 'cambiada' : ''}" ${puedeEditar ? `data-borr="${i}"` : 'disabled'}>
          <span class="res-icono">${E[est].icono}</span>
          <span class="res-palabra">${esc(c.palabra)}${c.voz ? ` <small class="res-voz" title="Marcado por voz">🎤 ${esc(c.voz)}</small>` : ''}</span>
          <span class="res-estado">${nuevo ? `<s>${E[c.estado].texto}</s> → ${E[nuevo].texto}` : E[c.estado].texto}${c.canto ? ` · ${esc(c.canto)}` : ''}</span>
        </button>
      </li>`;
    };

    const ptsBorrador = N.puntosDe(t.cartas.map((c, i) => ({ estado: borr[i] || c.estado })),
      { tabuResta: v.cfg.tabuResta, paseResta: v.cfg.paseResta });
    const nombreLado = lado => (lado === 'turno' ? esc(eq.nombre) : 'el equipo rival');

    let panel = '';
    if (pr) {
      const lista = Object.keys(pr.cambios).map(i =>
        `<li><b>${esc(t.cartas[+i].palabra)}</b>: ${E[t.cartas[+i].estado].texto} → ${E[pr.cambios[i]].texto}</li>`).join('');
      panel = `
        <div class="aprobacion">
          <h3>✋ ${esc(pr.porNombre)} propone cambios</h3>
          <ul>${lista}</ul>
          <p>Puntaje del turno: <b>${N.signo(t.pts)}</b> → <b>${N.signo(pr.ptsNuevos)}</b></p>
          ${pr.puedoAceptar
            ? `<div class="fila-botones">
                 <button type="button" class="btn btn-sec" data-acc="rechazar">❌ Rechazar</button>
                 <button type="button" class="btn btn-primario" data-acc="aceptar">✅ Aceptar</button>
               </div>`
            : `<p class="ayuda">Esperando que ${nombreLado(pr.lado === 'turno' ? 'rival' : 'turno')} acepte o rechace…</p>
               ${pr.puedoRechazar ? `<button type="button" class="btn btn-sec btn-chico" data-acc="rechazar">${pr.por === v.yo ? 'Cancelar propuesta' : '❌ Rechazar'}</button>` : ''}`}
        </div>`;
    } else if (hayBorrador) {
      panel = `
        <div class="aprobacion">
          <h3>✏️ Tus cambios</h3>
          <p>Puntaje del turno: <b>${N.signo(t.pts)}</b> → <b>${N.signo(ptsBorrador)}</b></p>
          <p class="ayuda">Se aplican cuando alguien de ${nombreLado(t.miLado === 'turno' ? 'rival' : 'turno')} los acepte.</p>
          <div class="fila-botones">
            <button type="button" class="btn btn-sec" data-acc="descartar">Descartar</button>
            <button type="button" class="btn btn-primario" data-acc="proponer">📨 Pedir aprobación</button>
          </div>
        </div>`;
    }

    return `
      ${t.porTiempo ? '<div class="aviso aviso-centro">⏰ ¡Tiempo!</div>' : ''}
      <h2 class="titulo-seccion centrado">Resumen del turno</h2>
      <div class="resumen-cabeza" style="--c:${eq.color}">
        <span>${esc(eq.nombre)}</span>
        <b>${N.signo(t.pts)}</b>
      </div>
      <p class="ayuda centrado">${puedeEditar
        ? '¿Algo se marcó mal? Toca una palabra para proponer un cambio. El otro equipo tiene que aceptarlo.'
        : (t.miLado ? '' : 'Estás mirando: no puedes proponer cambios.')}</p>
      <ul class="resumen-lista">${t.cartas.map(item).join('')}</ul>
      ${panel}
      ${manda && !pr && !hayBorrador ? '<button type="button" class="btn btn-primario btn-grande" data-acc="confirmar">Confirmar puntos ✓</button>' : ''}
      ${!manda && !pr && !hayBorrador ? `<p class="ayuda centrado">${esc(t.describe || 'Quien describe')} confirma los puntos cuando estén de acuerdo.</p>` : ''}`;
  }

  // ----- Voz: escuchan quien describe y quienes adivinan (solo para avisar) -----
  const adivinoYo = v => v.fase === 'turno' && v.turno && v.miEquipo === v.turno.equipoId && v.turno.describeId !== v.yo;
  const escuchoYo = v => v.fase === 'turno' && v.turno && (v.turno.describeId === v.yo || adivinoYo(v));

  function controlarVoz(v) {
    const quiere = escuchoYo(v) && !v.turno.pausado && v.cfg.voz && App.voz && App.voz.disponible();
    if (!quiere) {
      if (ses.oido) { ses.oido.detener(); ses.oido = null; }
      return;
    }
    if (ses.cartaVoz !== v.turno.nCarta) {    // carta nueva: lo escuchado antes ya no cuenta
      ses.cartaVoz = v.turno.nCarta;
      if (ses.oido) ses.oido.olvidar();
    }
    if (ses.oido) return;
    ses.oido = App.voz.escuchar({
      alTexto(texto) {
        const vv = ses && ses.v;
        if (!vv || !escuchoYo(vv) || vv.turno.pausado) return;
        hacer({ a: 'oir', texto, n: vv.turno.nCarta });
      },
      alError() { if (ses) { ses.oido = null; ses.vozFallo = true; pintar(); } }
    });
  }

  // ----- Fase: final -----
  function htmlFinal(v) {
    const r = v.final || [];
    const max = r.length ? r[0].puntos : 0;
    const ganadores = r.filter(e => e.puntos === max);
    const empate = ganadores.length > 1;
    const medallas = ['🥇', '🥈', '🥉'];
    const gane = !empate && ganadores[0] && ganadores[0].id === v.miEquipo;
    return `
      <div class="final">
        <div class="final-emoji">${empate ? '🤝' : '🏆'}</div>
        <h2>${empate ? '¡Empate!' : `¡Ganó ${esc(ganadores[0] ? ganadores[0].nombre : '')}!`}</h2>
        ${gane ? '<p class="ayuda">🎉 ¡Ese es tu equipo!</p>' : ''}
        <ol class="ranking">${r.map((e, i) => `
          <li style="--c:${e.color}">
            <span class="rk-pos">${medallas[i] || (i + 1) + '°'}</span>
            <span class="rk-nombre">${esc(e.nombre)}<small>✓ ${e.aciertos} adivinadas · ✗ ${e.tabues} tabú</small></span>
            <b class="rk-pts">${e.puntos}</b>
          </li>`).join('')}</ol>
        ${v.esHost ? `
          <button type="button" class="btn btn-primario btn-grande" data-acc="revancha">🔁 Revancha (mismos equipos)</button>
          <button type="button" class="btn btn-sec" data-acc="volverSala">↩️ Volver a la sala (cambiar equipos)</button>`
        : '<p class="ayuda">Esperando a que el anfitrión elija la revancha…</p>'}
        <button type="button" class="btn btn-sec" data-ir="#/">🏠 Salir al menú</button>
      </div>`;
  }

  function montarExtras(raiz, v) {
    raiz.querySelectorAll('[data-reglas]').forEach(b => b.addEventListener('click', () => app.mostrarReglas('tabu')));
    const link = linkSala(v.codigo);
    const compartir = raiz.querySelector('#compartir');
    if (compartir) {
      if (!navigator.share) compartir.remove();
      else compartir.addEventListener('click', () => {
        navigator.share({ title: 'No lo Digas', text: `¡Únete a mi sala de No lo Digas! Código ${v.codigo}`, url: link }).catch(() => {});
      });
    }
    const copiar = raiz.querySelector('#copiar');
    if (copiar) copiar.addEventListener('click', () => {
      const listo = () => { copiar.textContent = '✅ Copiado'; setTimeout(() => { copiar.textContent = '📋 Copiar link'; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(link).then(listo, () => prompt('Copia este link:', link));
      else prompt('Copia este link:', link);
    });
  }

  App.salas = {
    anfitrion: abrirAnfitrion,
    unirse: abrirInvitado
  };
})();
