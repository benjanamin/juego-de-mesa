/*
 * "Echa la Talla": completa la frase de la carta negra con la carta más graciosa de tu mano.
 * Cada ronda un juez (rotativo) elige la mejor respuesta sin saber de quién es.
 *
 * Un solo MOTOR (funciones sobre el estado `s`) sirve para los dos modos:
 *   - Un solo celular: el estado vive en este aparato y se va pasando el celular.
 *   - Cada uno con su celular: el anfitrión guarda el estado y manda a cada uno su "vista".
 *     Los invitados entran por "Unirse a una sala" (tabu-online.js les entrega la conexión
 *     cuando ve que la sala es de este juego).
 *
 * Rutas:  #/juego/talla        → ajustes (y modo un celular)
 *         #/juego/talla/sala   → crear sala (anfitrión)
 */
(function () {
  'use strict';
  const { Store, esc, barajar, vibrar, mantenerPantalla } = App.util;
  const Red = App.red;
  const ID = 'talla';
  const NOMBRE = 'Echa la Talla';
  const VIGENCIA = 3 * 60 * 60 * 1000; // una sala guardada se puede recuperar por 3 horas
  const HUECO = /_{3,}/g;
  const MANO = 7;
  const BLANCA = '*';
  const MIN_JUGADORES = 3;
  const METAS = [5, 7, 10];
  const MEDALLAS = ['🥇', '🥈', '🥉'];

  // ---------- Datos ----------
  const lineas = t => String(t || '').split('\n').map(l => l.trim()).filter(Boolean);
  const CATS = (window.TALLA_CATEGORIAS || []).map(c => ({
    id: c.id, nombre: c.nombre, icono: c.icono, adulto: !!c.adulto,
    preguntas: lineas(c.preguntas), respuestas: lineas(c.respuestas)
  }));
  const catPorId = id => CATS.find(c => c.id === id);

  const CONFIG_DEF = {
    categorias: CATS.filter(c => !c.adulto).map(c => c.id),
    meta: 7,
    blancas: true      // ✍️ cartas en blanco para escribir lo que quieras
  };

  function cargarConfig() {
    const cfg = Object.assign({}, CONFIG_DEF, Store.get('talla.config', {}));
    cfg.categorias = (cfg.categorias || []).filter(id => catPorId(id));
    if (!METAS.includes(cfg.meta)) cfg.meta = CONFIG_DEF.meta;
    return cfg;
  }

  /** Texto de una carta a partir de su clave "categoria:p|r:indice". */
  function textoCarta(k) {
    if (k === BLANCA) return '';
    const [cid, tipo, i] = String(k).split(':');
    const c = catPorId(cid);
    const lista = c && (tipo === 'p' ? c.preguntas : c.respuestas);
    return (lista && lista[+i]) || null;
  }
  const espacios = texto => Math.min(2, Math.max(1, (texto.match(HUECO) || []).length));

  let app = null;

  // =====================================================================
  //  MOTOR
  // =====================================================================
  function estadoNuevo(cfg) {
    return {
      cfg, jugadores: [], fase: 'sala', ronda: 0, juez: null, pregunta: null,
      jugadas: {},        // id jugador → { textos: [...], claves: [...] }
      orden: [],          // ids de quienes jugaron, en orden al azar (así el juez no sabe de quién es cada una)
      marcada: null, ganador: null,
      mazoP: [], mazoR: [],
      evento: { n: 0, tipo: null },
      registrada: false
    };
  }
  const jugadorNuevo = (id, nombre) => ({ id, nombre, conectado: true, puntos: 0, mano: [], cambio: false });

  const jugador = (s, id) => s.jugadores.find(j => j.id === id);
  const activos = s => s.jugadores.filter(j => j.conectado);
  const pendientes = s => activos(s).filter(j => j.id !== s.juez && !s.jugadas[j.id]);
  const hayGanadorFinal = s => s.jugadores.some(j => j.puntos >= s.cfg.meta);
  function evento(s, tipo) { s.evento = { n: s.evento.n + 1, tipo }; }

  function mazoRespuestas(s) {
    const enMano = new Set();
    s.jugadores.forEach(j => j.mano.forEach(k => enMano.add(k)));
    const todas = [];
    s.cfg.categorias.forEach(cid => {
      const c = catPorId(cid);
      if (c) c.respuestas.forEach((_, i) => { const k = cid + ':r:' + i; if (!enMano.has(k)) todas.push(k); });
    });
    if (s.cfg.blancas) {
      const n = Math.max(3, Math.round(todas.length / 15));
      for (let i = 0; i < n; i++) todas.push(BLANCA);
    }
    return barajar(todas);
  }

  function robarRespuesta(s) {
    if (!s.mazoR.length) s.mazoR = mazoRespuestas(s);
    return s.mazoR.pop() || BLANCA;
  }

  /** Mazo de preguntas: evita repetir las que ya salieron en partidas anteriores. */
  function mazoPreguntas(cfg) {
    const vistas = new Set(Store.get('talla.vistas', []));
    const todas = [];
    cfg.categorias.forEach(cid => {
      const c = catPorId(cid);
      if (c) c.preguntas.forEach((_, i) => todas.push(cid + ':p:' + i));
    });
    let frescas = todas.filter(k => !vistas.has(k));
    if (frescas.length < 10) {
      const set = new Set(todas);
      Store.set('talla.vistas', [...vistas].filter(k => !set.has(k)));
      frescas = todas;
    }
    return barajar(frescas);
  }

  function robarPregunta(s) {
    for (let intento = 0; intento < 5; intento++) {
      if (!s.mazoP.length) s.mazoP = mazoPreguntas(s.cfg);
      const k = s.mazoP.pop();
      if (!k) break;
      const vistas = Store.get('talla.vistas', []);
      vistas.push(k);
      Store.set('talla.vistas', vistas.slice(-3000));
      const texto = textoCarta(k);
      if (texto) return { texto, n: espacios(texto) };
    }
    return { texto: 'Lo mejor de este juego es ____.', n: 1 };
  }

  function repartir(s, j) {
    j.mano = j.mano.filter(k => k === BLANCA || textoCarta(k)); // por si cambió el banco de cartas
    while (j.mano.length < MANO) j.mano.push(robarRespuesta(s));
  }

  function siguienteJuez(s) {
    const lista = s.jugadores;
    if (!lista.length) return null;
    const actual = lista.findIndex(j => j.id === s.juez);
    const desde = actual >= 0 ? actual : Math.floor(Math.random() * lista.length) - 1;
    for (let k = 1; k <= lista.length; k++) {
      const j = lista[(desde + k + lista.length) % lista.length];
      if (j.conectado) return j.id;
    }
    return lista[0].id;
  }

  function empezarRonda(s) {
    s.ronda++;
    s.juez = siguienteJuez(s);
    s.pregunta = robarPregunta(s);
    s.jugadas = {}; s.orden = []; s.marcada = null; s.ganador = null;
    s.fase = 'elegir';
    s.jugadores.forEach(j => repartir(s, j));
    evento(s, 'ronda');
  }

  function nuevaPartida(s) {
    s.jugadores.forEach(j => { j.puntos = 0; j.mano = []; j.cambio = false; });
    s.mazoR = []; s.mazoP = [];
    s.ronda = 0; s.juez = null; s.registrada = false;
    empezarRonda(s);
  }

  function aJuzgar(s) {
    s.orden = barajar(Object.keys(s.jugadas));
    s.marcada = null;
    s.fase = 'juzgar';
    evento(s, 'juzgar');
  }

  /** Si ya respondieron todos los que están conectados, pasa a que el juez elija. */
  function revisar(s) {
    if (s.fase === 'elegir' && Object.keys(s.jugadas).length && !pendientes(s).length) aJuzgar(s);
  }

  function devolverJugadas(s) {
    Object.keys(s.jugadas).forEach(id => {
      const j = jugador(s, id);
      if (j) j.mano.push(...s.jugadas[id].claves);
    });
    s.jugadas = {};
  }

  /** Aplica una acción. ctx: { host, local }. Devuelve true si cambió algo. */
  function accion(s, jid, a, ctx) {
    const j = jugador(s, jid);
    const juez = jugador(s, s.juez);
    const puedeJuzgar = ctx.local || jid === s.juez || (ctx.host && !(juez && juez.conectado));
    const indice = i => (Number.isInteger(+i) && +i >= 0 && +i < s.orden.length ? +i : null);

    switch (a.a) {
      case 'jugar': {
        if (s.fase !== 'elegir' || !j || jid === s.juez || s.jugadas[jid]) return false;
        const idx = (Array.isArray(a.cartas) ? a.cartas : []).map(Number);
        const n = s.pregunta.n;
        if (idx.length !== n || new Set(idx).size !== n || idx.some(i => !(Number.isInteger(i) && i >= 0 && i < j.mano.length))) return false;
        const textos = [];
        for (const i of idx) {
          const k = j.mano[i];
          const t = k === BLANCA ? String((a.textos || {})[i] || '').replace(/\s+/g, ' ').trim().slice(0, 90) : textoCarta(k);
          if (!t) return false;
          textos.push(t);
        }
        const claves = idx.map(i => j.mano[i]);
        j.mano = j.mano.filter((_, i) => !idx.includes(i));
        s.jugadas[jid] = { textos, claves };
        evento(s, 'jugo');
        revisar(s);
        return true;
      }
      case 'retirar':
        if (s.fase !== 'elegir' || !j || !s.jugadas[jid]) return false;
        j.mano.push(...s.jugadas[jid].claves);
        delete s.jugadas[jid];
        return true;
      case 'cambiarMano':
        if (s.fase !== 'elegir' || !j || j.cambio || s.jugadas[jid]) return false;
        j.cambio = true;
        j.mano = [];
        repartir(s, j);
        return true;
      case 'marcar': {
        if (s.fase !== 'juzgar' || !puedeJuzgar) return false;
        s.marcada = indice(a.i);
        return true;
      }
      case 'elegir': {
        const i = indice(a.i);
        if (s.fase !== 'juzgar' || !puedeJuzgar || i === null) return false;
        s.ganador = s.orden[i];
        s.marcada = i;
        const g = jugador(s, s.ganador);
        if (g) g.puntos++;
        s.fase = 'resultado';
        evento(s, 'gana');
        return true;
      }
      case 'siguiente':
        if (s.fase !== 'resultado' || !(ctx.local || ctx.host || jid === s.juez)) return false;
        if (hayGanadorFinal(s)) { s.fase = 'final'; evento(s, 'final'); }
        else empezarRonda(s);
        return true;
      case 'forzar':
        if (!ctx.host || s.fase !== 'elegir' || !Object.keys(s.jugadas).length) return false;
        aJuzgar(s);
        return true;
      case 'saltar':
        if (!ctx.host || !['elegir', 'juzgar'].includes(s.fase)) return false;
        devolverJugadas(s);
        empezarRonda(s);
        return true;
    }
    return false;
  }

  /** Lo que ve un jugador (cada uno recibe solo su mano). */
  function vista(s, jid, ctx) {
    const yo = jugador(s, jid);
    const juez = jugador(s, s.juez);
    const nombre = id => (jugador(s, id) || {}).nombre || '¿?';
    const ver = s.fase === 'juzgar' || s.fase === 'resultado';
    return {
      juego: ID, yo: jid || null, esHost: !!ctx.host, local: !!ctx.local,
      codigo: s.codigo || '', anfitrion: s.anfitrionId ? nombre(s.anfitrionId) : '',
      cfg: {
        meta: s.cfg.meta, blancas: s.cfg.blancas,
        cats: s.cfg.categorias.map(catPorId).filter(Boolean).map(c => c.icono + ' ' + c.nombre)
      },
      fase: s.fase, ronda: s.ronda,
      juez: s.juez, juezNombre: juez ? juez.nombre : '', juezConectado: !!(juez && juez.conectado),
      pregunta: s.pregunta ? { texto: s.pregunta.texto, n: s.pregunta.n } : null,
      jugadores: s.jugadores.map((j, i) => ({
        id: j.id, nombre: j.nombre, puntos: j.puntos, conectado: j.conectado,
        jugo: !!s.jugadas[j.id], color: App.COLORES[i % App.COLORES.length]
      })),
      mano: yo ? yo.mano.map(k => (k === BLANCA ? { blanca: true, texto: '' } : { texto: textoCarta(k) || '' })) : [],
      cambio: !!(yo && yo.cambio),
      miJugada: s.jugadas[jid] ? s.jugadas[jid].textos : null,
      nJugadas: Object.keys(s.jugadas).length,
      pendientes: pendientes(s).map(j => ({ id: j.id, nombre: j.nombre })),
      respuestas: ver ? s.orden.map(id => ({
        textos: s.jugadas[id].textos,
        quien: s.fase === 'resultado' ? nombre(id) : null,
        mia: id === jid
      })) : null,
      marcada: s.marcada,
      ganador: s.ganador ? { id: s.ganador, nombre: nombre(s.ganador) } : null,
      finPartida: hayGanadorFinal(s),
      evento: s.evento
    };
  }

  function nombreLibre(s, nombre, idPropio) {
    const usados = s.jugadores.filter(j => j.id !== idPropio).map(j => j.nombre.toLowerCase());
    const base = nombre || 'Jugador';
    let n = base, k = 2;
    while (usados.includes(n.toLowerCase())) n = `${base} ${k++}`;
    return n;
  }

  /** Suma la partida al historial del marcador general (una sola vez). */
  function registrar(s) {
    if (s.registrada || s.fase !== 'final') return;
    s.registrada = true;
    const res = s.jugadores.map((j, i) => ({
      id: 'talla:' + j.id, nombre: j.nombre, color: App.COLORES[i % App.COLORES.length], puntos: j.puntos
    }));
    const max = Math.max(...res.map(r => r.puntos));
    app.registrarPartida(ID, NOMBRE, res, res.filter(r => r.puntos === max).map(r => r.id));
  }

  // =====================================================================
  //  SESIÓN (local, anfitrión o invitado)
  // =====================================================================
  let ses = null;
  /*
   * ses = {
   *   rol: 'local' | 'anfitrion' | 'invitado', local, yo, codigo, s (estado, local y anfitrión),
   *   v (última vista, en red), conectado, motivo, red, liberar,
   *   mirando (local: de quién se muestran las cartas), sel, blancas (selección en curso)
   * }
   */

  function cerrarSesion() {
    if (!ses) return;
    if (ses.red) ses.red.cerrar();
    if (ses.liberar) ses.liberar();
    if (app) app.setModoJuego(false);
    ses = null;
  }

  function iniciarSesion(datos) {
    ses = Object.assign({
      local: false, v: null, conectado: true, motivo: null, mirando: null,
      sel: [], blancas: {}, selFirma: null, firma: null, ultimoEvento: null, fasePintada: null
    }, datos);
    ses.liberar = mantenerPantalla();
    const rol = ses.rol;
    app.alSalir(() => {
      if (rol === 'anfitrion') Store.quitar('talla.online');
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

  // ---------- Un solo celular ----------
  function hacerLocal(a) {
    const s = ses.s;
    const jid = ses.mirando || s.juez;
    if (a.a === 'otraPartida') nuevaPartida(s);
    else accion(s, jid, a, { host: true, local: true });
    if (a.a === 'jugar') ses.mirando = null;
    registrar(s);
    Store.set('talla.local', s);
    pintar();
  }

  function vistaLocal() {
    const s = ses.s;
    if (ses.mirando && (s.fase !== 'elegir' || !pendientes(s).some(j => j.id === ses.mirando))) ses.mirando = null;
    const jid = s.fase === 'elegir' ? ses.mirando : null;
    return vista(s, jid, { host: true, local: true });
  }

  function empezarLocal(nombres, cfg) {
    cerrarSesion();
    const s = estadoNuevo(cfg);
    nombres.forEach((n, i) => s.jugadores.push(jugadorNuevo('l' + i, nombreLibre(s, n))));
    nuevaPartida(s);
    Store.set('talla.local', s);
    abrirLocal(s);
  }

  function abrirLocal(s) {
    iniciarSesion({ rol: 'local', local: true, s });
    pintar();
  }

  // ---------- Anfitrión ----------
  function abrirAnfitrion() {
    cerrarSesion();
    const g = Store.get('talla.online', null);
    if (g && g.s && Date.now() - g.guardado < VIGENCIA) return crearSala(g.s);

    pedirNombre(nombre => {
      const yo = Red.miId();
      const s = estadoNuevo(cargarConfig());
      s.codigo = Red.codigoNuevo();
      s.anfitrionId = yo;
      s.jugadores.push(jugadorNuevo(yo, nombre));
      crearSala(s);
    });
  }

  function cambiarId(s, viejo, nuevo) {
    const j = jugador(s, viejo);
    if (j) j.id = nuevo;
    if (s.juez === viejo) s.juez = nuevo;
    if (s.ganador === viejo) s.ganador = nuevo;
    if (s.jugadas[viejo]) { s.jugadas[nuevo] = s.jugadas[viejo]; delete s.jugadas[viejo]; }
    s.orden = s.orden.map(id => (id === viejo ? nuevo : id));
  }

  function crearSala(s) {
    const yo = Red.miId();
    // Si el anfitrión volvió desde otra pestaña, se le asigna su nuevo id
    if (s.anfitrionId !== yo) { cambiarId(s, s.anfitrionId, yo); s.anfitrionId = yo; }
    // Al recuperar: todos figuran desconectados hasta que vuelvan
    s.jugadores.forEach(j => { j.conectado = j.id === yo; });

    iniciarSesion({ rol: 'anfitrion', yo, codigo: s.codigo, s, conectado: false, motivo: 'abriendo' });
    ses.red = Red.anfitrion(s.codigo, {
      alListo() { if (!ses) return; ses.conectado = true; ses.motivo = null; difundir(); },
      alError(tipo) { if (!ses) return; ses.motivo = tipo; if (tipo !== 'ocupado') ses.conectado = false; pintar(); },
      alEntrar(id, nombre) { if (ses) jugadorEntra(id, nombre); },
      alSalir(id) { if (ses) jugadorSale(id); },
      alMensaje(id, msg) { if (ses && msg.t === 'acc') accionHost(id, msg); }
    });
    difundir();
  }

  function jugadorEntra(id, nombre) {
    const s = ses.s;
    let j = jugador(s, id);
    if (j) {
      j.conectado = true;
      if (nombre && nombre !== j.nombre) j.nombre = nombreLibre(s, nombre, id);
    } else {
      j = jugadorNuevo(id, nombreLibre(s, nombre, id));
      s.jugadores.push(j);
      if (s.fase !== 'sala' && s.fase !== 'final') repartir(s, j);
    }
    difundir();
  }

  function jugadorSale(id) {
    const j = jugador(ses.s, id);
    if (!j) return;
    j.conectado = false;
    revisar(ses.s);
    difundir();
  }

  function accionHost(jid, a) {
    const s = ses.s;
    const host = jid === s.anfitrionId;
    let ok = false;
    if (a.a === 'empezar') {
      if (host && s.fase === 'sala' && activos(s).length >= MIN_JUGADORES) {
        s.cfg = cargarConfig();
        nuevaPartida(s);
        ok = true;
      }
    } else if (a.a === 'otraPartida') {
      if (host && s.fase === 'final') { s.fase = 'sala'; s.jugadores.forEach(j => { j.puntos = 0; }); ok = true; }
    } else if (a.a === 'quitar') {
      const j = jugador(s, a.id);
      if (host && j && !j.conectado && j.id !== s.anfitrionId) {
        s.jugadores = s.jugadores.filter(x => x !== j);
        revisar(s);
        ok = true;
      }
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
    Store.set('talla.online', { s, guardado: ahora });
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
      pintar();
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
  //  PANTALLAS (las mismas para todos los modos)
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

  /** Pone la primera letra en mayúscula (saltando comillas, ¿, ¡...). */
  const capital = t => String(t).replace(/^([^\p{L}\p{N}]*)(\p{L})/u, (m, a, b) => a + b.toUpperCase());

  /** La frase de la carta negra con los espacios rellenos (o vacíos). */
  function htmlFrase(texto, rellenos) {
    const r = rellenos || [];
    const partes = texto.split(HUECO);
    if (partes.length === 1) {
      if (!r.length) return esc(texto) + ' <span class="hueco"></span>';
      const t = capital(r[0]);
      return `${esc(texto)} <span class="relleno">${esc(t)}${/[.!?…"]$/.test(t) ? '' : '.'}</span>`;
    }
    return partes.map((p, i) => {
      let out = esc(p);
      if (i < partes.length - 1) {
        const t = r[i];
        const inicio = /(^|[.!?¡¿"“])\s*$/.test(p);
        out += t ? `<span class="relleno">${esc(inicio ? capital(t) : t)}</span>` : '<span class="hueco"></span>';
      }
      return out;
    }).join('');
  }

  const htmlPregunta = (v, rellenos, extra) => `
    <div class="talla-pregunta ${extra || ''}">
      <div class="talla-frase">${htmlFrase(v.pregunta.texto, rellenos)}</div>
      ${v.pregunta.n === 2 ? '<span class="talla-pide">Elige 2</span>' : ''}
    </div>`;

  const colorDe = (v, id) => (v.jugadores.find(j => j.id === id) || {}).color || 'var(--borde)';

  function htmlMarcador(v) {
    return `<div class="mini-marcador">${v.jugadores.map(j => `
      <div class="mm-item ${j.id === v.juez && v.fase !== 'sala' ? 'actual' : ''} ${j.conectado ? '' : 'desconectado'}" style="--c:${j.color}">
        <span>${j.id === v.juez ? '👑 ' : ''}${esc(j.nombre)}${!v.local && j.id === v.yo ? ' <small>(tú)</small>' : ''}${
          v.fase === 'elegir' && j.id !== v.juez && j.conectado ? (j.jugo ? ' ✅' : ' ⏳') : ''}${j.conectado ? '' : ' 📴'}</span>
        <b>${j.puntos}</b>
      </div>`).join('')}</div>`;
  }

  const htmlRonda = v => `<div class="ronda-tag">Ronda ${v.ronda} · gana quien llegue a ${v.cfg.meta}</div>`;

  /** Zona que se actualiza sola (sin redibujar la mano) cuando otros responden. */
  function htmlEstado(v) {
    const total = v.nJugadas + v.pendientes.length;
    return `${htmlMarcador(v)}
      <p class="talla-progreso">📨 <b>${v.nJugadas}</b> de ${total} respuestas${
        v.pendientes.length ? ` · faltan: ${esc(v.pendientes.map(p => p.nombre).join(', '))}` : ''}</p>
      ${v.esHost && v.nJugadas > 0 && v.pendientes.length
        ? '<button type="button" class="btn btn-sec btn-chico centrar" data-acc="forzar">⏩ Seguir sin los que faltan</button>' : ''}`;
  }

  function htmlOpcionesHost(v) {
    if (!v.esHost) return '';
    return `<details class="talla-host">
      <summary>⚙️ Opciones ${v.local ? '' : 'del anfitrión'}</summary>
      <button type="button" class="btn btn-sec btn-chico" data-acc="saltar">⏭️ Saltar esta ronda (nueva pregunta y juez)</button>
    </details>`;
  }

  // ----- Fase: sala de espera (solo en red) -----
  function linkSala(codigo) { return location.origin + location.pathname + '#/unirse/' + codigo; }

  function qrSvg(texto) {
    if (typeof window.qrcode !== 'function') return '';
    try {
      const q = window.qrcode(0, 'M');
      q.addData(texto);
      q.make();
      return q.createSvgTag({ cellSize: 5, margin: 2, scalable: true, alt: 'Código QR para entrar a la sala' });
    } catch (e) { return ''; }
  }

  function htmlGente(v) {
    return `<div class="personas">${v.jugadores.map(j => `
      <span class="persona ${j.conectado ? '' : 'desconectado'} ${j.id === v.yo ? 'yo' : ''}" style="--c:${j.color}">
        <span class="persona-nombre">${esc(j.nombre)}</span>
        ${!j.conectado ? '<span class="persona-estado" title="Desconectado">📴</span>' : ''}
        ${v.esHost && !j.conectado ? `<button type="button" class="persona-x" data-acc="quitar" data-id="${j.id}" aria-label="Quitar">×</button>` : ''}
      </span>`).join('')}</div>`;
  }

  function htmlSala(v) {
    const conectados = v.jugadores.filter(j => j.conectado).length;
    const resumen = `<p class="ayuda">⚙️ ${esc(v.cfg.cats.join(' · '))}<br>
      Gana quien llegue a <b>${v.cfg.meta}</b> puntos${v.cfg.blancas ? ' · con cartas en blanco ✍️' : ''}
      ${v.esHost ? '<span class="nota">(se cambia en los ajustes del juego)</span>' : ''}</p>`;

    if (!v.esHost) {
      return `
        <section class="card sala-codigo">
          <small>Estás en la sala de ${NOMBRE}</small>
          <div class="codigo-grande">${esc(v.codigo)}</div>
          <p class="ayuda">Anfitrión: <b>${esc(v.anfitrion)}</b></p>
        </section>
        <h3 class="subtitulo">Jugadores <small>· ${conectados}</small></h3>
        ${htmlGente(v)}
        ${resumen}
        <p class="ayuda centrado">⏳ Esperando a que el anfitrión empiece la partida…</p>
        <button type="button" class="btn btn-sec btn-chico centrar" data-reglas>📖 Reglas</button>`;
    }

    const link = linkSala(v.codigo);
    return `
      <section class="card sala-codigo">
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
      </section>
      <h3 class="subtitulo">Jugadores <small>· ${conectados} conectados</small></h3>
      ${htmlGente(v)}
      ${resumen}
      <button type="button" class="btn btn-primario btn-grande" data-acc="empezar" ${conectados < MIN_JUGADORES ? 'disabled' : ''}>
        ¡Empezar partida! ▶</button>
      ${conectados < MIN_JUGADORES ? `<p class="ayuda centrado">Se necesitan al menos ${MIN_JUGADORES} jugadores conectados.</p>` : ''}`;
  }

  // ----- Fase: elegir cartas -----
  function rellenosSel(v) {
    return ses.sel.map(i => (v.mano[i].blanca ? (ses.blancas[i] || '').trim() || '…' : v.mano[i].texto));
  }
  const selCompleta = v => ses.sel.length === v.pregunta.n && ses.sel.every(i => !v.mano[i].blanca || (ses.blancas[i] || '').trim());

  function htmlElegir(v) {
    if (v.local && !v.yo) return htmlPuerta(v);
    const estado = `<div data-zona="estado">${htmlEstado(v)}</div>`;

    if (v.yo === v.juez) {
      return `${htmlRonda(v)}
        ${htmlPregunta(v)}
        <div class="talla-rol">👑 <b>Eres el juez esta ronda.</b> Lee la carta en voz alta y espera las respuestas.
          Después vas a elegir la más graciosa (sin saber de quién es).</div>
        ${estado}
        ${htmlOpcionesHost(v)}`;
    }

    if (v.miJugada) {
      return `${htmlRonda(v)}
        ${htmlPregunta(v, v.miJugada)}
        <div class="talla-rol">✅ <b>¡Listo!</b> Esperando a los demás… 👑 Juez: <b>${esc(v.juezNombre)}</b></div>
        <button type="button" class="btn btn-sec btn-chico centrar" data-acc="retirar">↩️ Cambiar mi respuesta</button>
        ${estado}
        ${htmlOpcionesHost(v)}`;
    }

    const n = v.pregunta.n;
    const cartas = v.mano.map((c, i) => {
      const pos = ses.sel.indexOf(i);
      const contenido = c.blanca
        ? (pos >= 0
          ? `<textarea class="talla-escribir" data-blanca="${i}" maxlength="90" rows="3" placeholder="Escribe tu respuesta…">${esc(ses.blancas[i] || '')}</textarea>`
          : '<span class="talla-blanca-txt">✍️ Carta en blanco<small>escribe lo que quieras</small></span>')
        : esc(c.texto);
      return `<div class="talla-carta ${c.blanca ? 'blanca' : ''} ${pos >= 0 ? 'sel' : ''}" data-carta="${i}" role="button" tabindex="0">
        ${pos >= 0 && n > 1 ? `<span class="talla-orden">${pos + 1}</span>` : ''}${contenido}</div>`;
    }).join('');

    return `
      ${v.local ? `<div class="talla-quien"><span>🃏 Cartas de <b>${esc((v.jugadores.find(j => j.id === v.yo) || {}).nombre || '')}</b></span>
        <button type="button" class="btn btn-sec btn-chico" data-acc="esconder">🙈 Esconder</button></div>` : htmlRonda(v)}
      ${htmlPregunta(v, rellenosSel(v), 'previa')}
      <p class="ayuda centrado">${n > 1 ? 'Elige <b>2 cartas</b> en orden: la 1 va en el primer espacio.' : 'Toca la carta que quieres jugar.'}
        👑 Juez: <b>${esc(v.juezNombre)}</b></p>
      <div class="talla-mano">${cartas}</div>
      <button type="button" class="btn btn-primario btn-grande" data-acc="enviar" ${selCompleta(v) ? '' : 'disabled'}>Jugar ${n > 1 ? 'mis cartas' : 'esta carta'} ▶</button>
      ${v.cambio ? '' : '<button type="button" class="btn btn-sec btn-chico centrar" data-acc="cambiarMano">🔄 Cambiar todas mis cartas (1 vez por partida)</button>'}
      ${v.local ? '' : estado}
      ${v.local ? '' : htmlOpcionesHost(v)}`;
  }

  /** Un solo celular: pantalla para pasar el celular a quien le toca elegir. */
  function htmlPuerta(v) {
    const sig = v.pendientes[0];
    const otros = v.pendientes.slice(1);
    return `${htmlRonda(v)}
      ${htmlPregunta(v)}
      <p class="ayuda centrado">👑 Juez: <b>${esc(v.juezNombre)}</b> — lee la carta en voz alta.</p>
      ${sig ? `
        <div class="turno-de" style="--c:${colorDe(v, sig.id)}">
          <small>Pásale el celular a</small>
          <strong>${esc(sig.nombre)}</strong>
        </div>
        <button type="button" class="btn btn-primario btn-gigante" data-acc="ver" data-id="${sig.id}" style="--c:${colorDe(v, sig.id)}">👀 Ver mis cartas</button>
        ${otros.length ? `<p class="ayuda centrado">¿Le toca a otra persona? ${otros.map(p =>
          `<button type="button" class="link" data-acc="ver" data-id="${p.id}">${esc(p.nombre)}</button>`).join(' · ')}</p>` : ''}` : ''}
      <div data-zona="estado">${htmlEstado(v)}</div>
      ${htmlOpcionesHost(v)}`;
  }

  // ----- Fase: el juez elige -----
  function htmlJuzgar(v) {
    const puedo = v.local || v.yo === v.juez || (v.esHost && !v.juezConectado);
    const lista = v.respuestas.map((r, i) => `
      <${puedo ? 'button type="button"' : 'div'} class="talla-resp ${v.marcada === i ? 'marcada' : ''}" ${puedo ? `data-acc="marcar" data-i="${i}"` : ''}>
        <span>${htmlFrase(v.pregunta.texto, r.textos)}</span>${r.mia ? '<small class="talla-mia">tu respuesta</small>' : ''}
      </${puedo ? 'button' : 'div'}>`).join('');
    const aviso = v.local
      ? `👑 <b>${esc(v.juezNombre)}</b>: lee cada respuesta en voz alta (con dramatismo) y elige la mejor.`
      : v.yo === v.juez
        ? '👑 <b>Te toca elegir.</b> Lee cada respuesta en voz alta y toca tu favorita.'
        : puedo
          ? `📴 ${esc(v.juezNombre)} (juez) se desconectó: como anfitrión puedes elegir tú.`
          : `👑 <b>${esc(v.juezNombre)}</b> está eligiendo la mejor…`;
    return `${htmlRonda(v)}
      ${htmlPregunta(v)}
      <div class="talla-rol">${aviso}</div>
      <div class="talla-respuestas">${lista}</div>
      ${puedo ? `<button type="button" class="btn btn-primario btn-grande" data-acc="elegir" data-i="${v.marcada}" ${v.marcada === null ? 'disabled' : ''}>
        🏆 Elegir esta</button>` : ''}
      ${htmlMarcador(v)}
      ${htmlOpcionesHost(v)}`;
  }

  // ----- Fase: resultado de la ronda -----
  function htmlResultado(v) {
    const g = v.ganador;
    const gana = v.respuestas[v.marcada] || { textos: [] };
    const otras = v.respuestas.filter((_, i) => i !== v.marcada);
    const puedeSeguir = v.local || v.esHost || v.yo === v.juez;
    const yoGane = !v.local && g && g.id === v.yo;
    return `${htmlRonda(v)}
      <div class="turno-de" style="--c:${colorDe(v, g && g.id)}">
        <small>${yoGane ? '¡Ganaste la ronda!' : 'Gana la ronda'}</small>
        <strong>🏆 ${esc(g ? g.nombre : '')}</strong>
      </div>
      ${htmlPregunta(v, gana.textos, 'ganadora')}
      ${otras.length ? `<h3 class="subtitulo">Las otras respuestas</h3>
        <div class="talla-respuestas">${otras.map(r => `
          <div class="talla-resp"><span>${htmlFrase(v.pregunta.texto, r.textos)}</span><small class="talla-autor">— ${esc(r.quien || '')}</small></div>`).join('')}
        </div>` : ''}
      ${htmlMarcador(v)}
      ${v.finPartida ? `<div class="aviso aviso-centro">🏁 ¡${esc(v.jugadores.slice().sort((a, b) => b.puntos - a.puntos)[0].nombre)} llegó a ${v.cfg.meta} puntos!</div>` : ''}
      ${puedeSeguir
        ? `<button type="button" class="btn btn-primario btn-grande" data-acc="siguiente">${v.finPartida ? '🏁 Ver resultado final' : 'Siguiente ronda ▶'}</button>`
        : '<p class="ayuda centrado">⏳ El juez o el anfitrión pasan a la siguiente ronda…</p>'}`;
  }

  // ----- Fase: final -----
  function htmlFinal(v) {
    const rk = v.jugadores.slice().sort((a, b) => b.puntos - a.puntos);
    const max = rk.length ? rk[0].puntos : 0;
    const gan = rk.filter(j => j.puntos === max);
    return `<div class="final">
      <div class="final-emoji">${gan.length === 1 ? '🏆' : '🤝'}</div>
      <h2>${gan.length === 1 ? '¡Ganó ' + esc(gan[0].nombre) + '!' : '¡Empate!'}</h2>
      <p class="ayuda">${gan.length === 1 ? 'La talla más fina de la mesa.' : 'Nadie se pudo despegar.'}</p>
      <ol class="ranking">${rk.map((j, i) => `
        <li style="--c:${j.color}">
          <span class="rk-pos">${MEDALLAS[i] || (i + 1) + '°'}</span>
          <span class="rk-nombre">${esc(j.nombre)}</span>
          <b class="rk-pts">${j.puntos}</b>
        </li>`).join('')}</ol>
      ${v.esHost ? '<button type="button" class="btn btn-primario btn-grande" data-acc="otraPartida">🔁 Jugar otra</button>'
        : '<p class="ayuda centrado">El anfitrión puede empezar otra partida.</p>'}
      <button type="button" class="btn btn-sec" data-ir="#/">🏠 Menú</button>
    </div>`;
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
    if (e.tipo === 'ronda') { app.sonido.pase(); if (!v.local) vibrar(v.yo === v.juez ? [60, 40, 60] : 40); }
    if (e.tipo === 'juzgar') { app.sonido.ok(); if (!v.local && v.yo === v.juez) vibrar([80, 50, 80]); }
    if (e.tipo === 'gana') {
      if (!v.local && v.ganador && v.ganador.id === v.yo) { app.sonido.victoria(); vibrar([100, 60, 100]); }
      else app.sonido.ok();
    }
    if (e.tipo === 'final') app.sonido.victoria();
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

    // La selección de cartas se reinicia si cambia la ronda, la mano o quién está mirando
    const selFirma = [v.ronda, v.yo, v.fase, JSON.stringify(v.mano)].join('|');
    if (selFirma !== ses.selFirma) { ses.selFirma = selFirma; ses.sel = []; ses.blancas = {}; }

    // Mientras se eligen cartas, si solo cambió el avance de los demás se actualiza esa zona
    // (así no se pierde lo que alguien está escribiendo en una carta en blanco)
    const firma = JSON.stringify(Object.assign({}, v, { jugadores: null, pendientes: null, nJugadas: null, evento: null }))
      + '|' + ses.conectado + '|' + ses.motivo;
    if (!forzar && v.fase === 'elegir' && firma === ses.firma) {
      const zona = app.vista.querySelector('[data-zona="estado"]');
      if (zona) { zona.innerHTML = htmlEstado(v); return; }
    }
    ses.firma = firma;

    const mismaFase = ses.fasePintada === v.fase;
    const y = window.scrollY;
    const html = ({ sala: htmlSala, elegir: htmlElegir, juzgar: htmlJuzgar, resultado: htmlResultado, final: htmlFinal })[v.fase](v);
    app.render(`<div class="talla">${html}</div>${bannerConexion()}`, raiz => montar(raiz, v));
    if (mismaFase) window.scrollTo(0, y);
    ses.fasePintada = v.fase;
  }

  function tocarCarta(v, i) {
    const n = v.pregunta.n;
    const pos = ses.sel.indexOf(i);
    if (pos >= 0) ses.sel.splice(pos, 1);
    else if (n === 1) ses.sel = [i];
    else { if (ses.sel.length >= n) ses.sel.shift(); ses.sel.push(i); }
    vibrar(15);
    pintar(true);
    if (v.mano[i].blanca && ses.sel.includes(i)) {
      const t = app.vista.querySelector(`[data-blanca="${i}"]`);
      if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); }
    }
  }

  function montar(raiz, v) {
    raiz.addEventListener('click', e => {
      if (e.target.closest('textarea')) return;
      if (e.target.closest('[data-reglas]')) { app.mostrarReglas(ID); return; }
      const carta = e.target.closest('[data-carta]');
      if (carta) { tocarCarta(v, +carta.dataset.carta); return; }
      const b = e.target.closest('[data-acc]');
      if (!b || b.disabled) return;
      app.sonido.desbloquear();
      const acc = b.dataset.acc;
      if (acc === 'ver') { ses.mirando = b.dataset.id; pintar(); window.scrollTo(0, 0); return; }
      if (acc === 'esconder') { ses.mirando = null; pintar(); return; }
      if (acc === 'enviar') {
        if (!selCompleta(v)) return;
        const textos = {};
        ses.sel.forEach(i => { if (v.mano[i].blanca) textos[i] = ses.blancas[i]; });
        const cartas = ses.sel.slice();
        ses.sel = []; ses.blancas = {};
        vibrar(30);
        hacer({ a: 'jugar', cartas, textos });
        return;
      }
      if (acc === 'cambiarMano' && !confirm('¿Cambiar tus 7 cartas por otras nuevas? Solo se puede una vez por partida.')) return;
      if (acc === 'saltar' && !confirm('¿Saltar esta ronda? Las cartas jugadas vuelven a su dueño y sale otra pregunta con otro juez.')) return;
      if (acc === 'forzar' && !confirm('¿Pasar a elegir sin esperar a los que faltan?')) return;
      const a = { a: acc };
      if (b.dataset.i !== undefined) a.i = +b.dataset.i;
      if (b.dataset.id !== undefined) a.id = b.dataset.id;
      hacer(a);
    });

    raiz.querySelectorAll('[data-blanca]').forEach(t => t.addEventListener('input', () => {
      ses.blancas[+t.dataset.blanca] = t.value;
      const frase = raiz.querySelector('.talla-pregunta.previa .talla-frase');
      if (frase) frase.innerHTML = htmlFrase(v.pregunta.texto, rellenosSel(v));
      const enviar = raiz.querySelector('[data-acc="enviar"]');
      if (enviar) enviar.disabled = !selCompleta(v);
    }));
    raiz.querySelectorAll('[data-carta]').forEach(c => c.addEventListener('keydown', e => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target === c) { e.preventDefault(); tocarCarta(v, +c.dataset.carta); }
    }));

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
  //  AJUSTES
  // =====================================================================
  function personasDeApp() {
    return app.sinEquipo.concat(...app.equipos.map(e => e.integrantes));
  }

  function partidaLocalGuardada() {
    const s = Store.get('talla.local', null);
    if (!s || !Array.isArray(s.jugadores) || !s.pregunta || s.fase === 'final' || s.fase === 'sala') return null;
    return s;
  }

  function segmentado(grupo, opciones, actual) {
    return `<div class="seg" data-grupo="${grupo}">${opciones.map(o =>
      `<button type="button" data-v="${o.v}" class="${String(o.v) === String(actual) ? 'on' : ''}">${o.l}</button>`).join('')}</div>`;
  }

  function pantallaConfig() {
    cerrarSesion();
    const cfg = cargarConfig();
    const pendiente = partidaLocalGuardada();
    let gente = Store.get('talla.jugadores', null);
    if (!Array.isArray(gente)) gente = personasDeApp();

    app.render(`
      ${pendiente ? `
        <div class="aviso">
          <span>Tienes una partida a medias en este celular (ronda ${pendiente.ronda}).</span>
          <button class="btn btn-primario btn-chico" id="continuar">Continuar ▶</button>
        </div>` : ''}

      <section class="card reglas">
        <h2>🃏 ${NOMBRE}</h2>
        <p>Cada ronda sale una <b>carta negra</b> con una frase incompleta. Todos juegan en secreto la carta
        de su mano que la complete de la forma <b>más graciosa</b> y el <b>juez 👑</b> de la ronda elige su favorita sin saber de quién es.</p>
        <button type="button" class="btn btn-sec btn-chico" data-reglas>📖 Reglas completas</button>
      </section>

      <h3 class="subtitulo">Categorías <small id="cuenta"></small></h3>
      <div class="chips">${CATS.map(c => `
        <button type="button" class="chip ${c.adulto ? 'chip-adulto' : ''} ${cfg.categorias.includes(c.id) ? 'on' : ''}" data-cat="${c.id}">
          ${c.icono} ${esc(c.nombre)}${c.adulto ? ' <b class="etiqueta-18">+18</b>' : ''} <small>${c.preguntas.length}/${c.respuestas.length}</small>
        </button>`).join('')}
      </div>
      <p class="ayuda">Los números son preguntas/respuestas. 🔥 <b>Sin Filtro</b> es humor crudo para adultos: sexo, peos, carrete y humor negro.
        Se mezcla con las demás categorías que elijas.</p>

      <h3 class="subtitulo">Puntos para ganar</h3>
      ${segmentado('meta', METAS.map(m => ({ v: m, l: m + ' pts' })), cfg.meta)}

      <div class="opciones">
        <label class="switch"><input type="checkbox" id="blancas" ${cfg.blancas ? 'checked' : ''}><span></span> ✍️ Cartas en blanco (escribe tu propia respuesta)</label>
        <label class="switch"><input type="checkbox" id="sonido" ${app.sonido.activo ? 'checked' : ''}><span></span> Sonido</label>
      </div>

      <button type="button" class="btn btn-primario btn-grande" id="online" style="--c:#b388ff">📡 Cada uno con su celular <small>(recomendado)</small></button>
      <p class="ayuda centrado">Crea una sala y los demás entran desde su celular con un código o QR. Cada uno ve solo sus cartas.</p>

      <h3 class="subtitulo">📱 Un solo celular <small>· ${gente.length} jugadores</small></h3>
      <p class="ayuda">El celular se va pasando: cada uno mira sus cartas en secreto y después el juez lee las respuestas.</p>
      <div class="personas" id="gente">${gente.length ? gente.map((p, i) => `
        <span class="persona" style="--c:${App.COLORES[i % App.COLORES.length]}">
          <span class="persona-nombre">${esc(p)}</span>
          <button type="button" class="persona-x" data-quitar="${i}" aria-label="Quitar a ${esc(p)}">×</button>
        </span>`).join('') : '<span class="ayuda">Agrega a los jugadores.</span>'}</div>
      <form class="agregar-persona" id="agregar">
        <input class="input input-chico" placeholder="Agregar jugador (o varios separados por coma)" maxlength="80" aria-label="Agregar jugador">
        <button class="btn-icono" aria-label="Agregar">＋</button>
      </form>
      <div class="fila-mini">
        <button type="button" class="link" id="desdeEquipos">Usar a la gente de los equipos</button>
      </div>
      <button type="button" class="btn btn-sec btn-grande" id="local">📱 Jugar con un solo celular</button>
    `, raiz => {
      const $ = s => raiz.querySelector(s);
      const guardar = () => Store.set('talla.config', cfg);
      const guardarGente = () => { Store.set('talla.jugadores', gente); pantallaConfig(); };
      const actualizarCuenta = () => {
        const p = cfg.categorias.reduce((t, id) => t + catPorId(id).preguntas.length, 0);
        const r = cfg.categorias.reduce((t, id) => t + catPorId(id).respuestas.length, 0);
        $('#cuenta').textContent = `· ${p} preguntas · ${r} respuestas`;
      };
      actualizarCuenta();

      $('[data-reglas]').addEventListener('click', () => app.mostrarReglas(ID));
      raiz.querySelectorAll('.chip').forEach(ch => ch.addEventListener('click', () => {
        const id = ch.dataset.cat;
        const on = cfg.categorias.includes(id);
        if (!on && catPorId(id).adulto && !confirm('🔥 "Sin Filtro" tiene humor crudo (sexo, groserías y humor negro). Solo para adultos. ¿Activarla?')) return;
        cfg.categorias = on ? cfg.categorias.filter(x => x !== id) : cfg.categorias.concat(id);
        ch.classList.toggle('on', !on);
        actualizarCuenta(); guardar();
      }));
      raiz.querySelectorAll('.seg').forEach(seg => seg.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        cfg[seg.dataset.grupo] = Number(b.dataset.v);
        seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
        guardar();
      }));
      $('#blancas').addEventListener('change', e => { cfg.blancas = e.target.checked; guardar(); });
      $('#sonido').addEventListener('change', e => { app.sonido.activo = e.target.checked; });

      raiz.querySelectorAll('[data-quitar]').forEach(b => b.addEventListener('click', () => {
        gente.splice(+b.dataset.quitar, 1);
        guardarGente();
      }));
      $('#agregar').addEventListener('submit', e => {
        e.preventDefault();
        const nombres = $('#agregar input').value.split(/[,;\n]/).map(x => x.trim().slice(0, 20)).filter(Boolean);
        if (!nombres.length) return;
        gente.push(...nombres);
        guardarGente();
        const inp = app.vista.querySelector('#agregar input');
        if (inp) inp.focus();
      });
      $('#desdeEquipos').addEventListener('click', () => {
        const p = personasDeApp();
        if (!p.length) { alert('Los equipos no tienen gente todavía. Agrégalos en 👥 Equipos o escríbelos aquí.'); return; }
        gente = p;
        guardarGente();
      });

      const validar = () => {
        if (!cfg.categorias.length) { alert('Elige al menos una categoría.'); return false; }
        return true;
      };
      if (pendiente) $('#continuar').addEventListener('click', () => { app.sonido.desbloquear(); abrirLocal(pendiente); });
      $('#local').addEventListener('click', () => {
        if (!validar()) return;
        if (gente.length < MIN_JUGADORES) { alert(`Se necesitan al menos ${MIN_JUGADORES} jugadores.`); return; }
        if (pendiente && !confirm('Se perderá la partida a medias. ¿Empezar una nueva?')) return;
        app.sonido.desbloquear();
        empezarLocal(gente, Object.assign({}, cfg));
      });
      $('#online').addEventListener('click', () => {
        if (!validar()) return;
        app.sonido.desbloquear();
        Store.quitar('talla.online'); // sala nueva (una recarga de la sala sí recupera la anterior)
        app.ir('#/juego/' + ID + '/sala');
      });
    });
  }

  const REGLAS = `
    <h3>🎯 Objetivo</h3>
    <p>Ser el primero en llegar a los puntos acordados (5, 7 o 10) haciendo reír al juez de cada ronda.</p>

    <h3>🔁 Cada ronda</h3>
    <ol>
      <li>Un jugador es el <b>juez 👑</b> (va rotando). Lee en voz alta la <b>carta negra</b>: una frase con un espacio en blanco o una pregunta.</li>
      <li>Los demás eligen <b>en secreto</b> la carta de su mano (tienen 7) que mejor la complete. Algunas piden <b>2 cartas</b>: el orden importa, la 1 va en el primer espacio.</li>
      <li>Cuando todos respondieron, el juez ve las respuestas <b>revueltas y sin nombre</b>, las lee en voz alta (con dramatismo, por favor) y elige su favorita.</li>
      <li>Quien la jugó gana <b>1 punto</b> y se revela quién jugó cada carta. Todos rellenan su mano hasta 7.</li>
    </ol>
    <p class="nota">El juez elige con el criterio que quiera: la más chistosa, la más absurda, la más cruda… o la de su polola.</p>

    <h3>✍️ Cartas en blanco</h3>
    <p>Si están activadas, de vez en cuando te llega una carta en blanco: al jugarla escribes la respuesta que quieras.</p>

    <h3>🔄 Cambiar la mano</h3>
    <p>Una vez por partida puedes botar tus 7 cartas y sacar 7 nuevas (antes de jugar en esa ronda).</p>

    <h3>🗂️ Categorías</h3>
    <ul>
      ${CATS.map(c => `<li>${c.icono} <b>${esc(c.nombre)}</b>${c.adulto ? ' <b>(+18)</b>: humor crudo, viene apagada' : ''} — ${c.preguntas.length} preguntas y ${c.respuestas.length} respuestas</li>`).join('')}
    </ul>
    <p class="nota">Las preguntas no se repiten entre partidas hasta que se acaban.</p>

    <h3>📱 Modos de juego</h3>
    <ul>
      <li><b>Cada uno con su celular (recomendado):</b> uno crea la sala y los demás entran con el código o el QR desde
        <b>🔗 Unirse a una sala</b>. Cada uno ve solo sus cartas. Si alguien se demora, el anfitrión puede seguir sin esa persona.
        Si el juez se desconecta, el anfitrión puede elegir por él.</li>
      <li><b>Un solo celular:</b> el celular se va pasando. Cada uno toca "Ver mis cartas", elige y lo pasa al siguiente.
        Cuando todos jugaron, el juez lee las respuestas y elige.</li>
    </ul>
    <p class="nota">Se necesitan al menos ${MIN_JUGADORES} jugadores. Mientras más, mejor (ideal 4 a 10).</p>`;

  App.registrarJuego({
    id: ID,
    nombre: NOMBRE,
    icono: '🃏',
    color: '#b388ff',
    descripcion: 'Completa la frase con la carta más graciosa. Con chilenismos y una categoría Sin Filtro +18.',
    jugadores: '3 a 10 jugadores',
    reglas: REGLAS,
    abrir(a) {
      app = a;
      const sub = (location.hash.split('/')[3] || '');
      if (sub === 'sala') { app.setTitulo(NOMBRE + ' · Sala'); return abrirAnfitrion(); }
      pantallaConfig();
    }
  });

  // Para que "Unirse a una sala" entregue la conexión cuando la sala es de este juego
  App.salasJuegos = App.salasJuegos || {};
  App.salasJuegos[ID] = { tomar: tomarInvitado };
})();
