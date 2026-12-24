/*
 * Juego "Pista Clave": dos equipos (🔴 y 🔵) y un tablero de 25 palabras.
 * Cada equipo tiene un jefe de pistas que sabe cuáles palabras son de su equipo;
 * da una pista de UNA palabra + un número y su equipo intenta adivinar cuáles son.
 * Hay palabras neutras y una bomba 💣 que hace perder al instante.
 *
 * Modos:
 *  - Tablero compartido: una pantalla (PC, tablet, celular) muestra el tablero. Los jefes ven
 *    la clave en su celular escribiendo el código de la partida (#/juego/pista-clave/clave/CODIGO),
 *    sin internet: el tablero y la clave salen del mismo código.
 *  - Cada uno con su celular: sala (anfitrión + invitados) con js/red.js, como Echa la Talla.
 */
(function () {
  'use strict';
  const { Store, esc, barajar, vibrar, mantenerPantalla } = App.util;
  const Red = App.red;
  const ID = 'pista-clave';
  const NOMBRE = 'Pista Clave';
  const VIGENCIA = 3 * 60 * 60 * 1000; // una sala guardada se puede recuperar por 3 horas
  const LETRAS = 'BCDFGHJKLMNPQRSTVWXZ';
  const INF = 99;                       // pista "∞": adivinanzas sin límite
  const MIN_POR_EQUIPO = 2;
  const MIN_COOP = 2;                   // cooperativo: un jefe y al menos uno que adivine
  // Cooperativo: turnos disponibles para encontrar las 9 palabras (una palabra del otro color cuesta un turno extra)
  const TURNOS_COOP = [{ n: 10, nombre: '😌 Fácil' }, { n: 8, nombre: '🙂 Normal' }, { n: 6, nombre: '😈 Difícil' }];
  const LADOS = {
    a: { nombre: 'Rojo', color: '#ff5d73', emoji: '🔴' },
    b: { nombre: 'Azul', color: '#3fa7ff', emoji: '🔵' }
  };
  const otro = l => (l === 'a' ? 'b' : 'a');
  const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const normSemilla = c => String(c || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);

  /** Lista sin repetidas (se queda la primera aparición, así el orden es igual en todos los aparatos). */
  function sinRepetir(lista) {
    const vistos = new Set();
    return lista.filter(p => {
      const k = norm(p);
      if (!k || vistos.has(k)) return false;
      vistos.add(k);
      return true;
    });
  }
  const CATS = (window.PISTA_CATEGORIAS || []).slice(0, 10).map((c, k) => ({
    id: c.id, nombre: c.nombre, icono: c.icono, bit: 1 << k,
    palabras: sinRepetir(String(c.palabras || '').split(/[,\n]/).map(p => p.trim()))
  }));
  const TODAS = (1 << CATS.length) - 1;
  const catPorId = id => CATS.find(c => c.id === id);
  const PALABRAS = sinRepetir([].concat(...CATS.map(c => c.palabras)));
  const mascaraDe = ids => ids.reduce((m, id) => m | ((catPorId(id) || {}).bit || 0), 0);
  const idsDe = m => CATS.filter(c => m & c.bit).map(c => c.id);
  const palabrasDe = m => sinRepetir([].concat(...CATS.filter(c => m & c.bit).map(c => c.palabras)));

  let app = null;

  // =====================================================================
  //  TABLERO A PARTIR DE UN CÓDIGO (igual en todos los aparatos)
  // =====================================================================
  function azarDe(texto) {
    let h = 2166136261;
    for (let i = 0; i < texto.length; i++) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
    let a = h >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function mezclar(arr, rnd) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  /** Las categorías van "escondidas" en el código: cada código de 4 letras corresponde a una combinación. */
  function categoriasDe(semilla) {
    const m = Math.floor(azarDe('cats:' + semilla)() * (TODAS + 1));
    return m === 0 ? TODAS : m;
  }

  function tablero(semilla) {
    const rnd = azarDe('pista:' + semilla);
    const mascara = categoriasDe(semilla);
    let lista = palabrasDe(mascara);
    if (lista.length < 25) lista = PALABRAS;
    const palabras = mezclar(lista.slice(), rnd).slice(0, 25);
    const empieza = rnd() < 0.5 ? 'a' : 'b';
    const clave = mezclar([].concat(Array(9).fill(empieza), Array(8).fill(otro(empieza)), Array(7).fill('n'), ['x']), rnd);
    return { palabras, clave, empieza, cats: idsDe(mascara) };
  }

  function semillaNueva() {
    let c = '';
    for (let i = 0; i < 4; i++) c += LETRAS[Math.floor(Math.random() * LETRAS.length)];
    return c;
  }

  /** Busca un código de esas categorías cuyo tablero repita pocas palabras de las últimas partidas. */
  function semillaFresca(cats) {
    let meta = mascaraDe(cats || []);
    if (!meta) meta = TODAS;
    const usadas = new Set(Store.get('pista.usadas', []));
    let mejor = null, menos = Infinity, probadas = 0;
    for (let k = 0; k < 20000 && probadas < 20; k++) {
      const c = semillaNueva();
      if (categoriasDe(c) !== meta) continue;
      probadas++;
      const rep = tablero(c).palabras.filter(p => usadas.has(p)).length;
      if (rep < menos) { mejor = c; menos = rep; if (!rep) break; }
    }
    return mejor || semillaNueva();
  }

  function anotarUsadas(palabras) {
    const u = Store.get('pista.usadas', []).filter(p => !palabras.includes(p)).concat(palabras);
    Store.set('pista.usadas', u.slice(-150));
  }

  // =====================================================================
  //  ESTADO Y REGLAS (lo lleva el celular local o el anfitrión)
  // =====================================================================
  /** Opciones guardadas. voz: la pista se dice en voz alta y no se escribe. */
  function cargarConfig() {
    const c = Store.get('pista.config', {}) || {};
    let cats = Array.isArray(c.cats) ? c.cats.filter(catPorId) : CATS.map(x => x.id);
    if (!cats.length) cats = CATS.map(x => x.id);
    const turnos = TURNOS_COOP.some(t => t.n === c.turnos) ? c.turnos : TURNOS_COOP[1].n;
    return { voz: !!c.voz, cats, coop: !!c.coop, turnos };
  }

  function estadoNuevo() {
    const cfg = cargarConfig();
    return {
      fase: 'sala', semilla: null, palabras: [], clave: [], rev: [], empieza: 'a', turno: 'a',
      pista: null, toques: 0, ganador: null, motivo: null, log: [], marcas: {},
      nombres: { a: LADOS.a.nombre, b: LADOS.b.nombre }, jugadores: [], voz: cfg.voz, cats: cfg.cats,
      coop: cfg.coop, turnosMax: cfg.turnos, usados: 0,
      evento: { n: 0, tipo: null }, registrada: false
    };
  }

  function evento(s, tipo, i) { s.evento = { n: s.evento.n + 1, tipo, i: i === undefined ? null : i }; }

  function partidaNueva(s, semilla) {
    const t = tablero(semilla);
    Object.assign(s, {
      fase: 'juego', semilla, palabras: t.palabras, clave: t.clave, rev: t.palabras.map(() => 0),
      empieza: t.empieza, turno: t.empieza, nTurno: (s.nTurno || 0) + 1, pista: null, toques: 0, ganador: null, motivo: null,
      log: [], marcas: {}, registrada: false, cats: t.cats, usados: 0
    });
    // Cooperativo: todos juegan con el color que empieza (el de 9 palabras)
    if (s.coop) s.jugadores.forEach(j => { j.equipo = t.empieza; });
    anotarUsadas(t.palabras);
    evento(s, 'inicio');
  }

  const quedan = (s, l) => s.clave.filter((c, i) => c === l && !s.rev[i]).length;
  const total = (s, l) => s.clave.filter(c => c === l).length;
  const jugador = (s, id) => s.jugadores.find(j => j.id === id);
  const activos = s => s.jugadores.filter(j => j.conectado);
  const delEquipo = (s, l) => s.jugadores.filter(j => j.equipo === l);
  const jefeDe = (s, l) => s.jugadores.find(j => j.equipo === l && j.jefe);

  function cerrarLog(s) {
    const u = s.log[s.log.length - 1];
    if (u) u.cerrado = true;
  }

  /** costo: turnos que se gastan en cooperativo (2 si tocaron una palabra del otro color). */
  function finTurno(s, tipo, costo) {
    cerrarLog(s);
    s.nTurno = (s.nTurno || 0) + 1;
    s.pista = null;
    s.toques = 0;
    s.marcas = {};
    if (s.coop) {
      s.usados = Math.min(s.turnosMax, (s.usados || 0) + (costo || 1));
      if (s.usados >= s.turnosMax) return terminar(s, null, 'turnos');
    } else {
      s.turno = otro(s.turno);
    }
    evento(s, tipo || 'turno');
  }

  function terminar(s, ganador, motivo, i) {
    cerrarLog(s);
    s.fase = 'final';
    s.ganador = ganador;
    s.motivo = motivo;
    s.pista = null;
    s.marcas = {};
    evento(s, 'final', i);
  }

  /** Devuelve un texto con el problema de la pista, o null si está bien. */
  function errorPista(s, palabra) {
    const p = norm(palabra);
    if (!p) return 'Escribe la pista.';
    if (/\s/.test(p)) return 'La pista tiene que ser UNA sola palabra.';
    if (p.length > 24) return 'La pista es muy larga.';
    const choca = s.palabras.find((w, i) => {
      if (s.rev[i]) return false;
      const k = norm(w);
      return k === p || (Math.min(k.length, p.length) >= 4 && (k.startsWith(p) || p.startsWith(k)));
    });
    if (choca) return `No vale: se parece demasiado a «${choca}», que está en el tablero.`;
    return null;
  }

  function revelar(s, i) {
    s.rev[i] = 1;
    const tipo = s.clave[i];
    s.toques++;
    Object.keys(s.marcas).forEach(k => { if (s.marcas[k] === i) delete s.marcas[k]; });
    let u = s.log[s.log.length - 1];
    if (!u || u.cerrado || u.l !== s.turno) { u = { l: s.turno, palabra: null, n: null, r: [] }; s.log.push(u); }
    u.r.push(i);

    if (tipo === 'x') return terminar(s, s.coop ? null : otro(s.turno), 'bomba', i);
    if (s.coop) {
      if (!quedan(s, s.turno)) return terminar(s, s.turno, 'todas', i);
      if (tipo !== s.turno) return finTurno(s, tipo === 'n' ? 'fallo' : 'trampa', tipo === 'n' ? 1 : 2);
      if (s.pista && s.pista.n > 0 && s.pista.n !== INF && s.toques >= s.pista.n + 1) return finTurno(s, 'limite');
      return evento(s, 'acierto', i);
    }
    if (!quedan(s, 'a')) return terminar(s, 'a', 'todas', i);
    if (!quedan(s, 'b')) return terminar(s, 'b', 'todas', i);
    if (tipo !== s.turno) return finTurno(s, 'fallo');
    if (s.pista && s.pista.n > 0 && s.pista.n !== INF && s.toques >= s.pista.n + 1) return finTurno(s, 'limite');
    evento(s, 'acierto', i);
  }

  /** Acciones de juego. ctx: { local, host }. Devuelve true si cambió algo. */
  function accion(s, jid, a, ctx) {
    const me = jugador(s, jid);
    const enTurno = !!ctx.local || !!(me && me.equipo === s.turno);
    const esJefe = !ctx.local && !!(me && me.jefe);
    const i = +a.i;
    const indiceOk = Number.isInteger(i) && i >= 0 && i < s.palabras.length && !s.rev[i];

    if (a.a === 'pista') {
      if (s.fase !== 'juego' || s.pista || (s.voz && !ctx.local)) return false;
      if (!ctx.local && !(enTurno && esJefe)) return false;
      if (errorPista(s, a.palabra)) return false;
      const n = +a.n === INF ? INF : Math.max(0, Math.min(9, Math.floor(+a.n || 0)));
      s.pista = { palabra: String(a.palabra).trim().slice(0, 24), n };
      s.toques = 0;
      const u = s.log[s.log.length - 1];
      if (u && !u.cerrado && u.l === s.turno && !u.palabra) { u.palabra = s.pista.palabra; u.n = n; }
      else s.log.push({ l: s.turno, palabra: s.pista.palabra, n, r: [] });
      evento(s, 'pista');
      return true;
    }
    if (a.a === 'marcar') {
      if (ctx.local || s.fase !== 'juego' || !(s.pista || s.voz) || !enTurno || esJefe || !indiceOk) return false;
      if (s.marcas[jid] === i) delete s.marcas[jid]; else s.marcas[jid] = i;
      return true;
    }
    if (a.a === 'revelar') {
      if (s.fase !== 'juego' || !indiceOk) return false;
      if (!ctx.local && !(enTurno && !esJefe && (s.pista || s.voz))) return false;
      revelar(s, i);
      return true;
    }
    if (a.a === 'pasar') {
      if (s.fase !== 'juego') return false;
      if (!(ctx.local || ctx.host || (enTurno && !esJefe && (s.pista || s.voz) && s.toques > 0))) return false;
      finTurno(s);
      return true;
    }
    return false;
  }

  function vista(s, jid, ctx) {
    const me = jid ? jugador(s, jid) : null;
    const jefe = !!(me && me.jefe);
    const verTodo = s.fase === 'final' || jefe;
    const marcas = {};
    Object.keys(s.marcas).forEach(id => {
      const j = jugador(s, id);
      if (j) (marcas[s.marcas[id]] = marcas[s.marcas[id]] || []).push(j.nombre);
    });
    return {
      fase: s.fase, local: !!ctx.local, esHost: !!ctx.host, yo: jid || null,
      codigo: s.codigo || null, semilla: s.semilla,
      mi: me ? { equipo: me.equipo || null, jefe } : null,
      cartas: s.palabras.map((p, i) => ({
        p, r: !!s.rev[i], c: (s.rev[i] || verTodo) ? s.clave[i] : null,
        m: marcas[i] || [], mia: !!jid && s.marcas[jid] === i
      })),
      claveLocal: ctx.local ? s.clave.slice() : null,
      voz: !!s.voz, cats: s.cats || [], empieza: s.empieza, turno: s.turno, nTurno: s.nTurno || 0, pista: s.pista, toques: s.toques,
      ganador: s.ganador, motivo: s.motivo, nombres: s.nombres,
      coop: !!s.coop, turnosMax: s.turnosMax || 8, usados: s.usados || 0,
      quedan: { a: quedan(s, 'a'), b: quedan(s, 'b') }, total: { a: total(s, 'a'), b: total(s, 'b') },
      log: s.log.map(u => ({ l: u.l, palabra: u.palabra, n: u.n, r: u.r.map(k => ({ p: s.palabras[k], c: s.clave[k] })) })),
      jugadores: s.jugadores.map(j => ({ id: j.id, nombre: j.nombre, conectado: j.conectado, equipo: j.equipo, jefe: j.jefe })),
      anfitrion: (jugador(s, s.anfitrionId) || {}).nombre || '',
      evento: s.evento
    };
  }

  /** Suma la partida al marcador general (una sola vez). */
  function registrar(s) {
    if (s.registrada || s.fase !== 'final') return;
    s.registrada = true;
    if (s.coop) {
      // Cooperativo: un solo equipo, suma las palabras encontradas y la victoria si las encontró todas
      const id = (s.equiposApp || ['pista:coop'])[0];
      const e = app.equipo(id);
      const l = s.empieza;
      app.registrarPartida(ID, NOMBRE + ' (coop)', [{ id, nombre: s.nombres[l], color: e ? e.color : LADOS[l].color,
        puntos: total(s, l) - quedan(s, l) }], s.ganador ? [id] : []);
      return;
    }
    const ids = s.equiposApp || ['pista:a', 'pista:b'];
    const res = ['a', 'b'].map((l, k) => {
      const e = app.equipo(ids[k]);
      return { id: ids[k], nombre: s.nombres[l], color: e ? e.color : LADOS[l].color, puntos: total(s, l) - quedan(s, l) };
    });
    app.registrarPartida(ID, NOMBRE, res, [ids[s.ganador === 'a' ? 0 : 1]]);
  }

  // =====================================================================
  //  SESIÓN (local, anfitrión o invitado)
  // =====================================================================
  let ses = null;

  function cerrarSesion() {
    if (!ses) return;
    if (ses.red) ses.red.cerrar();
    if (ses.liberar) ses.liberar();
    if (app) app.setModoJuego(false);
    ses = null;
  }

  function iniciarSesion(datos) {
    ses = Object.assign({
      local: false, v: null, conectado: true, motivo: null, sel: null, borrador: { txt: '', n: 1 },
      firma: null, ultimoEvento: null, fasePintada: null
    }, datos);
    ses.liberar = mantenerPantalla();
    const rol = ses.rol;
    app.alSalir(() => {
      if (rol === 'anfitrion') Store.quitar('pista.online');
      if (rol === 'invitado') { try { sessionStorage.removeItem('jdm.enSala'); } catch (e) { /* nada */ } }
      cerrarSesion();
    });
    if (rol !== 'local') {
      app.setGuardia(() => confirm(rol === 'anfitrion'
        ? '¿Cerrar la sala? Los demás quedarán desconectados.'
        : '¿Salir de la sala?'));
    }
    document.addEventListener('pointerdown', () => app.sonido.desbloquear(), { once: true });
  }

  function hacer(a) {
    if (!ses) return;
    if (ses.rol === 'local') return hacerLocal(a);
    if (ses.rol === 'anfitrion') return accionHost(ses.yo, a);
    if (ses.red) ses.red.enviar(Object.assign({ t: 'acc' }, a));
  }

  // ---------- Tablero compartido ----------
  function hacerLocal(a) {
    const s = ses.s;
    if (a.a === 'otraPartida') partidaNueva(s, semillaFresca(s.cats || cargarConfig().cats));
    else if (!accion(s, null, a, { local: true, host: true })) return;
    ses.sel = null;
    registrar(s);
    Store.set('pista.local', s);
    pintar();
  }

  /** eqB === null: cooperativo (un solo equipo contra el tablero). */
  function empezarLocal(eqA, eqB) {
    cerrarSesion();
    const s = estadoNuevo();
    s.coop = !eqB;
    s.nombres = { a: eqA.nombre, b: eqB ? eqB.nombre : eqA.nombre };
    s.equiposApp = eqB ? [eqA.id, eqB.id] : [eqA.id];
    partidaNueva(s, semillaFresca(cargarConfig().cats));
    Store.set('pista.local', s);
    abrirLocal(s);
  }

  function abrirLocal(s) {
    iniciarSesion({ rol: 'local', local: true, s });
    pintar();
  }

  // ---------- Anfitrión ----------
  function abrirAnfitrion() {
    cerrarSesion();
    const g = Store.get('pista.online', null);
    if (g && g.s && Date.now() - g.guardado < VIGENCIA) return crearSala(g.s);

    pedirNombre(nombre => {
      const yo = Red.miId();
      const s = estadoNuevo();
      s.codigo = Red.codigoNuevo();
      s.anfitrionId = yo;
      s.jugadores.push({ id: yo, nombre, conectado: true, equipo: 'a', jefe: false });
      crearSala(s);
    });
  }

  function crearSala(s) {
    const yo = Red.miId();
    // Si el anfitrión volvió desde otra pestaña, se le asigna su nuevo id
    if (s.anfitrionId !== yo) {
      const j = jugador(s, s.anfitrionId);
      if (j) j.id = yo;
      if (s.marcas[s.anfitrionId] !== undefined) { s.marcas[yo] = s.marcas[s.anfitrionId]; delete s.marcas[s.anfitrionId]; }
      s.anfitrionId = yo;
    }
    s.jugadores.forEach(j => { j.conectado = j.id === yo; });

    iniciarSesion({ rol: 'anfitrion', yo, codigo: s.codigo, s, conectado: false, motivo: 'abriendo' });
    ses.red = Red.anfitrion(s.codigo, {
      alListo() { if (!ses) return; ses.conectado = true; ses.motivo = null; difundir(); },
      alError(tipo) { if (!ses) return; ses.motivo = tipo; if (tipo !== 'ocupado') ses.conectado = false; pintar(true); },
      alEntrar(id, nombre) { if (ses) jugadorEntra(id, nombre); },
      alSalir(id) { if (ses) jugadorSale(id); },
      alMensaje(id, msg) { if (ses && msg.t === 'acc') accionHost(id, msg); }
    });
    difundir();
  }

  function nombreLibre(s, nombre, idPropio) {
    const base = String(nombre || '').trim().slice(0, 20) || 'Jugador';
    const usados = s.jugadores.filter(j => j.id !== idPropio).map(j => j.nombre.toLowerCase());
    let n = base, k = 2;
    while (usados.includes(n.toLowerCase())) n = `${base} ${k++}`;
    return n;
  }

  /** El equipo con menos gente (para los que van llegando). */
  function equipoChico(s) {
    if (s.coop) return s.fase === 'sala' ? 'a' : s.empieza;
    const na = delEquipo(s, 'a').length, nb = delEquipo(s, 'b').length;
    return na <= nb ? 'a' : 'b';
  }

  function jugadorEntra(id, nombre) {
    const s = ses.s;
    const j = jugador(s, id);
    if (j) {
      j.conectado = true;
      if (nombre && nombre !== j.nombre) j.nombre = nombreLibre(s, nombre, id);
    } else {
      s.jugadores.push({ id, nombre: nombreLibre(s, nombre, id), conectado: true, equipo: equipoChico(s), jefe: false });
    }
    difundir();
  }

  function jugadorSale(id) {
    const j = jugador(ses.s, id);
    if (!j) return;
    j.conectado = false;
    delete ses.s.marcas[id];
    difundir();
  }

  function hacerJefe(s, j) {
    s.jugadores.forEach(x => { if (x.equipo === j.equipo) x.jefe = false; });
    j.jefe = true;
    delete s.marcas[j.id];
  }

  /** Para la siguiente partida: en cada equipo pasa a ser jefe el que sigue. */
  function rotarJefes(s) {
    ['a', 'b'].forEach(l => {
      const gente = delEquipo(s, l).filter(j => j.conectado);
      if (gente.length < 2) return;
      const k = gente.findIndex(j => j.jefe);
      hacerJefe(s, gente[(k + 1) % gente.length]);
    });
  }

  function asegurarJefes(s) {
    ['a', 'b'].forEach(l => {
      const jefe = jefeDe(s, l);
      if (jefe && jefe.conectado) return;
      const gente = delEquipo(s, l).filter(j => j.conectado);
      if (gente.length) hacerJefe(s, gente[Math.floor(Math.random() * gente.length)]);
    });
  }

  const listoParaEmpezar = s => (s.coop
    ? activos(s).length >= MIN_COOP
    : ['a', 'b'].every(l => delEquipo(s, l).filter(j => j.conectado).length >= MIN_POR_EQUIPO));

  /** Cooperativo: todos en un mismo equipo y con un solo jefe. */
  function juntarTodos(s) {
    const jefe = s.jugadores.find(j => j.jefe && j.conectado);
    s.jugadores.forEach(j => { j.equipo = 'a'; j.jefe = j === jefe; });
  }

  function accionHost(jid, a) {
    const s = ses.s;
    const host = jid === s.anfitrionId;
    const me = jugador(s, jid);
    let ok = false;
    if (a.a === 'equipo') {
      if (me && s.fase === 'sala' && !s.coop && (a.l === 'a' || a.l === 'b') && me.equipo !== a.l) { me.equipo = a.l; me.jefe = false; ok = true; }
    } else if (a.a === 'coop') {
      if (host && s.fase === 'sala') {
        s.coop = !!a.on;
        if (s.coop) juntarTodos(s);
        else barajar(activos(s)).forEach((j, k) => { j.equipo = k % 2 ? 'b' : 'a'; j.jefe = false; });
        Store.set('pista.config', Object.assign(cargarConfig(), { coop: s.coop }));
        ok = true;
      }
    } else if (a.a === 'turnos') {
      if (host && s.fase === 'sala' && TURNOS_COOP.some(t => t.n === +a.n)) {
        s.turnosMax = +a.n;
        Store.set('pista.config', Object.assign(cargarConfig(), { turnos: s.turnosMax }));
        ok = true;
      }
    } else if (a.a === 'jefe') {
      if (me && s.fase === 'sala' && me.equipo) {
        if (me.jefe) me.jefe = false; else hacerJefe(s, me);
        ok = true;
      }
    } else if (a.a === 'voz') {
      if (host) {
        s.voz = a.on === undefined ? !s.voz : !!a.on;
        Store.set('pista.config', Object.assign(cargarConfig(), { voz: s.voz }));
        ok = true;
      }
    } else if (a.a === 'cats') {
      const ids = Array.isArray(a.ids) ? a.ids.filter(catPorId) : [];
      if (host && s.fase === 'sala' && ids.length) {
        s.cats = ids;
        Store.set('pista.config', Object.assign(cargarConfig(), { cats: ids }));
        ok = true;
      }
    } else if (a.a === 'hacerJefe') {
      const j = jugador(s, a.id);
      if (host && j && j.equipo) { hacerJefe(s, j); ok = true; }
    } else if (a.a === 'mezclar') {
      if (host && s.fase === 'sala' && !s.coop) {
        const gente = barajar(activos(s));
        gente.forEach((j, k) => { j.equipo = k % 2 ? 'b' : 'a'; j.jefe = false; });
        asegurarJefes(s);
        ok = true;
      }
    } else if (a.a === 'empezar') {
      if (host && s.fase === 'sala' && listoParaEmpezar(s)) { asegurarJefes(s); partidaNueva(s, semillaFresca(s.cats)); ok = true; }
    } else if (a.a === 'otraPartida') {
      if (host && s.fase !== 'sala' && listoParaEmpezar(s)) { rotarJefes(s); asegurarJefes(s); partidaNueva(s, semillaFresca(s.cats)); ok = true; }
    } else if (a.a === 'volverSala') {
      if (host && s.fase !== 'sala') { s.fase = 'sala'; s.pista = null; s.marcas = {}; if (s.coop) juntarTodos(s); ok = true; }
    } else if (a.a === 'quitar') {
      const j = jugador(s, a.id);
      if (host && j && !j.conectado && j.id !== s.anfitrionId) { s.jugadores = s.jugadores.filter(x => x !== j); ok = true; }
    } else {
      ok = accion(s, jid, a, { host });
    }
    if (!ok) return;
    registrar(s);
    difundir();
  }

  function difundir() {
    if (!ses || !ses.s) return;
    const s = ses.s;
    const ahora = Date.now();
    s.jugadores.forEach(j => {
      if (j.id !== ses.yo && j.conectado && ses.red) {
        ses.red.enviarA(j.id, { t: 'estado', juego: ID, v: vista(s, j.id, { host: false }), ahora });
      }
    });
    Store.set('pista.online', { s, guardado: ahora });
    ses.v = vista(s, ses.yo, { host: true });
    pintar();
  }

  // ---------- Invitado (la conexión la abre "Unirse a una sala") ----------
  function tomarInvitado(a, d) {
    app = a;
    cerrarSesion();
    app.setTitulo(NOMBRE);
    iniciarSesion({ rol: 'invitado', yo: d.yo, codigo: d.codigo, red: d.red, conectado: true });
    const red = d.red;
    d.h.alConexion = (ok, motivo) => {
      if (!ses || ses.red !== red) return;
      ses.conectado = ok;
      ses.motivo = ok ? null : motivo;
      pintar(true);
    };
    d.h.alMensaje = msg => {
      if (!ses || ses.red !== red || !msg) return;
      if (msg.t === 'estado' && msg.juego === ID) { ses.v = msg.v; pintar(); }
    };
    ses.v = d.msg.v;
    pintar();
  }

  function pedirNombre(listo) {
    app.render(`
      <section class="card entrar-sala">
        <h2>📡 Crear sala de ${NOMBRE}</h2>
        <form id="f" class="form-sala">
          <label>Tu nombre
            <input class="input" id="nombre" value="${esc(Store.get('miNombre', ''))}" maxlength="20"
              autocomplete="nickname" placeholder="Ej: Cata" required>
          </label>
          <button class="btn btn-primario btn-grande">Crear sala ▶</button>
        </form>
        ${!Red.disponible() ? '<p class="aviso">⚠️ No se pudo cargar el módulo de conexión. Revisa tu internet y recarga.</p>' : ''}
        ${location.protocol === 'file:' ? `<p class="aviso">⚠️ La app está abierta como archivo local.
          Para jugar con varios celulares tiene que estar publicada en internet (https), por ejemplo en GitHub Pages.</p>` : ''}
      </section>`, raiz => {
      const inp = raiz.querySelector('#nombre');
      inp.focus();
      raiz.querySelector('#f').addEventListener('submit', e => {
        e.preventDefault();
        const nombre = inp.value.trim().slice(0, 20);
        if (!nombre) { inp.focus(); return; }
        if (!Red.disponible()) { alert('No se pudo cargar el módulo de conexión. Revisa tu internet y recarga la página.'); return; }
        Store.set('miNombre', nombre);
        app.sonido.desbloquear();
        listo(nombre);
      });
    });
  }

  // =====================================================================
  //  PANTALLAS
  // =====================================================================
  const MOTIVOS = {
    abriendo: 'Abriendo la sala…',
    conectando: 'Conectando…',
    ocupado: 'Recuperando el código de la sala… (puede tardar unos segundos)',
    'sin-anfitrion': 'No encontramos la sala. Reintentando…',
    red: 'Se cortó la conexión. Reintentando…',
    lento: 'La conexión está lenta. Reintentando…',
    navegador: 'Este navegador no permite jugar en red. Prueba con Chrome, Safari o Firefox actualizados.'
  };

  const lado = (v, l) => `${LADOS[l].emoji} ${esc(v.nombres[l])}`;
  const textoN = n => (n === INF ? '∞' : String(n));
  const ICONO_TIPO = { a: '🔴', b: '🔵', n: '⚪', x: '💣' };
  const jefeNombre = (v, l) => (v.jugadores.find(j => j.equipo === l && j.jefe) || {}).nombre || 'el jefe';

  function puedeTocar(v) {
    if (v.fase !== 'juego') return false;
    if (v.local) return true;
    return !!((v.pista || v.voz) && v.mi && v.mi.equipo === v.turno && !v.mi.jefe);
  }

  function htmlMarcador(v) {
    if (v.coop) {
      const l = v.empieza;
      const quedanT = v.turnosMax - v.usados;
      return `<div class="pc-marcador">
        <div class="pc-lado activo" style="--c:${LADOS[l].color}">
          <span class="pc-lado-nombre">${lado(v, l)}</span>
          <span><b>${v.quedan[l]}</b> <small>de ${v.total[l]} por encontrar</small></span>
        </div>
        <div class="pc-lado ${quedanT <= 2 && v.fase === 'juego' ? 'activo' : ''}" style="--c:#ffc145">
          <span class="pc-lado-nombre">⏳ Turnos</span>
          <span><b>${quedanT}</b> <small>de ${v.turnosMax} por jugar</small></span>
        </div>
      </div>`;
    }
    return `<div class="pc-marcador">${['a', 'b'].map(l => `
      <div class="pc-lado ${v.fase === 'juego' && v.turno === l ? 'activo' : ''}" style="--c:${LADOS[l].color}">
        <span class="pc-lado-nombre">${lado(v, l)}</span>
        <span><b>${v.quedan[l]}</b> <small>de ${v.total[l]} por encontrar</small></span>
      </div>`).join('')}</div>`;
  }

  const claseLargo = p => (p.length >= 11 ? 'muy-largo' : p.length >= 8 ? 'largo' : '');

  function htmlTablero(v) {
    const tocable = puedeTocar(v);
    const nueva = v.evento && v.evento.i !== null ? v.evento.i : -1;
    return `<div class="pc-tablero ${v.fase === 'final' ? 'fin' : ''}" id="tablero">${v.cartas.map((c, i) => {
      const cls = ['pc-carta', claseLargo(c.p)];
      if (c.r) cls.push('rev', 't-' + c.c);
      else if (c.c) cls.push('k-' + c.c);
      if (i === nueva && c.r) cls.push('nueva');
      if ((v.local && ses.sel === i) || c.mia) cls.push('sel');
      if (!tocable || c.r) cls.push('quieto');
      const k = v.claveLocal && !c.r ? ` data-k="${v.claveLocal[i]}"` : '';
      return `<button type="button" class="${cls.join(' ')}" data-i="${i}"${k}>
        <span class="pc-palabra">${esc(c.p)}</span>
        ${c.r && c.c === 'x' ? '<span class="pc-icono">💣</span>' : ''}
        ${c.m.length ? `<span class="pc-marcas">👆 ${c.m.map(esc).join(', ')}</span>` : ''}
      </button>`;
    }).join('')}</div>`;
  }

  function htmlFormPista(v) {
    const b = ses.borrador;
    return `
      <form class="pc-form" id="formPista">
        <input class="input" id="pistaTxt" maxlength="24" autocomplete="off" autocapitalize="characters"
          placeholder="Una palabra" value="${esc(b.txt)}" aria-label="Pista">
        <div class="pc-numeros" role="group" aria-label="¿Cuántas palabras?">
          ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, INF].map(n =>
            `<button type="button" class="pc-num ${b.n === n ? 'on' : ''}" data-n="${n}">${textoN(n)}</button>`).join('')}
        </div>
        <button class="btn btn-primario">Dar pista ▶</button>
      </form>`;
  }

  function htmlPista(v) {
    const p = v.pista;
    const max = p.n === 0 || p.n === INF ? '∞' : p.n + 1;
    return `<div class="pc-pista">«${esc(p.palabra)}» <span>${textoN(p.n)}</span></div>
      <small>Intentos: ${v.toques} de ${max}</small>`;
  }

  function htmlConfirmar(v) {
    const i = v.local ? ses.sel : v.cartas.findIndex(c => c.mia);
    if (i === null || i < 0 || !v.cartas[i] || v.cartas[i].r) return '';
    return `<div class="pc-confirmar">
      <span>¿Revelar <b>${esc(v.cartas[i].p)}</b>?</span>
      <button type="button" class="btn btn-primario btn-chico" data-acc="revelar" data-i="${i}">Sí, revelar</button>
      <button type="button" class="btn btn-sec btn-chico" data-acc="${v.local ? 'deseleccionar' : 'marcar'}" data-i="${i}">Cancelar</button>
    </div>`;
  }

  function htmlTurno(v) {
    const l = v.turno;
    const c = LADOS[l].color;
    let cuerpo = '';
    if (v.local) {
      cuerpo = v.pista
        ? `${htmlPista(v)}<p class="ayuda">Toca una palabra y confirma. Toca de nuevo para revelarla al tiro.</p>`
        : v.voz
        ? `<p>🗣️ El jefe de pistas de ${lado(v, l)} dice su pista <b>en voz alta</b>: una palabra y un número.</p>
            <p class="ayuda">Toquen las palabras y confirmen. ${v.toques ? `Llevan ${v.toques}.` : ''}</p>`
        : `<p class="ayuda">El jefe de pistas de ${lado(v, l)} da su pista en voz alta: <b>una palabra y un número</b>.
            Anótala si quieren (opcional) o toquen directo las palabras.</p>${htmlFormPista(v)}`;
    } else {
      const mio = v.mi && v.mi.equipo === l;
      if (!v.pista && v.voz) {
        cuerpo = mio && v.mi.jefe
          ? '<p><b>¡Te toca! 🗣️</b> Di tu pista <b>en voz alta</b>: una palabra y cuántas son. Tu equipo ya puede tocar.</p>'
          : mio
          ? `<p>🗣️ Escuchen la pista de <b>${esc(jefeNombre(v, l))}</b>.</p>
             <p class="ayuda">Toca una palabra para marcarla (tu equipo la ve) y confírmala para revelarla.</p>`
          : `<p class="ayuda">🗣️ ${esc(jefeNombre(v, l))} da la pista en voz alta.</p>`;
        if (v.toques) cuerpo += `<small>Llevan ${v.toques} ${v.toques === 1 ? 'palabra' : 'palabras'}</small>`;
      } else if (!v.pista) {
        cuerpo = mio && v.mi.jefe
          ? `<p><b>¡Te toca dar la pista! 🕵️</b> Una palabra que conecte palabras de tu color y cuántas son.</p>${htmlFormPista(v)}`
          : `<p class="ayuda">⏳ ${esc(jefeNombre(v, l))} está pensando la pista…</p>`;
      } else {
        cuerpo = htmlPista(v) + (mio && !v.mi.jefe
          ? '<p class="ayuda">Toca una palabra para marcarla (tu equipo la ve) y confírmala para revelarla.</p>'
          : mio ? '<p class="ayuda">Tu equipo está adivinando. ¡No hagas caras! 😶</p>' : '');
      }
    }
    if (v.coop) cuerpo += `<small class="nota">⚪ termina el turno · ${LADOS[otro(l)].emoji} les quita un turno extra · 💣 pierden</small>`;
    return `<div class="pc-turno" style="--c:${c}">
      <div class="pc-turno-quien">${v.coop
        ? `Turno ${Math.min(v.usados + 1, v.turnosMax)} de ${v.turnosMax}${v.usados + 1 >= v.turnosMax ? ' · ¡el último! 😬' : ''}`
        : `Turno de ${lado(v, l)}`}</div>
      ${cuerpo}
    </div>`;
  }

  function htmlLog(v) {
    if (!v.log.length) return '';
    return `<details class="pc-log">
      <summary>📜 Pistas dadas (${v.log.length})</summary>
      <ul>${v.log.slice().reverse().map(u => `
        <li><span style="color:${LADOS[u.l].color}">${LADOS[u.l].emoji}</span>
          <b>${u.palabra ? esc(u.palabra) + ' · ' + textoN(u.n) : (v.voz ? '🗣️ en voz alta' : '(sin anotar)')}</b>
          ${u.r.length ? '→ ' + u.r.map(r => `${ICONO_TIPO[r.c]} ${esc(r.p)}`).join(', ') : ''}</li>`).join('')}</ul>
    </details>`;
  }

  function htmlRol(v) {
    if (v.local || !v.mi) return '';
    const l = v.mi.equipo;
    if (!l) return '';
    return `<div class="pc-rol" style="--c:${LADOS[l].color}">${v.mi.jefe
      ? `🕵️ Eres <b>jefe de pistas</b> de ${lado(v, l)}: ves la clave, ¡que no la vean los demás!`
      : `Adivinas para ${lado(v, l)}`}</div>`;
  }

  function htmlOpcionesHost(v) {
    if (v.local) {
      return `<div class="fila-botones">
          <button type="button" class="btn btn-sec" data-acc="pasar">⏭️ Terminar turno</button>
          <button type="button" class="btn btn-sec" id="verClave">🔑 Mostrar clave (jefes)</button>
        </div>
        <details class="talla-host">
          <summary>⚙️ Más opciones</summary>
          <button type="button" class="btn btn-sec btn-chico" id="claveOtro">📱 Ver la clave en otro celular (código ${esc(v.semilla)})</button>
          <button type="button" class="btn btn-sec btn-chico" data-acc="otraPartida">🔄 Nuevo tablero</button>
          <button type="button" class="btn btn-sec btn-chico" data-reglas>📖 Reglas</button>
        </details>`;
    }
    const mio = v.mi && v.mi.equipo === v.turno && !v.mi.jefe;
    let html = '';
    if (v.fase === 'juego' && mio && (v.pista || v.voz)) {
      html += `<button type="button" class="btn btn-sec" data-acc="pasar" ${v.toques ? '' : 'disabled'}>⏭️ Terminar turno</button>`;
      if (!v.toques) html += '<p class="ayuda centrado">Hay que adivinar al menos una palabra antes de pasar.</p>';
    }
    if (v.esHost) {
      html += `<details class="talla-host">
        <summary>⚙️ Opciones del anfitrión</summary>
        <button type="button" class="btn btn-sec btn-chico" data-acc="pasar">⏭️ Pasar el turno</button>
        <button type="button" class="btn btn-sec btn-chico" data-acc="voz">${v.voz ? '✍️ Volver a escribir las pistas' : '🗣️ Pistas en voz alta (sin escribirlas)'}</button>
        <p class="ayuda">🕵️ Cambiar jefe de pistas (si alguno se desconectó):</p>
        <div class="chips">${v.jugadores.filter(j => j.equipo && !j.jefe).map(j =>
          `<button type="button" class="chip" data-acc="hacerJefe" data-id="${j.id}">${LADOS[j.equipo].emoji} ${esc(j.nombre)}</button>`).join('')}</div>
        <button type="button" class="btn btn-sec btn-chico" data-acc="otraPartida">🔄 Nuevo tablero</button>
        <button type="button" class="btn btn-sec btn-chico" data-acc="volverSala">↩️ Volver a la sala (cambiar equipos)</button>
      </details>`;
    }
    return html + '<button type="button" class="btn btn-sec btn-chico centrar" data-reglas>📖 Reglas</button>';
  }

  function htmlJuego(v) {
    return `
      ${htmlRol(v)}
      ${htmlMarcador(v)}
      ${htmlTurno(v)}
      ${puedeTocar(v) ? htmlConfirmar(v) : ''}
      ${htmlTablero(v)}
      ${htmlOpcionesHost(v)}
      ${htmlLog(v)}`;
  }

  function htmlFinal(v) {
    if (v.coop) return htmlFinalCoop(v);
    const g = v.ganador;
    const motivo = v.motivo === 'bomba'
      ? `💣 ${lado(v, otro(g))} tocó la bomba.`
      : `¡Encontró todas sus palabras!`;
    return `
      <div class="pc-ganador" style="--c:${LADOS[g].color}">
        <div class="pc-copa">🏆</div>
        <h2>¡Gana ${lado(v, g)}!</h2>
        <p>${motivo}</p>
      </div>
      ${htmlMarcador(v)}
      ${htmlTablero(v)}
      ${botonesFinal(v)}
      ${htmlLog(v)}`;
  }

  function botonesFinal(v) {
    if (v.local) {
      return `<button type="button" class="btn btn-primario btn-grande" data-acc="otraPartida">🔄 Otra partida</button>
        <button type="button" class="btn btn-sec" data-ir="#/juego/${ID}">⚙️ Cambiar equipos</button>`;
    }
    if (v.esHost) {
      return `<button type="button" class="btn btn-primario btn-grande" data-acc="otraPartida">🔄 Otra partida <small>(${v.coop ? 'cambia el jefe' : 'cambian los jefes'})</small></button>
        <button type="button" class="btn btn-sec" data-acc="volverSala">↩️ Volver a la sala</button>`;
    }
    return '<p class="ayuda centrado">⏳ Esperando a que el anfitrión arme otra partida…</p>';
  }

  function htmlFinalCoop(v) {
    const l = v.empieza;
    const gano = !!v.ganador;
    const titulo = gano ? '¡Lo lograron! 🎉' : 'Perdieron 😵';
    const motivo = gano
      ? `Encontraron las ${v.total[l]} palabras usando ${v.usados + 1} de ${v.turnosMax} turnos.`
      : v.motivo === 'bomba'
      ? `💣 Tocaron la bomba. Les faltaban ${v.quedan[l]}.`
      : `⏳ Se acabaron los turnos. Les faltaban ${v.quedan[l]}.`;
    return `
      <div class="pc-ganador" style="--c:${gano ? LADOS[l].color : '#9a917a'}">
        <div class="pc-copa">${gano ? '🏆' : '💀'}</div>
        <h2>${titulo}</h2>
        <p>${motivo}</p>
      </div>
      ${htmlMarcador(v)}
      ${htmlTablero(v)}
      ${botonesFinal(v)}
      ${htmlLog(v)}`;
  }

  // ----- Sala de espera (solo en red) -----
  function linkSala(codigo) { return location.origin + location.pathname + '#/unirse/' + codigo; }
  function linkClave(semilla) { return location.origin + location.pathname + '#/juego/' + ID + '/clave/' + semilla; }

  function qrSvg(texto) {
    if (typeof window.qrcode !== 'function') return '';
    try {
      const q = window.qrcode(0, 'M');
      q.addData(texto);
      q.make();
      return q.createSvgTag({ cellSize: 5, margin: 2, scalable: true, alt: 'Código QR' });
    } catch (e) { return ''; }
  }

  function htmlSala(v) {
    const mi = v.mi || {};
    const listo = v.coop
      ? v.jugadores.filter(j => j.conectado).length >= MIN_COOP
      : ['a', 'b'].every(l => v.jugadores.filter(j => j.equipo === l && j.conectado).length >= MIN_POR_EQUIPO);
    const columnas = (v.coop ? ['a'] : ['a', 'b']).map(l => {
      const gente = v.coop ? v.jugadores : v.jugadores.filter(j => j.equipo === l);
      return `<div class="pc-equipo" style="--c:${LADOS[l].color}">
        <h3>${v.coop ? '🤝 Todos juntos' : lado(v, l)} <small>· ${gente.length}</small></h3>
        <div class="personas">${gente.map(j => `
          <span class="persona ${j.conectado ? '' : 'desconectado'} ${j.id === v.yo ? 'yo' : ''}" style="--c:${LADOS[l].color}">
            <span class="persona-nombre">${j.jefe ? '🕵️ ' : ''}${esc(j.nombre)}</span>
            ${!j.conectado ? '<span class="persona-estado" title="Desconectado">📴</span>' : ''}
            ${v.esHost && !j.conectado ? `<button type="button" class="persona-x" data-acc="quitar" data-id="${j.id}" aria-label="Quitar">×</button>` : ''}
          </span>`).join('') || '<span class="ayuda">Nadie todavía</span>'}</div>
        ${!v.coop && mi.equipo !== l ? `<button type="button" class="btn btn-sec btn-chico" data-acc="equipo" data-l="${l}">Cambiarme aquí</button>` : ''}
      </div>`;
    }).join('');

    const cabecera = v.esHost ? (() => {
      const link = linkSala(v.codigo);
      return `<section class="card sala-codigo">
        <small>Código de la sala</small>
        <div class="codigo-grande">${esc(v.codigo)}</div>
        ${!ses.conectado ? `<p class="ayuda">${esc(MOTIVOS[ses.motivo] || MOTIVOS.abriendo)}</p>` : ''}
        ${location.protocol === 'file:'
          ? '<p class="aviso">⚠️ Abriste la app como archivo local: los demás no podrán entrar. Publícala en internet (https) para jugar en red.</p>'
          : `<div class="qr">${qrSvg(link)}</div>
             <p class="ayuda">Escaneen el QR, abran el link o entren a <b>🔗 Unirse a una sala</b> con el código.</p>
             <div class="fila-botones">
               <button type="button" class="btn btn-sec" id="compartir">📤 Compartir link</button>
               <button type="button" class="btn btn-sec" id="copiar">📋 Copiar link</button>
             </div>`}
      </section>`;
    })() : `<section class="card sala-codigo">
        <small>Estás en la sala de ${NOMBRE}</small>
        <div class="codigo-grande">${esc(v.codigo)}</div>
        <p class="ayuda">Anfitrión: <b>${esc(v.anfitrion)}</b></p>
      </section>`;

    return `
      ${cabecera}
      <h3 class="subtitulo">Modo</h3>
      ${v.esHost
        ? `<div class="chips">
             <button type="button" class="chip ${v.coop ? '' : 'on'}" data-coop="0">⚔️ Equipos</button>
             <button type="button" class="chip ${v.coop ? 'on' : ''}" data-coop="1">🤝 Cooperativo</button>
           </div>`
        : `<p class="ayuda">${v.coop ? '🤝 Cooperativo: todos juntos contra el tablero.' : '⚔️ Dos equipos, uno contra otro.'}</p>`}
      ${v.coop ? htmlTurnosCoop(v.turnosMax, v.esHost) : ''}
      <div class="pc-equipos ${v.coop ? 'uno' : ''}">${columnas}</div>
      ${mi.equipo ? `<button type="button" class="btn btn-sec" data-acc="jefe">${mi.jefe ? '🙅 Ya no quiero ser jefe' : '🕵️ Quiero ser jefe de pistas'}</button>` : ''}
      <p class="ayuda">${v.coop
        ? `Desde ${MIN_COOP} personas: un jefe de pistas y el resto adivina.`
        : `Cada equipo necesita al menos ${MIN_POR_EQUIPO} personas.`} Si nadie se ofrece de jefe 🕵️, se elige al azar.</p>
      <h3 class="subtitulo">Categorías</h3>
      ${v.esHost ? htmlChipsCats(v.cats) : `<p class="ayuda">${v.cats.map(id => { const c = catPorId(id); return c ? c.icono + ' ' + esc(c.nombre) : ''; }).join(' · ')}</p>`}
      ${v.esHost
        ? `<label class="switch"><input type="checkbox" data-voz ${v.voz ? 'checked' : ''}><span></span>
             <span class="pc-switch-txt">🗣️ Pista en voz alta <small class="nota">(están todos juntos: el jefe la dice y no la escribe)</small></span></label>`
        : `<p class="ayuda">${v.voz ? '🗣️ Las pistas se dicen en voz alta.' : '✍️ El jefe escribe la pista en su celular.'}</p>`}
      ${v.esHost ? `
        ${v.coop ? '' : '<button type="button" class="btn btn-sec" data-acc="mezclar">🔀 Equipos al azar</button>'}
        <button type="button" class="btn btn-primario btn-grande" data-acc="empezar" ${listo ? '' : 'disabled'}>¡Empezar partida! ▶</button>`
        : '<p class="ayuda centrado">⏳ Esperando a que el anfitrión empiece la partida…</p>'}
      <button type="button" class="btn btn-sec btn-chico centrar" data-reglas>📖 Reglas</button>`;
  }

  /** Dificultad del cooperativo (turnos disponibles). */
  function htmlTurnosCoop(n, editable) {
    if (!editable) {
      const t = TURNOS_COOP.find(x => x.n === n) || { nombre: '' };
      return `<p class="ayuda">${t.nombre} · ${n} turnos para encontrar las 9 palabras.</p>`;
    }
    return `<div class="chips">${TURNOS_COOP.map(t => `
      <button type="button" class="chip ${t.n === n ? 'on' : ''}" data-turnos="${t.n}">${t.nombre} <small>${t.n} turnos</small></button>`).join('')}</div>`;
  }

  function htmlChipsCats(sel) {
    return `<div class="chips">${CATS.map(c => `
      <button type="button" class="chip ${sel.includes(c.id) ? 'on' : ''}" data-cat="${c.id}">
        ${c.icono} ${esc(c.nombre)} <small>${c.palabras.length}</small></button>`).join('')}</div>`;
  }

  /** Activa/desactiva una categoría (sin dejar la lista vacía). Devuelve la lista nueva o null. */
  function alternarCat(sel, id) {
    const nueva = sel.includes(id) ? sel.filter(x => x !== id) : sel.concat(id);
    if (!nueva.length) { alert('Tiene que quedar al menos una categoría.'); return null; }
    return CATS.map(c => c.id).filter(x => nueva.includes(x));
  }

  // ----- Dibujo -----
  function bannerConexion() {
    if (!ses || ses.local || ses.conectado || !ses.v) return '';
    return `<div class="banner-red">🔌 ${esc(MOTIVOS[ses.motivo] || MOTIVOS.red)}</div>`;
  }

  function sonidos(v) {
    const e = v.evento;
    if (!e) return;
    if (ses.ultimoEvento === null) { ses.ultimoEvento = e.n; return; }
    if (e.n <= ses.ultimoEvento) return;
    ses.ultimoEvento = e.n;
    const mio = !v.local && v.mi && v.mi.equipo === v.turno;
    if (e.tipo === 'acierto') { app.sonido.ok(); vibrar(30); }
    if (e.tipo === 'fallo' || e.tipo === 'trampa') { app.sonido.error(); vibrar([80, 40, 80]); }
    if (e.tipo === 'limite') { app.sonido.ok(); app.sonido.tono(440, 0.15, 'sine', 0.12, 0.3); }
    if (e.tipo === 'turno' || e.tipo === 'inicio') { app.sonido.pase(); if (mio && v.mi.jefe) vibrar([60, 40, 60]); }
    if (e.tipo === 'pista') { app.sonido.pase(); if (mio && !v.mi.jefe) vibrar([60, 40, 60]); }
    if (e.tipo === 'final') {
      if (v.motivo === 'bomba') app.sonido.fin();
      if (v.coop) { if (v.ganador) { app.sonido.victoria(); vibrar([100, 60, 100]); } else if (v.motivo !== 'bomba') app.sonido.error(); }
      else if (v.local || (v.mi && v.mi.equipo === v.ganador)) { app.sonido.victoria(); vibrar([100, 60, 100]); }
      else if (v.motivo !== 'bomba') app.sonido.error();
    }
  }

  function vistaLocal() {
    return vista(ses.s, null, { local: true, host: true });
  }

  function pintar(forzar) {
    if (!ses || !app) return;
    const v = ses.local ? vistaLocal() : ses.v;

    if (!v) {
      app.render(`
        <div class="sala-espera">
          <div class="spinner"></div>
          <h2>Sala ${esc(ses.codigo || '')}</h2>
          <p class="ayuda centrado">${esc(MOTIVOS[ses.motivo] || MOTIVOS.conectando)}</p>
          <button type="button" class="btn btn-sec" data-ir="#/">Cancelar</button>
        </div>`);
      return;
    }

    sonidos(v);

    // Si solo cambió la lista de gente durante la partida, no se redibuja (así el jefe no pierde lo que escribe)
    const firma = JSON.stringify(Object.assign({}, v, v.fase === 'juego' ? { jugadores: null } : {}))
      + '|' + ses.sel + '|' + ses.conectado + '|' + ses.motivo;
    if (!forzar && firma === ses.firma) return;
    ses.firma = firma;
    // Borrador de pista nuevo en cada turno
    if (ses.turnoBorrador !== v.nTurno) { ses.turnoBorrador = v.nTurno; ses.borrador = { txt: '', n: 1 }; }

    const enfocado = document.activeElement && document.activeElement.id === 'pistaTxt';
    const mismaFase = ses.fasePintada === v.fase;
    const y = window.scrollY;
    const html = v.fase === 'sala' ? htmlSala(v) : v.fase === 'final' ? htmlFinal(v) : htmlJuego(v);
    app.render(`<div class="pc">${html}</div>${bannerConexion()}`, raiz => montar(raiz, v));
    if (mismaFase) window.scrollTo(0, y);
    ses.fasePintada = v.fase;
    if (enfocado) {
      const inp = app.vista.querySelector('#pistaTxt');
      if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
    }
  }

  function tocarCarta(v, i) {
    const c = v.cartas[i];
    if (!c || c.r || !puedeTocar(v)) return;
    app.sonido.desbloquear();
    vibrar(15);
    if (v.local) {
      if (ses.sel === i) { hacer({ a: 'revelar', i }); return; }
      ses.sel = i;
      pintar();
      return;
    }
    hacer({ a: 'marcar', i });
  }

  function mostrarClaveOtro(semilla) {
    const link = linkClave(semilla);
    const dlg = document.createElement('dialog');
    dlg.className = 'reglas-dialogo';
    dlg.innerHTML = `
      <div class="reglas-cabeza">
        <h2>🔑 Clave para los jefes</h2>
        <button type="button" class="btn-icono" data-cerrar aria-label="Cerrar">✕</button>
      </div>
      <div class="reglas-cuerpo pc-dialogo">
        <p>Los jefes de pistas abren la app en su celular, entran a <b>${NOMBRE} → 🔑 Ver la clave</b> y escriben este código:</p>
        <div class="codigo-grande">${esc(semilla)}</div>
        ${location.protocol === 'file:' ? '' : `<div class="qr">${qrSvg(link)}</div><p class="ayuda">…o escanean el QR.</p>`}
        <p class="nota">No necesita internet si la app ya está instalada. Cada tablero nuevo tiene otro código.</p>
      </div>
      <button type="button" class="btn btn-primario" data-cerrar>Listo 👍</button>`;
    dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-cerrar]')) dlg.close(); });
    dlg.addEventListener('close', () => dlg.remove());
    document.body.appendChild(dlg);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }

  function montar(raiz, v) {
    raiz.addEventListener('click', e => {
      if (e.target.closest('[data-reglas]')) { app.mostrarReglas(ID); return; }
      const num = e.target.closest('[data-n]');
      if (num) {
        ses.borrador.n = +num.dataset.n;
        raiz.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', x === num));
        return;
      }
      const carta = e.target.closest('.pc-carta');
      if (carta) { tocarCarta(v, +carta.dataset.i); return; }
      const b = e.target.closest('[data-acc]');
      if (!b || b.disabled) return;
      app.sonido.desbloquear();
      const acc = b.dataset.acc;
      if (acc === 'deseleccionar') { ses.sel = null; pintar(); return; }
      if (acc === 'otraPartida' && v.fase === 'juego' && !confirm('¿Empezar un tablero nuevo? Se pierde esta partida.')) return;
      if (acc === 'pasar' && !v.local && v.esHost && !(v.mi && v.mi.equipo === v.turno && !v.mi.jefe) && !confirm('¿Terminar el turno de ' + v.nombres[v.turno] + '?')) return;
      if (acc === 'volverSala' && v.fase === 'juego' && !confirm('¿Volver a la sala? Se pierde esta partida.')) return;
      const a = { a: acc };
      if (b.dataset.i !== undefined) a.i = +b.dataset.i;
      if (b.dataset.id !== undefined) a.id = b.dataset.id;
      if (b.dataset.l !== undefined) a.l = b.dataset.l;
      vibrar(20);
      hacer(a);
    });

    if (v.fase === 'sala' && v.esHost) {
      raiz.querySelectorAll('[data-cat]').forEach(ch => ch.addEventListener('click', () => {
        const ids = alternarCat(v.cats, ch.dataset.cat);
        if (ids) hacer({ a: 'cats', ids });
      }));
    }
    if (v.fase === 'sala' && v.esHost) {
      raiz.querySelectorAll('[data-coop]').forEach(ch => ch.addEventListener('click', () => {
        const on = ch.dataset.coop === '1';
        if (on !== v.coop) hacer({ a: 'coop', on });
      }));
      raiz.querySelectorAll('[data-turnos]').forEach(ch => ch.addEventListener('click', () => hacer({ a: 'turnos', n: +ch.dataset.turnos })));
    }
    const voz = raiz.querySelector('[data-voz]');
    if (voz) voz.addEventListener('change', () => hacer({ a: 'voz', on: voz.checked }));

    // Formulario de la pista
    const form = raiz.querySelector('#formPista');
    if (form) {
      const inp = form.querySelector('#pistaTxt');
      inp.addEventListener('input', () => { ses.borrador.txt = inp.value; });
      form.addEventListener('submit', e => {
        e.preventDefault();
        const palabra = inp.value.trim();
        const err = errorPista({ palabras: v.cartas.map(c => c.p), rev: v.cartas.map(c => c.r) }, palabra);
        if (err) { alert(err); inp.focus(); return; }
        app.sonido.desbloquear();
        const n = ses.borrador.n;
        ses.borrador = { txt: '', n: 1 };
        hacer({ a: 'pista', palabra, n });
      });
    }

    // Tablero compartido: mostrar la clave en esta pantalla (solo los jefes deben mirar)
    const ver = raiz.querySelector('#verClave');
    if (ver) ver.addEventListener('click', () => {
      const t = raiz.querySelector('#tablero');
      const on = !t.classList.contains('ver-clave');
      if (on && !confirm('¿Mostrar la clave en esta pantalla? Que la miren SOLO los jefes de pistas 🙈')) return;
      t.classList.toggle('ver-clave', on);
      ver.textContent = on ? '🙈 Ocultar clave' : '🔑 Mostrar clave (jefes)';
    });
    const claveOtro = raiz.querySelector('#claveOtro');
    if (claveOtro) claveOtro.addEventListener('click', () => mostrarClaveOtro(v.semilla));

    // Compartir / copiar link de la sala
    if (v.fase === 'sala' && v.esHost) {
      const link = linkSala(v.codigo);
      const compartir = raiz.querySelector('#compartir');
      if (compartir) {
        if (!navigator.share) compartir.remove();
        else compartir.addEventListener('click', () => {
          navigator.share({ title: NOMBRE, text: `¡Únete a mi sala de ${NOMBRE}! Código ${v.codigo}`, url: link }).catch(() => {});
        });
      }
      const copiar = raiz.querySelector('#copiar');
      if (copiar) copiar.addEventListener('click', () => {
        const listo = () => { copiar.textContent = '✅ Copiado'; setTimeout(() => { copiar.textContent = '📋 Copiar link'; }, 1500); };
        if (navigator.clipboard) navigator.clipboard.writeText(link).then(listo, () => prompt('Copia este link:', link));
        else prompt('Copia este link:', link);
      });
    }
  }

  // =====================================================================
  //  CLAVE PARA LOS JEFES (tablero compartido, sin internet)
  // =====================================================================
  function pantallaClave(codigo) {
    cerrarSesion();
    const semilla = normSemilla(codigo);
    if (semilla.length !== 4) {
      app.render(`
        <section class="card entrar-sala">
          <h2>🔑 Ver la clave</h2>
          <p class="ayuda">Solo para los <b>jefes de pistas</b>. Escribe el código que aparece en el tablero
            (⚙️ Más opciones → 📱 Ver la clave en otro celular).</p>
          <form id="f" class="form-sala">
            <input class="input codigo-input" id="cod" maxlength="4" autocomplete="off" autocapitalize="characters"
              placeholder="ABCD" value="${esc(semilla)}" aria-label="Código del tablero">
            <button class="btn btn-primario btn-grande">Ver clave ▶</button>
          </form>
        </section>`, raiz => {
        const inp = raiz.querySelector('#cod');
        inp.focus();
        raiz.querySelector('#f').addEventListener('submit', e => {
          e.preventDefault();
          const c = normSemilla(inp.value);
          if (c.length !== 4) { alert('El código tiene 4 letras.'); inp.focus(); return; }
          app.ir('#/juego/' + ID + '/clave/' + c);
        });
      });
      return;
    }
    const t = tablero(semilla);
    app.render(`
      <div class="pc">
        <div class="pc-rol" style="--c:${LADOS[t.empieza].color}">🔑 Clave del tablero <b>${semilla}</b> ·
          empieza ${LADOS[t.empieza].emoji} (tiene 9 palabras)<br>
          <small>🤝 En cooperativo ustedes son ${LADOS[t.empieza].emoji} y las ${LADOS[otro(t.empieza)].emoji} son trampas.</small><br>
          <small>${t.cats.map(id => catPorId(id).icono).join(' ')}</small></div>
        <div class="pc-tablero">${t.palabras.map((p, i) => `
          <div class="pc-carta quieto ${claseLargo(p)} k-${t.clave[i]}"><span class="pc-palabra">${esc(p)}</span></div>`).join('')}</div>
        <p class="ayuda">${LADOS.a.emoji} y ${LADOS.b.emoji} son los equipos, ⚪ neutras y ⬛ la bomba 💣.
          Esta pantalla no se actualiza sola: ve tachando en tu cabeza las que ya salieron.</p>
        <div class="fila-botones">
          <button type="button" class="btn btn-sec" data-ir="#/juego/${ID}/clave">✏️ Otro código</button>
          <button type="button" class="btn btn-sec" data-ir="#/juego/${ID}">↩️ Volver</button>
        </div>
      </div>`, () => mantenerPantalla());
  }

  // =====================================================================
  //  AJUSTES
  // =====================================================================
  function partidaLocalGuardada() {
    const s = Store.get('pista.local', null);
    if (!s || !Array.isArray(s.palabras) || s.palabras.length !== 25 || s.fase !== 'juego') return null;
    return s;
  }

  function pantallaConfig() {
    cerrarSesion();
    const cfg = cargarConfig();
    const pendiente = partidaLocalGuardada();
    let elegidos = Store.get('pista.equipos', []);
    const valido = id => !!app.equipo(id);
    if (!Array.isArray(elegidos) || elegidos.length !== 2 || !elegidos.every(valido) || elegidos[0] === elegidos[1]) {
      elegidos = [app.equipos[0].id, app.equipos[1].id];
    }
    const filaEquipo = k => `
      <div class="pc-elegir">
        <span>${LADOS[k ? 'b' : 'a'].emoji}</span>
        <div class="chips">${app.equipos.map(e => `
          <button type="button" class="chip ${elegidos[k] === e.id ? 'on' : ''}" data-k="${k}" data-eq="${e.id}"
            style="${elegidos[k] === e.id ? `background:${LADOS[k ? 'b' : 'a'].color};border-color:${LADOS[k ? 'b' : 'a'].color}` : ''}">${esc(e.nombre)}</button>`).join('')}</div>
      </div>`;

    app.render(`
      ${pendiente ? `
        <div class="aviso">
          <span>Hay un tablero a medias en este aparato (${pendiente.coop
            ? `🤝 ${esc(pendiente.nombres.a)}, cooperativo`
            : `${esc(pendiente.nombres.a)} vs ${esc(pendiente.nombres.b)}`}).</span>
          <button class="btn btn-primario btn-chico" id="continuar">Continuar ▶</button>
        </div>` : ''}

      <section class="card reglas">
        <h2>🕵️ ${NOMBRE}</h2>
        <p>Dos equipos, 25 palabras. Cada <b>jefe de pistas</b> sabe cuáles son de su equipo y da pistas de
        <b>una sola palabra + un número</b>. ¡Encuentren las suyas antes que el otro equipo y no toquen la <b>bomba 💣</b>!</p>
        <p>🤝 <b>Cooperativo</b> (desde 2 personas): todos juntos contra el tablero, con turnos limitados.</p>
        <button type="button" class="btn btn-sec btn-chico" data-reglas>📖 Reglas completas</button>
      </section>

      <h3 class="subtitulo">Modo</h3>
      <div class="chips">
        <button type="button" class="chip ${cfg.coop ? '' : 'on'}" data-coop="0">⚔️ Equipos <small>4+</small></button>
        <button type="button" class="chip ${cfg.coop ? 'on' : ''}" data-coop="1">🤝 Cooperativo <small>2+</small></button>
      </div>
      ${cfg.coop ? `<p class="ayuda">Un jefe de pistas y el resto adivina. Encuentren las 9 palabras de su color antes de que se acaben los turnos.</p>
        ${htmlTurnosCoop(cfg.turnos, true)}` : ''}

      <h3 class="subtitulo">Categorías <small id="cuenta"></small></h3>
      ${htmlChipsCats(cfg.cats)}

      <div class="opciones">
        <label class="switch"><input type="checkbox" id="voz" ${cfg.voz ? 'checked' : ''}><span></span>
          <span class="pc-switch-txt">🗣️ Pista en voz alta <small class="nota">(están todos juntos: el jefe la dice y no la escribe)</small></span></label>
        <label class="switch"><input type="checkbox" id="sonido" ${app.sonido.activo ? 'checked' : ''}><span></span> Sonido</label>
      </div>

      <button type="button" class="btn btn-primario btn-grande" id="online" style="--c:#2ee6d6">📡 Cada uno con su celular <small>(recomendado)</small></button>
      <p class="ayuda centrado">Crea una sala; ${cfg.coop ? 'el jefe ve' : 'los jefes ven'} la clave en su celular y el resto toca las palabras en el suyo.</p>

      <h3 class="subtitulo">🖥️ Tablero compartido</h3>
      <p class="ayuda">Una pantalla (tele, PC, tablet o celular) muestra el tablero a todos. ${cfg.coop ? 'El jefe ve' : 'Los jefes ven'} la clave en su
        celular con el código de la partida (sin internet) o mirando esta pantalla a escondidas.</p>
      ${filaEquipo(0)}
      ${cfg.coop ? '' : filaEquipo(1)}
      <button type="button" class="btn btn-sec btn-grande" id="local">🖥️ Jugar en esta pantalla</button>

      <button type="button" class="btn btn-sec" data-ir="#/juego/${ID}/clave">🔑 Ver la clave (soy jefe de pistas)</button>
    `, raiz => {
      const $ = s => raiz.querySelector(s);
      $('[data-reglas]').addEventListener('click', () => app.mostrarReglas(ID));
      raiz.querySelectorAll('[data-eq]').forEach(b => b.addEventListener('click', () => {
        const k = +b.dataset.k;
        const id = b.dataset.eq;
        if (elegidos[1 - k] === id) elegidos[1 - k] = elegidos[k]; // si eligen el mismo, se intercambian
        elegidos[k] = id;
        Store.set('pista.equipos', elegidos);
        pantallaConfig();
      }));
      $('#sonido').addEventListener('change', e => { app.sonido.activo = e.target.checked; });
      const guardar = () => Store.set('pista.config', cfg);
      const cuenta = () => { $('#cuenta').textContent = `· ${palabrasDe(mascaraDe(cfg.cats)).length} palabras`; };
      cuenta();
      raiz.querySelectorAll('[data-cat]').forEach(ch => ch.addEventListener('click', () => {
        const ids = alternarCat(cfg.cats, ch.dataset.cat);
        if (!ids) return;
        cfg.cats = ids;
        ch.classList.toggle('on', ids.includes(ch.dataset.cat));
        guardar(); cuenta();
      }));
      $('#voz').addEventListener('change', e => { cfg.voz = e.target.checked; guardar(); });
      raiz.querySelectorAll('[data-coop]').forEach(ch => ch.addEventListener('click', () => {
        cfg.coop = ch.dataset.coop === '1';
        guardar();
        pantallaConfig();
      }));
      raiz.querySelectorAll('[data-turnos]').forEach(ch => ch.addEventListener('click', () => {
        cfg.turnos = +ch.dataset.turnos;
        guardar();
        pantallaConfig();
      }));
      if (pendiente) $('#continuar').addEventListener('click', () => { app.sonido.desbloquear(); abrirLocal(pendiente); });
      $('#local').addEventListener('click', () => {
        if (PALABRAS.length < 25) { alert('Faltan palabras en js/datos/pista-palabras.js'); return; }
        if (pendiente && !confirm('Se perderá el tablero a medias. ¿Empezar uno nuevo?')) return;
        app.sonido.desbloquear();
        empezarLocal(app.equipo(elegidos[0]), cfg.coop ? null : app.equipo(elegidos[1]));
      });
      $('#online').addEventListener('click', () => {
        app.sonido.desbloquear();
        Store.quitar('pista.online'); // sala nueva (una recarga de la sala sí recupera la anterior)
        app.ir('#/juego/' + ID + '/sala');
      });
    });
  }

  const REGLAS = `
    <h3>🎯 Objetivo</h3>
    <p>Dos equipos, ${LADOS.a.emoji} y ${LADOS.b.emoji}. Hay 25 palabras en la mesa: <b>9</b> son del equipo que empieza,
    <b>8</b> del otro, <b>7</b> son neutras ⚪ y <b>1</b> es la <b>bomba 💣</b>. Gana el primer equipo que descubra todas sus palabras.</p>

    <h3>🕵️ Jefes de pistas</h3>
    <p>Cada equipo elige un <b>jefe de pistas</b>. Solo los jefes ven la <b>clave</b>: de qué color es cada palabra.</p>

    <h3>🔁 Cada turno</h3>
    <ol>
      <li>El jefe da <b>una pista</b>: <b>UNA palabra y un número</b>. Ej: <i>«Mar, 3»</i> = hay 3 palabras de nuestro color que tienen que ver con el mar.</li>
      <li>Su equipo conversa y toca las palabras de a una.
        <ul>
          <li>✅ Si es de su color, siguen adivinando (hasta <b>número + 1</b> intentos, para recuperar pistas anteriores).</li>
          <li>⚪ Neutra o del otro equipo: se acaba el turno (y si era del rival, ¡le regalaron una!).</li>
          <li>💣 La bomba: <b>pierden al instante</b>.</li>
        </ul></li>
      <li>Pueden plantarse cuando quieran después de adivinar al menos una.</li>
    </ol>

    <h3>🤝 Modo cooperativo (desde 2 personas)</h3>
    <p>Todos en un mismo equipo contra el tablero: uno es el <b>jefe de pistas</b> y el resto adivina. Su color es el que
    tiene <b>9 palabras</b>; las <b>8</b> del otro color son <b>trampas</b>.</p>
    <ul>
      <li>Tienen un número limitado de turnos (😌 10, 🙂 8 o 😈 6) para encontrar sus 9 palabras.</li>
      <li>⚪ Neutra: se acaba el turno. Trampa del otro color: se acaba el turno <b>y pierden uno extra</b>.</li>
      <li>💣 La bomba o quedarse sin turnos: pierden.</li>
    </ul>

    <h3>🗣️ Pista en voz alta</h3>
    <p>Si están todos en el mismo lugar, activen <b>«Pista en voz alta»</b>: el jefe dice la pista y nadie tiene que
    escribirla; su equipo puede empezar a tocar palabras al tiro. (Sin el número anotado, la app no corta el turno
    en «número + 1»: ese límite lo controlan ustedes.)</p>

    <h3>🗂️ Categorías</h3>
    <ul>
      ${CATS.map(c => `<li>${c.icono} <b>${esc(c.nombre)}</b> — ${c.palabras.length} palabras</li>`).join('')}
    </ul>
    <p class="nota">Las palabras del tablero salen de las categorías elegidas. El código de 4 letras del tablero
    ya incluye las categorías, así la clave en el celular del jefe siempre coincide.</p>

    <h3>🚫 Lo que el jefe NO puede hacer</h3>
    <ul>
      <li>Decir una palabra del tablero, ni una parte o derivado (si está «Gato», no vale «gatito»).</li>
      <li>Hacer gestos, caras o dar más información que la pista. ¡Cara de póker! 😐</li>
    </ul>
    <p class="nota">Pista con <b>0</b>: «ninguna nuestra tiene que ver con esto» (adivinanzas sin límite). Con <b>∞</b>: sin límite de intentos.</p>

    <h3>📱 Modos de juego</h3>
    <ul>
      <li><b>Cada uno con su celular (recomendado):</b> uno crea la sala y los demás entran desde <b>🔗 Unirse a una sala</b>.
        Cada uno elige equipo y quién será jefe. Los jefes ven la clave en su pantalla; los demás marcan las palabras
        (su equipo ve lo que marca cada uno) y las revelan.</li>
      <li><b>Tablero compartido:</b> una pantalla muestra el tablero. Los jefes ven la clave en su celular con el código
        de la partida (<b>🔑 Ver la clave</b>, funciona sin internet) o con «Mostrar clave» mientras los demás miran para otro lado.</li>
    </ul>
    <p class="nota">Por equipos: ideal de 4 a 10 personas (al menos 2 por equipo). Cooperativo: desde 2.</p>`;

  App.registrarJuego({
    id: ID,
    nombre: NOMBRE,
    icono: '🕵️',
    color: '#2ee6d6',
    descripcion: 'El jefe de pistas da una sola palabra y su equipo adivina cuáles son las suyas. ¡Cuidado con la bomba!',
    jugadores: '2 a 10 · equipos o coop',
    reglas: REGLAS,
    abrir(a) {
      app = a;
      const partes = location.hash.split('/');
      if (partes[3] === 'sala') { app.setTitulo(NOMBRE + ' · Sala'); return abrirAnfitrion(); }
      if (partes[3] === 'clave') { app.setTitulo(NOMBRE + ' · Clave'); return pantallaClave(partes[4] || ''); }
      pantallaConfig();
    }
  });

  // Para que "Unirse a una sala" entregue la conexión cuando la sala es de este juego
  App.salasJuegos = App.salasJuegos || {};
  App.salasJuegos[ID] = { tomar: tomarInvitado };
})();
