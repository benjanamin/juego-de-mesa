/*
 * Base común para juegos con salas ("cada uno con su celular") y modo de un solo aparato.
 * La usan Pingüinos al Aire y Pitutolandia. El juego solo define sus reglas y sus pantallas:
 *
 *   const sala = App.crearSalaJuego({
 *     id, nombre, icono, min, max,
 *     nuevo()                     → estado inicial { cfg, fase: 'sala', ... } (sin jugadores)
 *     empezar(s)                  → parte la partida (cambia s.fase)
 *     accion(s, j, a, ctx)        → aplica la acción a.a del jugador j; true si algo cambió
 *     vista(s, j, ctx)            → lo que puede ver el jugador j (nunca mandar secretos ajenos)
 *     html(v, ses), firma(v)      → pantalla; si la firma no cambia solo se actualizan las zonas [data-z]
 *     // opcionales: jugadorNuevo, alEntrar, alSalir, tick, clic, cambio, reloj, alEvento,
 *     //             htmlSala, faltaPara, registrar, reiniciar, completa
 *   });
 *
 * Cada jugador tiene un asiento fijo `k` (número). El estado del juego siempre se refiere al asiento
 * y no al id de conexión, así alguien puede volver desde otra pestaña y recuperar su lugar.
 */
(function () {
  'use strict';
  const { Store, esc, mantenerPantalla } = App.util;
  const Red = App.red;
  const VIGENCIA = 3 * 60 * 60 * 1000; // una sala guardada se puede recuperar por 3 horas

  const MOTIVOS = {
    abriendo: 'Abriendo la sala…',
    ocupado: 'Recuperando el código de la sala… (puede tardar unos segundos)',
    'sin-anfitrion': 'No encontramos la sala. Reintentando…',
    red: 'Se cortó la conexión. Reintentando…',
    lento: 'La conexión está lenta. Reintentando…',
    navegador: 'Este navegador no permite jugar en red. Prueba con Chrome, Safari o Firefox actualizados.'
  };

  function qrSvg(texto) {
    if (typeof window.qrcode !== 'function') return '';
    try {
      const q = window.qrcode(0, 'M');
      q.addData(texto);
      q.make();
      return q.createSvgTag({ cellSize: 5, margin: 2, scalable: true, alt: 'Código QR' });
    } catch (e) { return ''; }
  }
  const linkA = ruta => location.origin + location.pathname + '#/' + ruta;

  /** Botonera de opciones para las pantallas de ajustes: opciones = [[valor, texto], ...] */
  function segmentos(grupo, opciones, actual) {
    return `<div class="seg" data-grupo="${grupo}">${opciones.map(([v, t]) =>
      `<button type="button" data-v="${v}" class="${String(v) === String(actual) ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  }

  App.salaUtil = { qrSvg, linkA, segmentos };

  App.crearSalaJuego = function (def) {
    const CLAVE_SALA = def.id + '.online';
    const CLAVE_LOCAL = def.id + '.local';
    let app = null;
    let ses = null;

    const porId = (s, id) => s.jugadores.find(j => j.id === id);

    function nombreLibre(s, nombre, propio) {
      const usados = s.jugadores.filter(j => j !== propio).map(j => j.nombre.toLowerCase());
      const base = nombre || 'Jugador';
      let n = base, i = 2;
      while (usados.includes(n.toLowerCase())) n = `${base} ${i++}`;
      return n;
    }

    function agregarJugador(s, id, nombre) {
      const k = s.jugadores.reduce((m, j) => Math.max(m, j.k), -1) + 1;
      const j = Object.assign({ k, id, nombre: nombreLibre(s, nombre), conectado: true },
        def.jugadorNuevo ? def.jugadorNuevo(s) : {});
      s.jugadores.push(j);
      return j;
    }

    // ---------- Sesión ----------
    function cerrar() {
      if (!ses) return;
      clearInterval(ses.intervalo);
      if (ses.red) ses.red.cerrar();
      if (ses.liberar) ses.liberar();
      ses = null;
      if (app) app.setModoJuego(false);
    }

    function iniciar(datos) {
      ses = Object.assign({ v: null, conectado: true, motivo: null, ui: {}, firma: null, zonas: {}, evento: null, raiz: null }, datos);
      const rol = ses.rol;
      ses.liberar = mantenerPantalla();
      ses.intervalo = setInterval(latir, 200);
      app.alSalir(() => {
        if (rol === 'anfitrion') Store.quitar(CLAVE_SALA);
        if (rol === 'invitado') { try { sessionStorage.removeItem('jdm.enSala'); } catch (e) { /* nada */ } }
        cerrar();
      });
      if (rol !== 'local') {
        app.setGuardia(() => confirm(rol === 'anfitrion'
          ? '¿Cerrar la sala? Los demás quedarán desconectados.'
          : '¿Salir de la sala?'));
      }
      document.addEventListener('pointerdown', () => app.sonido.desbloquear(), { once: true });
    }

    function latir() {
      if (!ses) return;
      if (ses.s && def.tick && def.tick(ses.s, Date.now())) difundir();
      if (ses && ses.v && ses.raiz && def.reloj) def.reloj(ses.raiz, ses.v, ses);
    }

    function verComo(s, j, ctx) {
      const anf = porId(s, s.anfitrionId);
      return Object.assign({
        yo: j ? j.k : null, esHost: !!ctx.host, local: !!ctx.local,
        codigo: s.codigo || '', anfitrion: anf ? anf.nombre : '',
        fase: s.fase, evento: s.evento || null,
        jugadores: s.jugadores.map(x => ({
          k: x.k, nombre: x.nombre, conectado: x.conectado, color: App.COLORES[x.k % App.COLORES.length]
        }))
      }, def.vista(s, j, ctx));
    }

    /** Guarda el estado, manda a cada uno su vista y redibuja. */
    function difundir() {
      if (!ses || !ses.s) return;
      const s = ses.s;
      if (s.fase === 'final' && !s.registrada) { s.registrada = true; if (def.registrar) def.registrar(s, app); }
      if (ses.rol === 'local') {
        Store.set(CLAVE_LOCAL, s);
        recibir(verComo(s, null, { host: true, local: true }));
        return;
      }
      s.jugadores.forEach(j => {
        if (j.id !== ses.yo && j.conectado) ses.red && ses.red.enviarA(j.id, { t: 'estado', juego: def.id, v: verComo(s, j, { host: false }) });
      });
      Store.set(CLAVE_SALA, { s, guardado: Date.now() });
      recibir(verComo(s, porId(s, ses.yo), { host: true }));
    }

    function recibir(v) {
      // Los relojes de cada celular pueden diferir: se manda cuánto falta y no la hora de término
      if (v.restante != null) v.fin = Date.now() + v.restante;
      const antes = ses.evento;
      ses.v = v;
      ses.evento = v.evento ? v.evento.n : null;
      pintar();
      if (v.evento && antes !== null && antes !== v.evento.n && def.alEvento) def.alEvento(v.evento.tipo, v, app);
    }

    function hacer(a) {
      if (!ses) return;
      if (ses.rol === 'invitado') { ses.red.enviar(Object.assign({ t: 'acc' }, a)); return; }
      const j = ses.rol === 'local' ? null : porId(ses.s, ses.yo);
      aplicar(j, a, { host: true, local: ses.rol === 'local' });
    }

    function aplicar(j, a, ctx) {
      const s = ses.s;
      let ok = false;
      if (a.a === 'empezar') {
        if (ctx.host && s.fase === 'sala' && !falta(verComo(s, j, ctx))) { s.registrada = false; def.empezar(s); ok = true; }
      } else if (a.a === 'otraPartida') {
        if (ctx.host && s.fase === 'final') {
          s.registrada = false;
          if (def.reiniciar) def.reiniciar(s);
          if (ctx.local) def.empezar(s); else s.fase = 'sala';
          ok = true;
        }
      } else if (a.a === 'quitar') {
        const x = s.jugadores.find(y => y.k === Number(a.k));
        if (ctx.host && x && !x.conectado && s.fase === 'sala') { s.jugadores = s.jugadores.filter(y => y !== x); ok = true; }
      } else if (j || ctx.local) {
        ok = def.accion(s, j, a, ctx);
      }
      if (ok) difundir();
    }

    function falta(v) {
      const n = v.jugadores.filter(j => j.conectado).length;
      if (n < def.min) return `Se necesitan al menos ${def.min} jugadores conectados.`;
      return def.faltaPara ? def.faltaPara(v) : null;
    }

    // ---------- Entradas ----------
    function anfitrion(a) {
      app = a;
      cerrar();
      const g = Store.get(CLAVE_SALA, null);
      if (g && g.s && Date.now() - g.guardado < VIGENCIA) return abrirSala(g.s);
      pedirNombre(nombre => {
        const s = def.nuevo();
        s.jugadores = [];
        s.codigo = Red.codigoNuevo();
        s.anfitrionId = Red.miId();
        agregarJugador(s, s.anfitrionId, nombre);
        abrirSala(s);
      });
    }

    function abrirSala(s) {
      const yo = Red.miId();
      const anf = porId(s, s.anfitrionId);
      if (anf) anf.id = yo;
      s.anfitrionId = yo;
      s.jugadores.forEach(j => { j.conectado = j.id === yo; });
      iniciar({ rol: 'anfitrion', yo, s, conectado: false, motivo: 'abriendo' });
      const mia = ses;
      const si = f => (...x) => { if (ses === mia) f(...x); };
      ses.red = Red.anfitrion(s.codigo, {
        alListo: si(() => { ses.conectado = true; ses.motivo = null; difundir(); }),
        alError: si(tipo => { ses.motivo = tipo; if (tipo !== 'ocupado') ses.conectado = false; pintar(); }),
        alEntrar: si((id, nombre) => {
          let j = porId(s, id);
          if (!j) {
            // Volvió desde otra pestaña o aparato: recupera su asiento por el nombre
            j = s.jugadores.find(x => !x.conectado && x.nombre.toLowerCase() === nombre.toLowerCase());
            if (j) j.id = id;
          }
          if (j) j.conectado = true;
          else {
            j = agregarJugador(s, id, nombre);
            if (def.alEntrar) def.alEntrar(s, j);
          }
          difundir();
        }),
        alSalir: si(id => {
          const j = porId(s, id);
          if (!j) return;
          j.conectado = false;
          if (def.alSalir) def.alSalir(s, j);
          difundir();
        }),
        alMensaje: si((id, msg) => { const j = porId(s, id); if (j && msg.t === 'acc') aplicar(j, msg, { host: false }); })
      });
      difundir();
    }

    /** "Unirse a una sala" (tabu-online.js) entrega aquí la conexión ya abierta. */
    function tomar(a, d) {
      app = a;
      cerrar();
      app.setTitulo(def.nombre);
      iniciar({ rol: 'invitado', yo: d.yo, red: d.red });
      const red = d.red;
      d.h.alConexion = (ok, motivo) => {
        if (!ses || ses.red !== red) return;
        ses.conectado = ok;
        ses.motivo = ok ? null : motivo;
        pintar();
      };
      d.h.alMensaje = msg => {
        if (ses && ses.red === red && msg && msg.t === 'estado' && msg.juego === def.id) recibir(msg.v);
      };
      recibir(d.msg.v);
    }

    /** Un solo aparato. Sin estado, parte una partida nueva preparada por el juego. */
    function local(a, s) {
      app = a;
      cerrar();
      iniciar({ rol: 'local', s });
      difundir();
    }

    function pedirNombre(listo) {
      app.render(`
        <section class="card entrar-sala">
          <h2>📡 Crear sala de ${esc(def.nombre)}</h2>
          <form id="f" class="form-sala">
            <label>Tu nombre
              <input class="input" id="nombre" value="${esc(Store.get('miNombre', ''))}" maxlength="20"
                autocomplete="nickname" placeholder="Ej: Cata" required>
            </label>
            <button class="btn btn-primario btn-grande">Crear sala ▶</button>
          </form>
          ${location.protocol === 'file:' ? `<p class="aviso">⚠️ La app está abierta como archivo local.
            Para jugar con varios celulares tiene que estar publicada en internet (https).</p>` : ''}
        </section>`, raiz => {
        raiz.querySelector('#f').addEventListener('submit', e => {
          e.preventDefault();
          const nombre = raiz.querySelector('#nombre').value.trim().slice(0, 20);
          if (!nombre) return;
          if (!Red.disponible()) { alert('No se pudo cargar el módulo de conexión. Revisa tu internet y recarga la página.'); return; }
          Store.set('miNombre', nombre);
          app.sonido.desbloquear();
          listo(nombre);
        });
      });
    }

    // ---------- Pantallas ----------
    function htmlSala(v) {
      const conectados = v.jugadores.filter(j => j.conectado).length;
      const link = linkA('unirse/' + v.codigo);
      const problema = falta(v);
      return `
        <section class="card sala-codigo">
          <small>${v.esHost ? 'Código de la sala' : 'Estás en la sala de ' + esc(def.nombre)}</small>
          <div class="codigo-grande">${esc(v.codigo)}</div>
          ${!v.esHost ? `<p class="ayuda">Anfitrión: <b>${esc(v.anfitrion)}</b></p>`
            : location.protocol === 'file:'
              ? '<p class="aviso">⚠️ Abriste la app como archivo local: los demás no podrán entrar. Publícala en internet (https).</p>'
              : `<div class="qr">${qrSvg(link)}</div>
                 <p class="ayuda">Escaneen el QR, abran el link o entren a <b>🔗 Unirse a una sala</b> con el código.</p>
                 <button type="button" class="btn btn-sec" data-acc="compartir">📤 Compartir link</button>`}
        </section>
        <div data-z="gente" class="sj-zona">
          <h3 class="subtitulo">Jugadores <small>· ${conectados} conectados</small></h3>
          <div class="personas">${v.jugadores.map(j => `
            <span class="persona ${j.conectado ? '' : 'desconectado'} ${j.k === v.yo ? 'yo' : ''}" style="--c:${j.color}">
              <span class="persona-nombre">${esc(j.nombre)}${j.conectado ? '' : ' 📴'}</span>
              ${v.esHost && !j.conectado ? `<button type="button" class="persona-x" data-acc="quitar" data-k="${j.k}" aria-label="Quitar">×</button>` : ''}
            </span>`).join('')}</div>
          ${def.htmlSala ? def.htmlSala(v) : ''}
          ${v.esHost
            ? `<button type="button" class="btn btn-primario btn-grande" data-acc="empezar" ${problema ? 'disabled' : ''}>¡Empezar partida! ▶</button>
               ${problema ? `<p class="ayuda centrado">${esc(problema)}</p>` : ''}`
            : '<p class="ayuda centrado">⏳ Esperando a que el anfitrión empiece la partida…</p>'}
        </div>
        <button type="button" class="btn btn-sec btn-chico centrar" data-acc="reglas">📖 Reglas</button>`;
    }

    function pintar() {
      if (!ses || !ses.v) return;
      const v = ses.v;
      const enSala = v.fase === 'sala';
      const firma = enSala ? 'sala' : v.fase + '|' + (def.firma ? def.firma(v, ses) : '');
      app.setModoJuego(!enSala && !!def.completa && def.completa(v));
      const banner = `<div data-z="red" class="sj-red">${ses.conectado ? '' : `<div class="banner-red">📡 ${esc(MOTIVOS[ses.motivo] || MOTIVOS.red)}</div>`}</div>`;
      const html = (enSala ? htmlSala(v) : def.html(v, ses)) + banner;

      const molde = document.createElement('template');
      molde.innerHTML = html;
      const zonas = {};
      molde.content.querySelectorAll('[data-z]').forEach(z => { zonas[z.dataset.z] = z.outerHTML; });

      const mismas = Object.keys(zonas).join() === Object.keys(ses.zonas).join();
      if (ses.raiz && ses.raiz.isConnected && firma === ses.firma && mismas) {
        // Solo se cambian las zonas distintas: no se pierde el scroll ni un toque a medio camino
        Object.keys(zonas).forEach(k => {
          if (zonas[k] !== ses.zonas[k]) {
            ses.raiz.querySelector(`[data-z="${k}"]`).replaceWith(molde.content.querySelector(`[data-z="${k}"]`));
          }
        });
      } else {
        ses.raiz = app.render(html, raiz => {
          raiz.classList.add('sj', 'sj-' + def.id);
          raiz.addEventListener('click', alClic);
          raiz.addEventListener('change', e => { if (def.cambio && ses) def.cambio(e.target, ses.v, ses); });
        });
      }
      ses.firma = firma;
      ses.zonas = zonas;
      if (def.reloj) def.reloj(ses.raiz, v, ses);
      if (def.alPintar) def.alPintar(ses.raiz, v, ses);
    }

    function alClic(e) {
      const b = e.target.closest('[data-acc]');
      if (!b || !ses || b.disabled) return;
      const datos = Object.assign({}, b.dataset);
      const acc = datos.acc;
      delete datos.acc;
      if (acc === 'reglas') return app.mostrarReglas(def.id);
      if (acc === 'compartir') {
        const url = linkA('unirse/' + ses.v.codigo);
        if (navigator.share) navigator.share({ title: def.nombre, text: `Únete a la sala ${ses.v.codigo}`, url }).catch(() => {});
        else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => { b.textContent = '✅ Link copiado'; }).catch(() => prompt('Copia el link:', url));
        else prompt('Copia el link:', url);
        return;
      }
      if (def.clic && def.clic(acc, datos, ses.v, ses, b)) return;
      hacer(Object.assign(datos, { a: acc }));
    }

    App.salasJuegos = App.salasJuegos || {};
    App.salasJuegos[def.id] = { tomar };

    return {
      anfitrion, local, hacer, pintar,
      salaNueva() { Store.quitar(CLAVE_SALA); },
      guardadaLocal() { const s = Store.get(CLAVE_LOCAL, null); return s && s.fase !== 'final' ? s : null; }
    };
  };
})();
