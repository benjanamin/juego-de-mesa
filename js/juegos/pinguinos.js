/*
 * "Pingüinos al Aire": comunicación contra el reloj. La torre de control ve las instrucciones y la
 * cabina ve el panel del avión; la torre tiene que explicar con palabras qué hay que mover o apretar.
 *
 * Todo el vuelo (panel e instrucciones) sale de un CÓDIGO de 4 letras: el mismo código genera lo mismo
 * en cualquier aparato. Por eso se puede jugar sin internet: el panel en un aparato y, en otro, la
 * torre escribiendo el código. Si además hay internet, el panel le avisa a la torre cuándo despegó,
 * cuándo pasar de instrucción y cuándo se equivocaron (ver ENLACE); si no hay, la torre avanza a mano.
 *
 * Rutas:  #/juego/pinguinos                → ajustes (y panel en un aparato)
 *         #/juego/pinguinos/sala           → crear sala (anfitrión)
 *         #/juego/pinguinos/torre[/CODIGO] → torre de control sin sala
 */
(function () {
  'use strict';
  const { Store, esc, vibrar } = App.util;
  const { segmentos, qrSvg, linkA } = App.salaUtil;
  const ID = 'pinguinos';
  const NOMBRE = 'Pingüinos al Aire';
  const LETRAS = 'BCDFGHJKLMNPQRSTVWXZ';
  const CARTAS = 5;
  const META = 12;
  const HIELO = 5;      // toques para romper el hielo de un error
  const GRACIA = 450;   // ms tras terminar una carta en que no se castiga un toque atrasado

  const NIVELES = [
    { nombre: 'Aprendiz', seg: 45, pasos: 3 },
    { nombre: 'Piloto', seg: 35, pasos: 5 },
    { nombre: 'Capitán', seg: 30, pasos: 5 }
  ];
  const META_CARRERA = 3;     // carreras ganadas para llevarse la partida
  const SEG_CARRERA = 240;    // tope de una carrera si nadie termina
  const MODULOS_BASE = 9;     // módulos de un panel común
  // Estilo manual: la cabina describe la pista de cada módulo y la torre busca la respuesta en su manual
  const MANUAL = { modulos: [5, 6, 7], entradas: [4, 6, 8], seg: [240, 240, 210], segExtra: 25, errores: 3, meta: 20, segCarrera: 420, bono: 30 };
  const metaDe = cfg => (cfg.estilo === 'manual' ? MANUAL.meta : META);
  const RONDAS_COOP = { 2: 4, 3: 6, 4: 4, 5: 5, 6: 6 };
  const RANGOS = [ // promedio de puntos por vuelo
    [7, '👑', 'Pingüinos Emperadores', 'Aterrizaje perfecto. Los pasajeros aplaudieron (y por una vez correspondía).'],
    [5.2, '🧑‍✈️', 'Capitanes de verdad', 'Aterrizaje suave. Solo se cayó un café.'],
    [3.7, '🛫', 'Copilotos decentes', 'Llegaron. No a la ciudad correcta, pero llegaron.'],
    [2.5, '🐥', 'Polluelos con licencia', 'El avión aterrizó. La maleta y una de las alas, no.'],
    [0, '🥚', 'Huevitos', 'Por algo los pingüinos no vuelan.']
  ];

  // =====================================================================
  //  GENERADOR (determinista a partir del código)
  // =====================================================================
  function azarDe(texto) {
    let h = 2166136261;
    for (let i = 0; i < texto.length; i++) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
    return () => {
      h = (h + 0x6D2B79F5) | 0;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** La última letra del código guarda el nivel y el estilo (0 a 2 rápido, 3 a 5 manual). */
  const nivelDe = codigo => LETRAS.indexOf(codigo[3]) % 3;
  const esManual = codigo => LETRAS.indexOf(codigo[3]) % 6 >= 3;
  const codigoValido = c => /^[A-Z]{4}$/.test(c) && [...c].every(l => LETRAS.includes(l));
  function codigoVuelo(nivel, estilo) {
    const una = lista => lista[Math.floor(Math.random() * lista.length)];
    const finales = [...LETRAS].filter((_, i) => i % 6 === nivel + (estilo === 'manual' ? 3 : 0));
    return una(LETRAS) + una(LETRAS) + una(LETRAS) + una(finales);
  }

  // Módulos con piezas que se mueven: cada valor va de 0 a max-1
  const FICHAS = {
    perilla: [8], interruptores: [2, 2, 2], clavijas: [9, 9, 9],
    palanca: [5], deslizadores: [5, 5], manivelas: [4, 4, 4],
    radio: [10, 10, 10], pesca: [6, 6, 6], ventanillas: [2, 2, 2, 2, 2, 2, 2, 2, 2]
  };
  const PADS = ['pinguinos', 'glifos', 'peces'];
  const COLOR_PAD = ['#ff5d73', '#3fa7ff', '#3ddc97', '#ffc145', '#b388ff', '#f4f4ff'];
  const PALABRAS_LETRAS = 'BVSZCKPTMNLR';
  const VOCALES = 'AEIOU';

  const memo = new Map();
  function planDe(codigo) {
    if (!memo.has(codigo)) {
      if (memo.size > 20) memo.clear();
      memo.set(codigo, generar(codigo));
    }
    return memo.get(codigo);
  }

  function generar(codigo) {
    const nivel = nivelDe(codigo);
    const rnd = azarDe('vuelo:' + codigo);
    const n = max => Math.floor(rnd() * max);
    const mezclar = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = n(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

    // Nueve botones parecidos entre sí: a más nivel, menos rasgos distintos y más confusión
    const parecidos = (a, b, c) => {
      const limites = nivel === 0 ? [a, b, c] : [2, 3, 2];
      const A = mezclar([...Array(a).keys()]).slice(0, limites[0]);
      const B = mezclar([...Array(b).keys()]).slice(0, limites[1]);
      const C = mezclar([...Array(c).keys()]).slice(0, limites[2]);
      const todas = [];
      A.forEach(x => B.forEach(y => C.forEach(z => todas.push([x, y, z]))));
      return mezclar(todas).slice(0, 9);
    };

    const valor = m => {
      if (m === 'clavijas') return mezclar([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 3);
      return FICHAS[m].map(max => n(max));
    };

    const inicial = {};
    Object.keys(FICHAS).forEach(m => { inicial[m] = valor(m); });

    const pads = { pinguinos: parecidos(4, 4, 4), glifos: parecidos(4, 4, 4), peces: parecidos(4, 4, 4) };
    const colores = Array.from({ length: 16 }, () => n(COLOR_PAD.length));
    const partida = 5 + [0, 1, 4, 5][n(4)]; // casilla del centro donde está el pingüino

    // Palabra inventada con letras que suenan parecido
    const cons = mezclar([...PALABRAS_LETRAS]);
    const voc = mezclar([...VOCALES]);
    const palabra = cons[0] + voc[0] + cons[1] + voc[1] + (rnd() < 0.5 ? cons[2] : '');
    const pareja = { B: 'V', V: 'B', S: 'Z', Z: 'S', C: 'K', K: 'C', P: 'T', T: 'P', M: 'N', N: 'M', L: 'R', R: 'L' };
    const letras = [...new Set([...palabra])];
    mezclar([...palabra].filter(l => pareja[l])).forEach(l => { if (letras.length < 9 && !letras.includes(pareja[l])) letras.push(pareja[l]); });
    mezclar([...PALABRAS_LETRAS + VOCALES]).forEach(l => { if (letras.length < 9 && !letras.includes(l)) letras.push(l); });
    const teclas = mezclar(letras);

    const tipos = [
      ['boton', 'boton', 'ficha', 'ficha', 'secuencia'],
      ['boton', 'ficha', 'ficha', 'secuencia', ['boton', 'secuencia'][n(2)]],
      ['boton', 'ficha', 'coordenadas', 'palabra', ['ficha', 'secuencia'][n(2)]]
    ][nivel];

    /** Recorrido al azar por el tablero de luces, partiendo del pingüino. */
    const ruta = pasos => {
      const r = { flechas: [], casillas: [] };
      let p = partida;
      while (r.casillas.length < pasos) {
        const [f, dx, dy] = [['⬆️', 0, -1], ['⬇️', 0, 1], ['⬅️', -1, 0], ['➡️', 1, 0]][n(4)];
        const x = p % 4 + dx, y = Math.floor(p / 4) + dy;
        if (x < 0 || x > 3 || y < 0 || y > 3) continue;
        p = y * 4 + x;
        r.flechas.push(f); r.casillas.push(p);
      }
      return r;
    };
    const actual = JSON.parse(JSON.stringify(inicial));
    const fichas = mezclar(Object.keys(FICHAS));
    const botones = mezclar(PADS);
    const usados = {};
    const cartas = mezclar(tipos).map(tipo => {
      const c = { tipo, reloj: tipo === 'secuencia' || tipo === 'coordenadas' || tipo === 'palabra' || rnd() < 0.35 };
      if (tipo === 'boton') {
        c.m = botones[0]; botones.push(botones.shift());
        do { c.i = n(9); } while (usados[c.m + c.i]);
        usados[c.m + c.i] = true;
      } else if (tipo === 'ficha') {
        c.m = fichas.pop();
        do { c.meta = valor(c.m); } while (String(c.meta) === String(actual[c.m]));
        actual[c.m] = c.meta;
      } else if (tipo === 'secuencia') {
        c.m = 'colores';
        Object.assign(c, ruta(NIVELES[nivel].pasos));
      } else if (tipo === 'coordenadas') {
        c.m = 'colores';
        c.casillas = mezclar([...Array(16).keys()]).slice(0, 4);
      } else {
        c.m = 'palabra';
        c.palabra = palabra;
      }
      return c;
    });

    // El panel lleva los módulos que se usan más otros de relleno; el resto queda para paneles repartidos
    const usa = [...new Set(cartas.map(c => c.m))];
    const relleno = mezclar(Object.keys(FICHAS).concat(PADS, 'colores', nivel === 2 ? 'palabra' : []).filter(m => !usa.includes(m)));
    const orden = mezclar(usa.concat(relleno.splice(0, MODULOS_BASE - usa.length)));
    const plan = { codigo, nivel, seg: NIVELES[nivel].seg, inicial, pads, colores, partida, teclas, cartas, orden, extra: relleno };
    if (!esManual(codigo)) return plan;

    // MANUAL: una página por módulo con varias pistas parecidas; el panel muestra solo una de ellas
    const cant = MANUAL.entradas[nivel];
    const placas = () => {
      const A = mezclar([...'BVDPT']).slice(0, 3), B = mezclar([...'SCZKQ']).slice(0, 3), C = mezclar([...'23678']).slice(0, 2);
      const l = [];
      A.forEach(a => B.forEach(b => C.forEach(c => l.push(a + b + c))));
      return mezclar(l);
    };
    const cs = teclas.filter(l => !VOCALES.includes(l)), vs = teclas.filter(l => VOCALES.includes(l));
    const solucion = (m, k, perm) => {
      if (PADS.includes(m)) return { i: perm[k] };
      if (m === 'colores') return nivel === 2 ? { casillas: mezclar([...Array(16).keys()]).slice(0, 4) } : ruta(4);
      if (m === 'palabra') {
        const c = mezclar(cs), v = mezclar(vs);
        return { palabra: c[0] + v[0] + c[1] + (v[1] || v[0]) + (rnd() < 0.5 && c[2] ? c[2] : '') };
      }
      let meta;
      do { meta = valor(m); } while (String(meta) === String(inicial[m]));
      return { meta };
    };
    const modulos = Object.keys(FICHAS).concat(PADS, 'colores', 'palabra');
    const giro = n(4);
    plan.paginas = {};
    plan.objetivo = {};
    modulos.forEach((m, q) => {
      const tipo = PADS.includes(m) ? 'placa' : ['glifos', 'pinguinos', 'peces', 'placa'][(q + giro) % 4];
      const pistas = tipo === 'placa' ? placas() : parecidos(4, 4, 4);
      const perm = mezclar([0, 1, 2, 3, 4, 5, 6, 7, 8]);
      plan.paginas[m] = { tipo, entradas: pistas.slice(0, cant).map((pista, k) => Object.assign({ pista }, solucion(m, k, perm))) };
      plan.objetivo[m] = n(cant);
    });
    if (nivel === 2) plan.partida = -1; // con coordenadas no hay punto de partida
    plan.orden = mezclar(modulos);
    plan.extra = [];
    return plan;
  }

  // =====================================================================
  //  MOTOR
  // =====================================================================
  const CONFIG_DEF = { nivel: 0, estilo: 'manual', modo: 'coop', panel: 'repartido', equipos: 2, personas: 2 };
  function cargarConfig() {
    const c = Object.assign({}, CONFIG_DEF, Store.get('pinguinos.config', {}));
    if (!NIVELES[c.nivel]) c.nivel = 0;
    if (!['coop', 'equipos', 'carrera'].includes(c.modo)) c.modo = 'coop';
    if (!['manual', 'rapido'].includes(c.estilo)) c.estilo = 'manual';
    if (!['repartido', 'comun'].includes(c.panel)) c.panel = 'repartido';
    c.equipos = Math.min(4, Math.max(2, c.equipos | 0));
    c.personas = Math.min(6, Math.max(2, c.personas | 0));
    return c;
  }

  function evento(s, tipo) { s.evento = { n: ((s.evento || {}).n || 0) + 1, tipo }; }
  const deEquipo = (s, e) => s.jugadores.filter(j => j.conectado && (s.cfg.modo === 'coop' || j.eq === e));
  const jug = (s, k) => s.jugadores.find(j => j.k === k);

  const esCarrera = s => s.cfg.modo === 'carrera';

  // ---------- Carrera: todos los equipos vuelan a la vez ----------
  // Cada equipo tiene su "pista" con lo propio de su vuelo. enPista arma un estado como si solo volara
  // ese equipo, para usar el mismo motor, y después guarda lo que cambió.
  const DE_PISTA = ['vuelo', 'torre', 'evento', 'codigoVuelo'];
  const estadoPista = (s, e) => Object.assign({}, s, s.pistas[e], { turno: e });
  function enPista(s, e, fn) {
    const t = estadoPista(s, e);
    const res = fn(t);
    DE_PISTA.forEach(c => { s.pistas[e][c] = t[c]; });
    return res;
  }
  const segCarrera = cfg => (cfg.estilo === 'manual' ? MANUAL.segCarrera : SEG_CARRERA);
  /** Cuántas cosas hay que resolver en este vuelo. */
  const totalDe = vuelo => (vuelo.mods ? vuelo.mods.length : CARTAS);
  const equipoListo = (s, e) => deEquipo(s, e).length >= 2;

  function largarCarrera(s, ahora) {
    const listos = s.equipos.map((_, e) => equipoListo(s, e));
    if (listos.filter(Boolean).length < 2) return false;
    s.fin = ahora + segCarrera(s.cfg) * 1000;
    s.pistas.forEach((p, e) => {
      p.fuera = !listos[e];
      if (p.fuera) return;
      if (!(jug(s, p.torre) || {}).conectado) p.torre = deEquipo(s, e)[0].k;
      enPista(s, e, t => despegar(t, ahora));
    });
    s.fase = 'vuelo';
    return true;
  }

  /** Gana quien completó todo; si se acabó el tiempo, quien llevaba más instrucciones. */
  function cerrarCarrera(s) {
    const cartas = s.pistas.map(p => (p.fuera ? -1 : p.vuelo.carta));
    const max = Math.max(...cartas);
    const total = totalDe(s.pistas.find(p => !p.fuera).vuelo);
    const ganadores = max > 0 ? cartas.map((c, e) => (c === max ? e : -1)).filter(e => e >= 0) : [];
    ganadores.forEach(e => { s.equipos[e].puntos++; });
    s.pistas.forEach((p, e) => { if (!p.fuera) s.equipos[e].vuelos++; });
    s.resultado = { total, motivo: max >= total ? 'completo' : 'tiempo', cartas, ganadores };
    s.evento = { n: Math.max(...s.pistas.map(p => p.evento.n), s.evento.n) + 1, tipo: 'aterrizaje' };
    s.pistas = null; s.fin = null;
    s.fase = 'resumen';
  }

  // ---------- Panel repartido ----------
  /** Asigna cada módulo a alguien de la cabina: { modulo: asiento }. Los que se van a usar se reparten primero. */
  function repartir(s, plan, elegidos) {
    const cabina = App.util.barajar(deEquipo(s, s.turno).filter(j => j.k !== s.torre));
    if (s.cfg.panel !== 'repartido' || cabina.length < 2) return null;
    const usa = [...new Set(plan.cartas.map(c => c.m))];
    const otros = plan.orden.filter(m => !usa.includes(m)).concat(plan.extra);
    const mods = elegidos || App.util.barajar(usa).concat(otros).slice(0, Math.max(MODULOS_BASE, cabina.length * 4));
    const dueno = {};
    mods.forEach((m, i) => { dueno[m] = cabina[i % cabina.length].k; });
    return dueno;
  }
  /** Módulos de un vuelo con manual: 2 por persona de cabina como mínimo. En carrera, igual para todos. */
  function modulosManual(s, plan) {
    const gente = esCarrera(s)
      ? Math.min(...s.equipos.map((_, e) => deEquipo(s, e).length).filter(x => x >= 2))
      : deEquipo(s, s.turno).length;
    return plan.orden.slice(0, Math.max(MANUAL.modulos[plan.nivel], (gente - 1) * 2));
  }
  const modulosDe = s => (s.vuelo.mods ? s.vuelo.mods : s.vuelo.dueno ? Object.keys(s.vuelo.dueno) : planDe(s.codigoVuelo).orden);
  /** Si el dueño de un módulo se desconecta, lo puede usar cualquiera de su cabina. */
  const esSuyo = (s, j, m) => {
    const d = s.vuelo.dueno;
    return !d || !j || (m in d && (d[m] === j.k || !(jug(s, d[m]) || {}).conectado));
  };

  function equiposDe(cfg) {
    if (cfg.modo === 'coop') return [{ id: 'pinguinos:coop', nombre: 'La tripulación', color: '#3fa7ff', puntos: 0, vuelos: 0 }];
    return Array.from({ length: cfg.equipos }, (_, i) => ({
      id: 'pinguinos:' + i, nombre: 'Aerolínea ' + ['Roja', 'Azul', 'Amarilla', 'Verde'][i], color: App.COLORES[i], puntos: 0, vuelos: 0
    }));
  }

  function nuevo() {
    const cfg = cargarConfig();
    return { cfg, fase: 'sala', equipos: equiposDe(cfg), ronda: 1, turno: 0, codigoVuelo: null, torre: null, vuelo: null, fin: null, resultado: null, evento: null };
  }

  function empezar(s) {
    s.ronda = 1; s.turno = 0; s.pistas = null;
    s.equipos.forEach(e => { e.puntos = 0; e.vuelos = 0; e.max = 0; });
    if (s.cfg.modo === 'coop') {
      const n = s.jugadores.length ? deEquipo(s, 0).length : s.cfg.personas;
      s.rondas = RONDAS_COOP[n] || n;
    }
    preparar(s);
  }

  /** Deja listo el próximo vuelo: elige a la torre y genera un código. */
  function preparar(s) {
    if (esCarrera(s)) {
      s.resultado = null; s.fin = null;
      s.fase = 'previa';
      evento(s, 'previa');
      s.pistas = s.equipos.map((e, i) => {
        const g = deEquipo(s, i);
        return { codigoVuelo: codigoVuelo(s.cfg.nivel, s.cfg.estilo), torre: g.length ? g[e.vuelos % g.length].k : null, vuelo: null, fuera: false, evento: Object.assign({}, s.evento) };
      });
      return;
    }
    const e = s.equipos[s.turno];
    const gente = deEquipo(s, s.turno);
    s.torre = gente.length ? gente[e.vuelos % gente.length].k : null;
    s.codigoVuelo = codigoVuelo(s.cfg.nivel, s.cfg.estilo);
    s.vuelo = null; s.fin = null; s.resultado = null;
    s.fase = 'previa';
    evento(s, 'previa');
  }

  function despegar(s, ahora) {
    const plan = planDe(s.codigoVuelo);
    s.vuelo = { carta: 0, errores: 0, fichas: 0, est: JSON.parse(JSON.stringify(plan.inicial)), sec: [], txt: '', hielo: {}, desde: 0 };
    s.vuelo.seg = plan.seg;
    if (plan.paginas) {
      s.vuelo.mods = modulosManual(s, plan);
      s.vuelo.listos = {};
      s.vuelo.seg = MANUAL.seg[plan.nivel] + MANUAL.segExtra * (s.vuelo.mods.length - MANUAL.modulos[plan.nivel]);
    }
    s.vuelo.dueno = repartir(s, plan, s.vuelo.mods);
    s.fin = ahora + s.vuelo.seg * 1000;
    s.fase = 'vuelo';
    evento(s, 'despegue');
  }

  function terminar(s, motivo) {
    const v = s.vuelo;
    const e = s.equipos[s.turno];
    const manual = !!v.mods;
    const extra = motivo !== 'completo' ? 0 : manual ? Math.max(0, Math.floor((s.fin - Date.now()) / (MANUAL.bono * 1000))) : v.fichas;
    e.max = (e.max || 0) + totalDe(v);
    s.resultado = { manual, total: totalDe(v), motivo, cartas: v.carta, extra, puntos: v.carta + extra };
    e.puntos += s.resultado.puntos;
    e.vuelos++;
    s.fin = null;
    s.fase = 'resumen';
    evento(s, motivo === 'completo' ? 'aterrizaje' : 'caida');
  }

  function siguiente(s) {
    if (esCarrera(s)) {
      if (s.equipos.some(e => e.puntos >= META_CARRERA)) { s.fase = 'final'; evento(s, 'final'); return; }
      s.ronda++;
      preparar(s);
      return;
    }
    s.turno++;
    if (s.turno >= s.equipos.length) {
      s.turno = 0;
      const fin = s.cfg.modo === 'coop' ? s.ronda >= s.rondas : s.equipos.some(e => e.puntos >= metaDe(s.cfg));
      if (fin) { s.fase = 'final'; evento(s, 'final'); return; }
      s.ronda++;
    }
    preparar(s);
  }

  function cartaLista(s, ahora) {
    const v = s.vuelo;
    if (planDe(s.codigoVuelo).cartas[v.carta].reloj) v.fichas++;
    v.carta++;
    v.sec = []; v.txt = '';
    v.desde = ahora + GRACIA;
    if (v.carta < CARTAS || esCarrera(s)) evento(s, 'bien'); // la carrera la cierra accion()
    else terminar(s, 'completo');
  }

  /** Manual: cada módulo se resuelve por su cuenta, en cualquier orden. */
  function moduloListo(s, m) {
    const v = s.vuelo;
    v.listos[m] = true;
    v.carta++;
    if (v.carta >= v.mods.length && !esCarrera(s)) terminar(s, 'completo');
    else evento(s, 'bien');
  }

  const erroresMax = v => (v.mods ? MANUAL.errores : 2);

  function fallo(s, m, ahora) {
    const v = s.vuelo;
    v.errores++;
    if (!v.mods || m === 'colores') v.sec = [];
    if (!v.mods || m === 'palabra') v.txt = '';
    if (!v.mods) v.desde = ahora + GRACIA; // con manual hay varios a la vez: no se frena al resto
    if (v.errores >= erroresMax(v) && !esCarrera(s)) return terminar(s, 'errores');
    // En carrera no se cae nadie, pero cada error congela más: así no conviene adivinar
    v.hielo[m] = Math.min(20, HIELO + 3 * (v.errores - 1));
    evento(s, 'mal');
  }

  function tocar(s, a, ahora) {
    const v = s.vuelo;
    const plan = planDe(s.codigoVuelo);
    const carta = plan.cartas[v.carta];
    const m = a.m, i = Number(a.i), val = Number(a.v);
    if (v.mods && (m === 'ok' || v.listos[m])) return false;
    if (m !== 'ok' && !modulosDe(s).includes(m)) return false;
    if (v.hielo[m] > 0) { v.hielo[m]--; return true; }

    const sol = v.mods && plan.paginas[m] ? plan.paginas[m].entradas[plan.objetivo[m]] : null;
    if (sol && (a.v === 'ok' || PADS.includes(m))) {
      if (PADS.includes(m) ? !plan.pads[m][i] : !(FICHAS[m] || m === 'colores' || m === 'palabra')) return false;
      const bien = PADS.includes(m) ? i === sol.i
        : sol.meta ? String(v.est[m]) === String(sol.meta)
          : sol.casillas ? String(v.sec) === String(sol.casillas) : v.txt === sol.palabra;
      if (bien) moduloListo(s, m); else fallo(s, m, ahora);
      return true;
    }

    if (FICHAS[m]) {
      const e = v.est[m];
      if (!(i in e) || !Number.isInteger(val) || val < 0 || val >= FICHAS[m][i]) return false;
      if (m === 'clavijas') { const otra = e.indexOf(val); if (otra >= 0 && otra !== i) e[otra] = e[i]; }
      e[i] = val;
      return true;
    }
    if (ahora < v.desde) return false;
    if (PADS.includes(m)) {
      if (!plan.pads[m][i]) return false;
      if (carta.tipo === 'boton' && carta.m === m && carta.i === i) cartaLista(s, ahora); else fallo(s, m, ahora);
      return true;
    }
    if (m === 'colores') {
      if (!(i >= 0 && i < 16) || v.sec.length >= 8) return false;
      v.sec.push(i);
      return true;
    }
    if (m === 'palabra') {
      if (!plan.teclas[i] || v.txt.length >= 8) return false;
      v.txt += plan.teclas[i];
      return true;
    }
    // Botón OK: confirma piezas, secuencias y palabras
    const bien = carta.tipo === 'ficha' ? String(v.est[carta.m]) === String(carta.meta)
      : carta.casillas ? String(v.sec) === String(carta.casillas)
        : carta.palabra ? v.txt === carta.palabra : false;
    if (bien) cartaLista(s, ahora);
    else fallo(s, App.util.barajar(modulosDe(s))[0], ahora); // al azar: no delata el módulo correcto
    return true;
  }

  function accion(s, j, a, ctx) {
    const ahora = Date.now();
    if (esCarrera(s) && s.fase !== 'sala') {
      if (a.a === 'despegar') return s.fase === 'previa' && ctx.host && largarCarrera(s, ahora);
      if (a.a === 'siguiente') { if (s.fase !== 'resumen' || !ctx.host) return false; siguiente(s); return true; }
      if (!['torre', 'tocar', 'borrar'].includes(a.a) || !j || !s.pistas || s.pistas[j.eq].fuera) return false;
      const ok = enPista(s, j.eq, t => accionVuelo(t, j, a, ctx, ahora));
      if (s.fase === 'vuelo' && s.pistas[j.eq].vuelo.carta >= totalDe(s.pistas[j.eq].vuelo)) cerrarCarrera(s);
      return ok;
    }
    return accionVuelo(s, j, a, ctx, ahora);
  }

  function accionVuelo(s, j, a, ctx, ahora) {
    const enTurno = ctx.local || (j && (s.cfg.modo === 'coop' || j.eq === s.turno));
    const mando = ctx.host || enTurno;
    switch (a.a) {
      case 'equipo':
        if (s.fase !== 'sala' || s.cfg.modo === 'coop' || !j || !s.equipos[a.e]) return false;
        j.eq = Number(a.e);
        return true;
      case 'torre': { // pasar la torre a la siguiente persona
        if (s.fase !== 'previa' || !mando || ctx.local) return false;
        const g = deEquipo(s, s.turno);
        if (!g.length) return false;
        s.torre = g[(g.findIndex(x => x.k === s.torre) + 1) % g.length].k;
        return true;
      }
      case 'despegar':
        if (s.fase !== 'previa' || !mando) return false;
        if (!ctx.local && (deEquipo(s, s.turno).length < 2 || !(jug(s, s.torre) || {}).conectado)) return false;
        despegar(s, ahora);
        return true;
      case 'saltar':
        if (s.fase !== 'previa' || !ctx.host) return false;
        s.equipos[s.turno].vuelos++;
        siguiente(s);
        return true;
      case 'tocar':
        if (s.fase !== 'vuelo' || !enTurno || (!ctx.local && j.k === s.torre)) return false;
        if (!ctx.local && !(a.m === 'ok' ? modulosDe(s).some(m => esSuyo(s, j, m)) : esSuyo(s, j, a.m))) return false;
        return tocar(s, a, ahora);
      case 'borrar':
        if (s.fase !== 'vuelo' || !enTurno || (!ctx.local && j.k === s.torre)) return false;
        if (!ctx.local && !esSuyo(s, j, a.m)) return false;
        if (a.m === 'palabra') s.vuelo.txt = ''; else s.vuelo.sec = [];
        return true;
      case 'siguiente':
        if (s.fase !== 'resumen' || !mando) return false;
        siguiente(s);
        return true;
    }
    return false;
  }

  /** Reloj: si se acaba y quedan fichas de tiempo, se gasta una sola. */
  function tick(s, ahora) {
    if (s.fase !== 'vuelo' || ahora < s.fin) return false;
    if (esCarrera(s)) { cerrarCarrera(s); return true; }
    if (s.vuelo.fichas > 0) {
      s.vuelo.fichas--;
      s.fin = ahora + s.vuelo.seg * 1000;
      evento(s, 'ficha');
    } else terminar(s, 'tiempo');
    return true;
  }

  function vista(s, j, ctx) {
    if (!esCarrera(s) || s.fase === 'sala' || !j) return vistaVuelo(s, j, ctx);
    if (!s.pistas) {
      const v = vistaVuelo(Object.assign({}, s, { turno: j.eq }), j, ctx);
      if (s.fase === 'resumen' && !s.resultado.ganadores.includes(j.eq)) v.evento = { n: s.evento.n, tipo: 'caida' };
      return v;
    }
    const t = estadoPista(s, j.eq);
    const v = vistaVuelo(t, j, ctx);
    v.evento = t.evento;
    v.fuera = t.fuera;
    v.listos = s.equipos.map((_, e) => equipoListo(s, e));
    v.progreso = s.pistas.map(p => (p.fuera || !p.vuelo ? null : p.vuelo.carta));
    v.torres = s.pistas.map(p => (jug(s, p.torre) || {}).nombre || '');
    if (s.fase === 'vuelo') { v.restante = s.fin - Date.now(); v.seg = segCarrera(s.cfg);
      const p = s.pistas.find(x => !x.fuera);
      v.total = totalDe(p.vuelo); // también para quien mira sin correr
    }
    return v;
  }

  function vistaVuelo(s, j, ctx) {
    const enTurno = !!j && (s.cfg.modo === 'coop' || j.eq === s.turno);
    const rol = ctx.local ? 'cabina' : !enTurno ? 'publico' : j.k === s.torre ? 'torre' : 'cabina';
    const v = {
      cfg: s.cfg, rol, equipos: s.equipos, turno: s.turno, ronda: s.ronda, rondas: s.rondas,
      eq: j ? j.eq : null, eqs: s.jugadores.map(x => x.eq),
      torre: s.torre, torreNombre: (jug(s, s.torre) || {}).nombre || '',
      gente: deEquipo(s, s.turno).length, resultado: s.resultado
    };
    // El código permite ver las instrucciones: a la cabina de una sala no se le manda
    if (ctx.local) v.codigoVuelo = s.codigoVuelo;
    if (s.fase === 'vuelo' && s.vuelo) {
      const plan = planDe(s.codigoVuelo);
      v.vuelo = { carta: s.vuelo.carta, errores: s.vuelo.errores, fichas: s.vuelo.fichas, total: totalDe(s.vuelo), max: erroresMax(s.vuelo) };
      v.total = v.vuelo.total;
      v.manual = !!s.vuelo.mods;
      v.restante = s.fin - Date.now();
      v.seg = s.vuelo.seg;
      if (rol !== 'torre') {
        const todos = modulosDe(s);
        const mios = rol === 'cabina' && !ctx.local ? todos.filter(m => esSuyo(s, j, m)) : todos;
        if (mios.length < todos.length) v.reparto = { mios: mios.length, total: todos.length };
        v.panel = {
          orden: mios, pads: plan.pads, colores: plan.colores, partida: plan.partida, teclas: plan.teclas, nivel: plan.nivel,
          est: Object.assign({}, plan.inicial, s.vuelo.est), sec: s.vuelo.sec, txt: s.vuelo.txt, hielo: s.vuelo.hielo
        };
        if (v.manual) {
          v.panel.listos = s.vuelo.listos;
          v.panel.pistas = {};
          mios.forEach(m => { const g = plan.paginas[m]; v.panel.pistas[m] = { tipo: g.tipo, d: g.entradas[plan.objetivo[m]].pista }; });
        }
      }
      if (rol !== 'cabina' && v.manual) v.codigoVuelo = s.codigoVuelo; // con el código arma el manual en su celular
      else if (rol !== 'cabina') {
        const c = plan.cartas[s.vuelo.carta];
        v.carta = Object.assign({}, c, { dibujo: c.tipo === 'boton' ? plan.pads[c.m][c.i] : null });
      }
    }
    return v;
  }

  // =====================================================================
  //  DIBUJOS
  // =====================================================================
  /** Pingüino con tres rasgos: [gorro, ojos, cuello] */
  function svgPinguino([gorro, ojos, cuello]) {
    const G = [
      '',
      '<path d="M18 20 Q32 0 46 20Z" fill="#ff5d73"/><rect x="16" y="17" width="32" height="6" rx="3" fill="#fff"/><circle cx="32" cy="7" r="4" fill="#fff"/>',
      '<rect x="14" y="17" width="36" height="5" rx="2" fill="#6a3fd1"/><rect x="21" y="2" width="22" height="16" fill="#6a3fd1"/>',
      '<path d="M18 21 L17 6 L25 13 L32 3 L39 13 L47 6 L46 21Z" fill="#ffc145"/>'
    ][gorro];
    const O = [
      '<circle cx="25" cy="30" r="3"/><circle cx="39" cy="30" r="3"/>',
      '<circle cx="25" cy="30" r="3"/><path d="M35 31 h8" stroke="#16162e" stroke-width="3"/>',
      '<path d="M21 29 q4 5 8 0 M35 29 q4 5 8 0" stroke="#16162e" stroke-width="2.6" fill="none"/>',
      '<path d="M20 24 l9 4 M44 24 l-9 4" stroke="#16162e" stroke-width="2.6"/><circle cx="26" cy="32" r="2.6"/><circle cx="38" cy="32" r="2.6"/>'
    ][ojos];
    const C = [
      '',
      '<rect x="14" y="44" width="36" height="7" rx="3.5" fill="#3fa7ff"/><rect x="38" y="46" width="7" height="14" rx="2" fill="#3fa7ff"/>',
      '<path d="M32 48 l-10 -6 v12Z M32 48 l10 -6 v12Z" fill="#ff5d73"/><circle cx="32" cy="48" r="2.6" fill="#a3162a"/>',
      '<path d="M29 44 h6 l3 15 l-6 4 l-6 -4Z" fill="#2fa66f"/>'
    ][cuello];
    return `<svg viewBox="0 0 64 66" aria-hidden="true"><path d="M8 66 V34 Q8 12 32 12 T56 34 V66Z" fill="#30305e"/>
      <path d="M15 66 V36 Q15 22 25 22 Q32 22 32 27 Q32 22 39 22 Q49 22 49 36 V66Z" fill="#fff"/>
      <g fill="#16162e">${O}</g><path d="M27 35 h10 l-5 7Z" fill="#ff8a3d"/>${C}${G}</svg>`;
  }

  /** Símbolo raro: [forma, interior, antena] */
  function svgGlifo([forma, dentro, antena]) {
    const F = ['<circle cx="32" cy="38" r="18"/>', '<path d="M32 18 L52 56 H12Z"/>', '<rect x="15" y="21" width="34" height="34"/>', '<path d="M32 17 L52 38 L32 59 L12 38Z"/>'][forma];
    const D = ['<circle cx="32" cy="42" r="4" fill="currentColor"/>', '<path d="M25 42 h14"/>', '<path d="M32 34 v14"/>', '<path d="M27 37 l10 10 M37 37 l-10 10"/>'][dentro];
    const A = ['', '<path d="M32 18 V5"/>', '<path d="M29 19 L22 6 M35 19 L42 6"/>', '<path d="M32 18 V9 q0 -5 8 -4"/>'][antena];
    return `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${F}${D}${A}</svg>`;
  }

  /** Pez con tres rasgos: [cola, dibujo, encima] */
  function svgPez([cola, dibujo, encima]) {
    const C = ['<path d="M45 38 L60 25 V51Z"/>', '<path d="M45 38 L61 22 L54 37 L61 54Z"/>', '<circle cx="52" cy="38" r="9"/>', '<path d="M44 34 h15 v-6 h-4 v20 h4 v-6 h-15Z"/>'][cola];
    const D = ['', '<path d="M24 25 V51 M32 24 V52 M40 27 V49"/>', '<path d="M27 32 h.1 M36 33 h.1 M30 42 h.1 M39 43 h.1" stroke-width="6"/>', '<path d="M21 38 H46"/>'][dibujo];
    const E = ['', '<path d="M20 25 L28 8 L38 24Z" fill="#a3162a"/>', '<path d="M22 24 Q30 10 38 24" fill="none" stroke="#a3162a" stroke-width="4"/>', '<path d="M22 26 V13 L28 20 L31 10 L35 20 L41 13 V26Z" fill="#ffc145"/>'][encima];
    return `<svg viewBox="0 0 64 64" aria-hidden="true">${E}<g fill="#e0661a">${C}<ellipse cx="28" cy="38" rx="21" ry="15"/></g>
      <g fill="none" stroke="#4a1d06" stroke-width="3" stroke-linecap="round">${D}</g><circle cx="15" cy="34" r="4" fill="#fff"/><circle cx="14" cy="34" r="2" fill="#16162e"/></svg>`;
  }
  const DIBUJOS = { pinguinos: svgPinguino, glifos: svgGlifo, peces: svgPez };

  const ICONOS_PESCA = ['🐟', '🦐', '🦑', '🐙', '🦀', '🐡'];
  const ICONOS_PERILLA = ['🐟', '❄️', '⭐', '🌙', '🦀', '🔥', '🌵', '⚓'];
  const COLOR_PIEZA = ['#ff5d73', '#3fa7ff', '#f4f4ff'];

  /**
   * Dibuja un módulo. Con `toca` los controles funcionan; sin él es la lámina que ve la torre.
   * p: { est, pads, colores, partida, teclas, nivel, sec, txt }
   */
  function htmlModulo(m, p, toca, clavija) {
    const b = (cls, i, v, cont, estilo, nombre) => {
      const t = toca ? 'button' : 'span';
      const at = toca ? ` type="button" data-acc="tocar" data-m="${m}" data-i="${i}" data-v="${v}" aria-label="${nombre || m}"` : '';
      return `<${t}${at} class="pg-b ${cls}" style="${estilo || ''}">${cont}</${t}>`;
    };
    const e = p.est && p.est[m];
    switch (m) {
      case 'perilla':
        return `<div class="pg-perilla">${ICONOS_PERILLA.map((ic, k) => {
          const g = k * Math.PI / 4;
          return b('pg-dial' + (e[0] === k ? ' on' : ''), 0, k, ic, `left:${50 + 39 * Math.sin(g)}%;top:${50 - 39 * Math.cos(g)}%`, 'Perilla ' + ic);
        }).join('')}<i class="pg-aguja" style="transform:rotate(${e[0] * 45}deg)"></i></div>`;
      case 'interruptores':
        return `<div class="pg-fila">${['🥚', '🧊', '🎣'].map((ic, k) => `<div class="pg-col">${
          b('pg-switch' + (e[k] ? ' on' : ''), k, e[k] ? 0 : 1, '<i></i>', '', 'Interruptor ' + ic)}<span>${ic}</span></div>`).join('')}</div>`;
      case 'clavijas': {
        const sel = clavija || 0;
        return `<div class="pg-clavijas">${toca ? `<div class="pg-fila pg-elige">${COLOR_PIEZA.map((c, k) =>
          `<button type="button" data-acc="clavija" data-i="${k}" class="pg-punta ${sel === k ? 'on' : ''}" style="background:${c}" aria-label="Elegir clavija ${['roja', 'azul', 'blanca'][k]}"></button>`).join('')}</div>` : ''}
          <div class="pg-hoyos">${Array.from({ length: 9 }, (_, h) => {
            const k = e.indexOf(h);
            return b('pg-hoyo', sel, h, k >= 0 ? `<i style="background:${COLOR_PIEZA[k]}"></i>` : '', '', 'Hoyo');
          }).join('')}</div></div>`;
      }
      case 'palanca':
        return `<div class="pg-palanca">${[4, 3, 2, 1, 0].map(k =>
          b('pg-nivel' + (e[0] === k ? ' on' : ''), 0, k, e[0] === k ? '<i></i>' : '', '', 'Palanca')).join('')}</div>`;
      case 'deslizadores':
        return `<div class="pg-desliza">${[1, 0].map(k => `<div class="pg-riel">${[0, 1, 2, 3, 4].map(x =>
          b('pg-paso', k, x, e[k] === x ? `<i style="background:${COLOR_PIEZA[k]}"></i>` : '', '', 'Deslizador ' + ['rojo', 'azul'][k])).join('')}</div>`).join('')}</div>`;
      case 'manivelas':
        return `<div class="pg-fila">${COLOR_PIEZA.map((c, k) =>
          b('pg-manivela', k, (e[k] + 1) % 4, `<i style="background:${c};transform:rotate(${e[k] * 90}deg)"></i>`, '', 'Manivela ' + ['roja', 'azul', 'blanca'][k])).join('')}</div>${toca ? '<small>🔄 toca para girar</small>' : ''}`;
      case 'pinguinos':
        return `<div class="pg-pad">${p.pads.pinguinos.map((d, i) => b('pg-tecla', i, 0, svgPinguino(d), '', 'Pingüino')).join('')}</div>`;
      case 'peces':
        return `<div class="pg-pad">${p.pads.peces.map((d, i) => b('pg-tecla pg-pez', i, 0, svgPez(d), '', 'Pez')).join('')}</div>`;
      case 'radio':
        return `<div class="pg-fila pg-radio">${e.map((d, k) => `<div class="pg-col">${b('pg-flecha', k, (d + 1) % 10, '▲', '', 'Subir número')}<strong>${d}</strong>${
          b('pg-flecha', k, (d + 9) % 10, '▼', '', 'Bajar número')}</div>`).join('')}</div><small>📻 radio</small>`;
      case 'pesca':
        return `<div class="pg-pesca">${e.map((d, k) => b('pg-rodillo', k, (d + 1) % 6, ICONOS_PESCA[d], '', 'Cambiar animal')).join('')}</div><small>🎣 toca para cambiar</small>`;
      case 'ventanillas':
        return `<div class="pg-ventanas">${e.map((d, k) => b('pg-ventana' + (d ? ' on' : ''), k, d ? 0 : 1, '', '', 'Ventanilla')).join('')}</div>`;
      case 'glifos':
        return `<div class="pg-pad">${p.pads.glifos.map((d, i) => b('pg-tecla pg-glifo', i, 0, svgGlifo(d), '', 'Símbolo')).join('')}</div>`;
      case 'colores': {
        const coord = p.nivel === 2;
        return `<div class="pg-colores ${coord ? 'coord' : ''}">${coord ? '<b></b><b>A</b><b>B</b><b>C</b><b>D</b>' : ''}${p.colores.map((c, i) =>
          (coord && i % 4 === 0 ? `<b>${i / 4 + 1}</b>` : '') + b('pg-luz', i, 0, (i === p.partida ? '🐧' : '') + ordenEn(p.sec, i), `background:${COLOR_PAD[c]}`, 'Luz')).join('')}</div>
          ${p.partida >= 0 ? '<small>🐧 = desde aquí parten</small>' : ''}
          <div class="pg-buffer">${p.sec.length ? p.sec.map(i => `<i style="background:${COLOR_PAD[p.colores[i]]}"></i>`).join('') : '<small>secuencia</small>'}
            <button type="button" data-acc="borrar" data-m="colores" aria-label="Borrar secuencia">⌫</button></div>`;
      }
      case 'palabra':
        return `<div class="pg-pad">${p.teclas.map((l, i) => b('pg-letra', i, 0, l, '', l)).join('')}</div>
          <div class="pg-buffer"><strong>${esc(p.txt) || '<small>palabra</small>'}</strong><button type="button" data-acc="borrar" data-m="palabra" aria-label="Borrar palabra">⌫</button></div>`;
    }
    return '';
  }

  /** Números de orden de una luz dentro de un recorrido (puede repetirse). */
  const ordenEn = (lista, i) => {
    const n = lista.map((x, k) => (x === i ? k + 1 : 0)).filter(Boolean).join('·');
    return n ? `<em>${n}</em>` : '';
  };

  /** El recorrido de las flechas dibujado, para que la torre sepa qué está pidiendo. */
  function htmlRecorrido(c) {
    const partida = c.casillas[0] - { '⬆️': -4, '⬇️': 4, '⬅️': -1, '➡️': 1 }[c.flechas[0]];
    return `<div class="pg-recorrido">${Array.from({ length: 16 }, (_, i) =>
      `<span class="${c.casillas.includes(i) ? 'on' : ''}">${i === partida ? '🐧' : ''}${ordenEn(c.casillas, i)}</span>`).join('')}</div>`;
  }

  /** La instrucción que ve la torre. */
  function htmlCarta(c, num, carrera) {
    let cuerpo, ayuda;
    if (c.tipo === 'boton') {
      cuerpo = `<div class="pg-boton-carta ${c.m === 'glifos' ? 'pg-glifo' : ''}">${DIBUJOS[c.m](c.dibujo)}</div>`;
      ayuda = '👆 Que <b>aprieten este botón</b>. Ojo: hay varios parecidos.';
    } else if (c.tipo === 'ficha') {
      cuerpo = `<div class="pg-lamina">${htmlModulo(c.m, { est: { [c.m]: c.meta } }, false)}</div>`;
      ayuda = '🎛️ Que dejen las piezas <b>exactamente así</b> y aprieten <b>OK</b>.';
    } else if (c.tipo === 'secuencia') {
      cuerpo = `<div class="pg-flechas">${c.flechas.map(f => `<span>${f}</span>`).join('')}</div>${htmlRecorrido(c)}`;
      ayuda = '🚦 Tablero de luces de colores. Parten del 🐧 sin apretarlo y aprietan <b>una luz por cada flecha</b>, en el orden de los números. Al final, <b>OK</b>.';
    } else if (c.tipo === 'coordenadas') {
      cuerpo = `<div class="pg-flechas pg-coord">${c.casillas.map(i => `<span>${'ABCD'[i % 4]}${Math.floor(i / 4) + 1}</span>`).join('')}</div>`;
      ayuda = '📍 En el tablero de luces: que aprieten estas coordenadas <b>en orden</b> y después <b>OK</b>.';
    } else {
      cuerpo = `<div class="pg-palabra">${esc(c.palabra)}</div>`;
      ayuda = '🔤 Lee la palabra <b>sin deletrearla</b>. Que la escriban y aprieten <b>OK</b>.';
    }
    return `<div class="pg-carta">
      <div class="pg-carta-top"><b>Instrucción ${num + 1} de ${CARTAS}</b>${c.reloj && !carrera ? '<span title="Al completarla ganan una ficha de tiempo">⏳ +1</span>' : ''}</div>
      ${cuerpo}<p>${ayuda}</p></div>`;
  }

  const PAGINAS = {
    perilla: ['🧭', 'Perilla'], interruptores: ['💡', 'Interruptores'], clavijas: ['📌', 'Clavijas'], palanca: ['🕹️', 'Palanca'],
    deslizadores: ['🎚️', 'Deslizadores'], manivelas: ['🔄', 'Flechas'], radio: ['📻', 'Radio'], pesca: ['🎣', 'Animales'],
    ventanillas: ['🪟', 'Ventanillas'], pinguinos: ['🐧', 'Pingüinos'], glifos: ['🔣', 'Símbolos'], peces: ['🐟', 'Peces'],
    colores: ['🚦', 'Luces'], palabra: ['🔤', 'Letras']
  };
  const htmlPista = (tipo, d) => (tipo === 'placa' ? `<b class="pg-placa">${esc(d)}</b>`
    : `<span class="pg-dibujo pg-d-${tipo}">${DIBUJOS[tipo](d)}</span>`);

  function htmlSolucion(m, x, plan) {
    if (PADS.includes(m)) return `<span class="pg-dibujo grande pg-d-${m}">${DIBUJOS[m](plan.pads[m][x.i])}</span>`;
    if (x.meta) return `<div class="pg-lamina">${htmlModulo(m, { est: { [m]: x.meta } }, false)}</div>`;
    if (x.flechas) return htmlRecorrido(x);
    if (x.casillas) return `<b class="pg-sol-texto">${x.casillas.map(i => 'ABCD'[i % 4] + (Math.floor(i / 4) + 1)).join(' ')}</b>`;
    return `<b class="pg-sol-texto">${esc(x.palabra)}</b>`;
  }

  /** El manual de la torre: índice de módulos y la página abierta. */
  function htmlManual(codigo, pagina) {
    const plan = planDe(codigo);
    const g = plan.paginas[pagina];
    const como = !g ? '' : PADS.includes(pagina) ? 'Que aprieten <b>este botón</b>.'
      : pagina === 'colores' ? (g.entradas[0].flechas ? 'Desde el 🐧, que aprieten las luces <b>en este orden</b> y OK.' : 'Que aprieten estas coordenadas <b>en orden</b> y OK.')
        : pagina === 'palabra' ? 'Que escriban la palabra y OK. <b>Sin deletrear.</b>' : 'Que lo dejen <b>así</b> y OK.';
    return `<div class="pg-manual">
      <div class="pg-indice">${Object.keys(PAGINAS).map(m => `<button type="button" data-acc="pagina" data-p="${m}" class="${m === pagina ? 'on' : ''}"><span>${PAGINAS[m][0]}</span>${PAGINAS[m][1]}</button>`).join('')}</div>
      ${g ? `<div class="pg-carta"><div class="pg-carta-top"><b>${PAGINAS[pagina].join(' ')}</b></div>
          <p><b>¿Qué pista tiene su módulo?</b> ${como}</p>
          <div class="pg-entradas">${g.entradas.map(x => `<div class="pg-entrada"><small>Si la pista es</small>${htmlPista(g.tipo, x.pista)}<i>⬇</i>${htmlSolucion(pagina, x, plan)}</div>`).join('')}</div></div>`
        : '<p class="ayuda centrado">📖 Pregunta <b>qué tiene el módulo</b> y abre su página. Después pregunta <b>qué pista muestra</b> y busca la respuesta.</p>'}</div>`;
  }

  /** Lo último que pasó en el vuelo, para que la torre no quede perdida. */
  function htmlAviso(tipo, carrera, manual) {
    if (tipo === 'mal' && manual) return '<p class="aviso"><span>❌ <b>¡Se equivocaron!</b> Se congeló ese módulo: que rompan el hielo y revisen la pista de nuevo.</span></p>';
    if (tipo === 'mal') return '<p class="aviso"><span>❌ <b>¡Se equivocaron!</b> Sigue siendo esta instrucción, y la secuencia o palabra parte de cero. ' + (carrera ? 'Cada error congela más.' : 'Otro error y se acaba el vuelo.') + '</span></p>';
    if (tipo === 'ficha') return '<p class="aviso">⏳ Se gastó una ficha: el reloj partió de nuevo.</p>';
    return '';
  }

  function pintarReloj(raiz, fin, total, suena) {
    const r = raiz.querySelector('[data-reloj]');
    if (!r || fin == null) return;
    const ms = Math.max(0, fin - Date.now());
    const seg = Math.ceil(ms / 1000);
    raiz.querySelector('[data-barra]').style.width = Math.min(100, ms / (total * 10)) + '%';
    if (r.textContent === String(seg)) return;
    r.textContent = seg;
    r.classList.toggle('pg-apurado', seg <= 10);
    if (seg <= 5 && seg > 0 && suena) App.sonido.tick();
  }

  function sonar(tipo, app) {
    if (tipo === 'bien' || tipo === 'despegue') app.sonido.ok();
    if (tipo === 'mal') { app.sonido.error(); vibrar([120, 60, 120]); }
    if (tipo === 'ficha') app.sonido.pase();
    if (tipo === 'caida') { app.sonido.fin(); vibrar(300); }
    if (tipo === 'aterrizaje' || tipo === 'final') app.sonido.victoria();
  }

  // =====================================================================
  //  ENLACE entre el panel de un solo aparato y el celular de la torre
  // =====================================================================
  const canal = codigo => 'pg-' + codigo;

  /** Lado del panel: un canal por vuelo, con el mismo código que escribe la torre. */
  function abrirEnlace(codigo) {
    const torres = new Set();
    let cerrado = false, clave = null, msg = null;
    const red = App.red.anfitrion(canal(codigo), {
      alEntrar(id) { torres.add(id); mandar(id); if (!cerrado) sala.pintar(); },
      alSalir(id) { torres.delete(id); if (!cerrado) sala.pintar(); }
    });
    function mandar(id) {
      if (msg) red.enviarA(id, Object.assign({}, msg, { restante: msg.fin == null ? null : msg.fin - Date.now() }));
    }
    return {
      codigo,
      torres: () => torres.size,
      estado(v) {
        const nueva = [v.fase, (v.evento || {}).n].join();
        if (nueva === clave) return; // mover piezas no cambia nada para la torre
        clave = nueva;
        msg = {
          t: 'torre', fase: v.fase, evento: v.evento, fin: v.fase === 'vuelo' ? v.fin : null, seg: v.seg,
          vuelo: v.vuelo || null, resultado: v.resultado
        };
        torres.forEach(mandar);
      },
      /** Empezó otro vuelo: se avisa el código nuevo y se cierra cuando el mensaje ya salió. */
      despedir(sig) {
        cerrado = true;
        msg = { t: 'torre', sig };
        torres.forEach(mandar);
        setTimeout(() => red.cerrar(), 3000);
      },
      cerrar() { cerrado = true; red.cerrar(); }
    };
  }

  function enlazar(v, ses) {
    if (!v.local || !v.codigoVuelo || !App.red.disponible()) return;
    if (!ses.red || ses.red.codigo !== v.codigoVuelo) {
      if (ses.red) ses.red.despedir(v.codigoVuelo);
      ses.red = abrirEnlace(v.codigoVuelo); // la sala lo cierra al salir
    }
    ses.red.estado(v);
  }

  // =====================================================================
  //  ARRASTRAR piezas (además de tocarlas)
  // =====================================================================
  const ARRASTRA = ['perilla', 'palanca', 'deslizadores', 'clavijas', 'interruptores', 'manivelas'];
  const conArrastre = new WeakSet();

  function activarArrastre(raiz, ses) {
    if (conArrastre.has(raiz)) return;
    conArrastre.add(raiz);
    let d = null, recien = 0;
    const centro = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

    /** Valor que corresponde a la posición del dedo. El módulo se redibuja al moverse: se busca de nuevo cada vez. */
    function valorEn(x, y) {
      if (d.m === 'interruptores') return y < d.y - 10 ? 1 : y > d.y + 10 ? 0 : null;
      if (Math.hypot(x - d.x, y - d.y) < 8) return null;
      if (d.m === 'manivelas') return (Math.round(Math.atan2(x - d.c[0], d.c[1] - y) / (Math.PI / 2)) + 4) % 4;
      let mejor = null, dist = Infinity;
      raiz.querySelectorAll(`button.pg-b[data-m="${d.m}"]`).forEach(b => {
        if (d.m !== 'clavijas' && Number(b.dataset.i) !== d.i) return;
        const [cx, cy] = centro(b);
        const l = Math.hypot(x - cx, y - cy);
        if (l < dist) { dist = l; mejor = Number(b.dataset.v); }
      });
      return mejor;
    }

    raiz.addEventListener('pointerdown', e => {
      const b = e.target.closest('button.pg-b');
      if (d || !b || !ARRASTRA.includes(b.dataset.m)) return;
      const m = b.dataset.m;
      const est = ses.v.panel.est[m];
      const i = m === 'clavijas' ? est.indexOf(Number(b.dataset.v)) : Number(b.dataset.i);
      if (i < 0) return; // hoyo vacío: no hay pieza que arrastrar
      d = { id: e.pointerId, m, i, x: e.clientX, y: e.clientY, c: centro(b), ultimo: est[i], movio: false };
    });
    raiz.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return;
      if (!ses.v.panel || ses.v.panel.hielo[d.m] > 0) { d = null; return; }
      const v = valorEn(e.clientX, e.clientY);
      if (v == null || v === d.ultimo) return;
      if (!d.movio) { d.movio = true; raiz.setPointerCapture(e.pointerId); }
      d.ultimo = v;
      // Se mueve al tiro en esta pantalla, sin esperar la respuesta del anfitrión
      const est = ses.v.panel.est[d.m].slice();
      const otra = d.m === 'clavijas' ? est.indexOf(v) : -1;
      if (otra >= 0) est[otra] = est[d.i];
      est[d.i] = v;
      ses.v.panel.est = Object.assign({}, ses.v.panel.est, { [d.m]: est });
      sala.pintar();
      sala.hacer({ a: 'tocar', m: d.m, i: d.i, v });
    });
    const soltar = e => {
      if (!d || e.pointerId !== d.id) return;
      if (d.movio) recien = Date.now();
      d = null;
    };
    document.addEventListener('pointerup', soltar);
    document.addEventListener('pointercancel', soltar);
    // El clic que algunos navegadores mandan al soltar no debe contar como otro toque
    raiz.addEventListener('click', e => {
      if (Date.now() - recien < 60 && e.target.closest('.pg-mod')) e.stopImmediatePropagation();
    }, true);
  }

  // =====================================================================
  //  PANTALLAS
  // =====================================================================
  const htmlMarcador = v => `<div class="mini-marcador">${v.equipos.map((e, i) => `
    <div class="mm-item ${i === v.turno && v.fase !== 'final' ? 'actual' : ''}" style="--c:${e.color}"><span>${esc(e.nombre)}</span><b>${e.puntos}</b></div>`).join('')}</div>`;
  const htmlRonda = v => `<div class="ronda-tag">${v.cfg.modo === 'coop' ? `Vuelo ${v.ronda} de ${v.rondas}` : v.cfg.modo === 'carrera' ? `Carrera ${v.ronda} · a ${META_CARRERA} ganadas` : `Ronda ${v.ronda} · a ${metaDe(v.cfg)} puntos`} · ${NIVELES[v.cfg.nivel].nombre}</div>`;

  const htmlRol = v => (v.rol === 'torre'
    ? v.cfg.estilo === 'manual'
      ? '🗼 <b>¡Eres la torre de control!</b><br>Tienes el manual. La cabina te describe su módulo y la <b>pista</b> que muestra: busca la página y diles qué hacer.'
      : '🗼 <b>¡Eres la torre de control!</b><br>Vas a ver las instrucciones. Descríbelas con palabras, sin mostrar tu pantalla.'
    : v.cfg.estilo === 'manual'
      ? `🐧 <b>Estás en la cabina.</b><br>${v.cfg.panel === 'repartido' && v.gente > 2 ? 'Tendrás <b>tus propios módulos</b>. ' : ''}Cada módulo muestra una <b>pista</b>: descríbesela a <b>${esc(v.torreNombre)}</b>, que tiene el manual. Pueden resolverlos en cualquier orden.`
    : `🐧 <b>Estás en la cabina.</b><br>${v.cfg.panel === 'repartido' && v.gente > 2
      ? `El panel se reparte: verás <b>solo tus módulos</b>. Escucha a <b>${esc(v.torreNombre)}</b> y actúa cuando te toque a ti.`
      : `Vas a ver el panel. Escucha a <b>${esc(v.torreNombre)}</b> y mueve los controles.`}`);

  function htmlPreviaCarrera(v) {
    const e = v.equipos[v.turno];
    const listos = v.listos.filter(Boolean).length;
    return `<div data-z="previa" class="sj-zona">${htmlRonda(v)}
      <div class="turno-de" style="--c:${e.color}"><small>Tu equipo</small><strong>${esc(e.nombre)}</strong></div>
      ${v.gente < 2 ? '<p class="aviso">Tu equipo necesita al menos 2 personas conectadas para correr.</p>'
        : `<div class="rol-caja ${v.rol === 'torre' ? 'rol-describe' : ''}">${htmlRol(v)}</div>
           <button type="button" class="btn btn-sec btn-chico centrar" data-acc="torre">🔁 Que otra persona sea la torre</button>`}
      <p class="ayuda centrado">🏁 Despegan todos a la vez. <b>Gana el primer equipo que ${v.cfg.estilo === 'manual' ? 'resuelva todos sus módulos' : `complete las ${CARTAS} instrucciones`}.</b></p>
      <ul class="pg-parrilla">${v.equipos.map((x, i) => `<li style="--c:${x.color}"><b>${esc(x.nombre)}</b><span>${v.listos[i] ? '🗼 ' + esc(v.torres[i]) : 'no corre: falta gente'}</span></li>`).join('')}</ul>
      ${v.esHost ? `<button type="button" class="btn btn-primario btn-gigante" data-acc="despegar" ${listos < 2 ? 'disabled' : ''}>🏁 ¡Despegan todos!</button>`
        : `<p class="ayuda centrado">⏳ ${esc(v.anfitrion)} da la partida…</p>`}
      ${htmlMarcador(v)}</div>`;
  }

  const htmlProgreso = (v, cartas, total) => `<div class="pg-carrera">${v.equipos.map((e, i) => (cartas[i] == null || cartas[i] < 0 ? '' : `
    <div style="--c:${e.color}" title="${esc(e.nombre)}"><i style="width:${cartas[i] / total * 100}%"></i><span>${i === v.eq ? '👉 ' : ''}${esc(e.nombre)}</span><b>${cartas[i]}/${total}</b></div>`)).join('')}</div>`;

  function htmlResumenCarrera(v) {
    const r = v.resultado;
    const gano = r.ganadores.includes(v.eq);
    const nombres = r.ganadores.map(i => esc(v.equipos[i].nombre)).join(' y ');
    const color = v.equipos[r.ganadores.length ? r.ganadores[0] : v.turno].color;
    return `<div data-z="resumen" class="sj-zona">${htmlRonda(v)}
      <div class="turno-de" style="--c:${color}"><div class="overlay-emoji">${!r.ganadores.length ? '⏰' : gano ? '🏆' : '🥈'}</div>
        <strong>${!r.ganadores.length ? 'No ganó nadie' : r.ganadores.length > 1 ? 'Empate: ' + nombres : '¡Ganó ' + nombres + '!'}</strong>
        <p>${r.motivo === 'completo' ? 'Aterrizó primero.' : 'Se acabó el tiempo: cuenta quien llevaba más avanzado.'}</p></div>
      ${htmlProgreso(v, r.cartas, r.total)}<h3 class="subtitulo">Carreras ganadas</h3>${htmlMarcador(v)}
      ${v.esHost ? '<button type="button" class="btn btn-primario btn-grande" data-acc="siguiente">Siguiente ▶</button>' : `<p class="ayuda centrado">⏳ Esperando a ${esc(v.anfitrion)}…</p>`}</div>`;
  }

  function htmlPrevia(v, ses) {
    if (v.cfg.modo === 'carrera') return htmlPreviaCarrera(v);
    const e = v.equipos[v.turno];
    let cuerpo;
    if (v.local) {
      const link = linkA('juego/' + ID + '/torre/' + v.codigoVuelo);
      cuerpo = `
        <section class="card sala-codigo">
          <small>Código para la torre de control</small>
          <div class="codigo-grande">${v.codigoVuelo}</div>
          ${location.protocol === 'file:' ? '' : `<div class="qr pg-qr">${qrSvg(link)}</div>`}
          <p class="ayuda">🗼 Quien sea la torre escanea el QR, o abre <b>este juego en su celular → Soy la torre</b> y escribe el código.
            Los demás se quedan mirando este panel.</p>
          <p class="ayuda">${ses.red && ses.red.torres()
            ? '🟢 <b>Torre conectada.</b> Al despegar verá la instrucción sola.'
            : '⚪ Torre sin conectar. Sin internet se puede jugar igual: la torre avanza a mano.'}</p>
        </section>
        <button type="button" class="btn btn-primario btn-gigante" data-acc="despegar">🛫 ¡Despegar!</button>`;
    } else {
      const corto = v.gente < 2;
      cuerpo = `
        <div class="rol-caja ${v.rol === 'torre' ? 'rol-describe' : ''}">${v.rol !== 'publico' ? htmlRol(v)
            : `👀 <b>Vuela ${esc(e.nombre)}.</b><br>Tú ves las instrucciones y el panel: vigila que no hagan trampa y no soples.`}</div>
        ${corto ? '<p class="aviso">Este equipo necesita al menos 2 personas conectadas.</p>' : ''}
        ${v.rol !== 'publico' ? `<button type="button" class="btn btn-primario btn-gigante" data-acc="despegar" ${corto ? 'disabled' : ''}>🛫 ¡Despegar!</button>` : ''}
        ${v.rol !== 'publico' || v.esHost ? '<button type="button" class="btn btn-sec btn-chico centrar" data-acc="torre">🔁 Que otra persona sea la torre</button>' : ''}
        ${v.esHost ? '<button type="button" class="btn btn-sec btn-chico centrar" data-acc="saltar">⏭️ Saltar este vuelo</button>' : ''}`;
    }
    return `<div data-z="previa" class="sj-zona">${htmlRonda(v)}
      <div class="turno-de" style="--c:${e.color}"><small>Al avión</small><strong>${esc(e.nombre)}</strong></div>
      ${cuerpo}${v.cfg.modo === 'coop' ? `<p class="ayuda centrado">Puntos: <b>${e.puntos}</b></p>` : htmlMarcador(v)}</div>`;
  }

  function htmlVuelo(v, ses) {
    const e = v.equipos[v.turno];
    const carrera = v.cfg.modo === 'carrera';
    if (!v.vuelo) {
      return `<div data-z="fuera" class="sj-zona pg-vuelo" style="--c:${e.color}"><div class="reloj" data-reloj>–</div><div class="barra-tiempo"><div data-barra></div></div>
        <p class="aviso">Tu equipo no alcanzó a correr esta vez. Entran en la próxima.</p>${htmlProgreso(v, v.progreso || [], v.total)}</div>`;
    }
    const x = v.vuelo;
    const p = v.panel;
    const toca = v.rol === 'cabina';
    return `<div class="pg-vuelo ${toca ? 'pg-cabina' : ''}" style="--c:${e.color}">
      <div class="pg-top">
        <div class="pg-top-fila">
          <button type="button" class="btn-icono" data-ir="#/" aria-label="Salir">✕</button>
          <div class="reloj" data-reloj>–</div>
          <div data-z="estado" class="pg-estado">
            <span title="${v.manual ? 'Módulos resueltos' : 'Instrucción'}">${v.manual ? '🧩 ' + x.carta : '📋 ' + (x.carta + 1)}/${x.total}</span>
            ${carrera || v.manual ? '' : `<span title="Fichas de tiempo">⏳ ${x.fichas}</span>`}
            <span title="Errores">${x.errores ? '❌' : '✅'} ${x.errores}${carrera ? '' : '/' + x.max}</span>
          </div>
        </div>
        <div class="barra-tiempo"><div data-barra></div></div>
        ${carrera ? `<div data-z="carrera">${htmlProgreso(v, v.progreso, v.total)}</div>` : ''}
      </div>
      ${v.carta ? `<div data-z="carta" class="sj-zona">${v.rol === 'torre' ? htmlAviso((v.evento || {}).tipo, carrera) : ''}${htmlCarta(v.carta, x.carta, carrera)}</div>` : ''}
      ${v.manual && !toca ? `<div data-z="manual" class="sj-zona">${v.rol === 'torre' ? htmlAviso((v.evento || {}).tipo, carrera, true) : ''}${htmlManual(v.codigoVuelo, ses.ui.pagina)}</div>` : ''}
      ${v.rol === 'torre' && !v.manual ? '<p class="ayuda centrado">🤫 No muestres la pantalla ni digas en qué parte del panel está el módulo.</p>' : ''}
      ${v.reparto ? `<p class="ayuda centrado">🧩 ${v.reparto.mios
        ? `Tienes <b>${v.reparto.mios} de ${v.reparto.total}</b> módulos; el resto lo ven los demás.`
        : 'Llegaste con el panel ya repartido: te tocan módulos en el próximo vuelo.'}</p>` : ''}
      ${p ? `<div class="pg-panel ${toca ? '' : 'mirar'}">${p.orden.map(m => `
        <div class="pg-mod pg-mod-${m}" data-z="m-${m}">${v.manual ? `<div class="pg-pista"><small>PISTA</small>${htmlPista(p.pistas[m].tipo, p.pistas[m].d)}</div>` : ''}${htmlModulo(m, p, toca, ses.ui.clavija)}
          ${p.hielo[m] > 0 ? `<button type="button" class="pg-hielo" data-acc="tocar" data-m="${m}" data-i="0" data-v="0" ${toca ? '' : 'disabled'}>🧊<b>¡Rompe el hielo!</b><small>${p.hielo[m]} toques</small></button>` : ''}
          ${v.manual && toca && !PADS.includes(m) ? `<button type="button" class="pg-ok-mod" data-acc="tocar" data-m="${m}" data-i="0" data-v="ok">OK ✔</button>` : ''}
          ${v.manual && p.listos[m] ? '<div class="pg-listo">✅<b>Listo</b></div>' : ''}
        </div>`).join('')}</div>` : ''}
      ${toca && !v.manual && p.orden.length ? '<button type="button" class="pg-ok" data-acc="tocar" data-m="ok" data-i="0" data-v="0">OK ✔</button>' : ''}
    </div>`;
  }

  const MOTIVO = {
    completo: ['🛬', '¡Aterrizaje perfecto!', 'Completaron las 5 instrucciones.'],
    tiempo: ['⏰', '¡Se acabó el tiempo!', 'El avión tuvo que aterrizar donde pudo.'],
    errores: ['💥', '¡Segundo error!', 'La torre perdió la señal.']
  };
  const motivoDe = r => (!r.manual ? MOTIVO[r.motivo]
    : r.motivo === 'completo' ? ['🛬', '¡Aterrizaje perfecto!', `Resolvieron los ${r.total} módulos.`]
      : r.motivo === 'errores' ? ['💥', '¡Tercer error!', 'El avión no aguantó más.'] : MOTIVO.tiempo);
  function htmlResumen(v) {
    if (v.cfg.modo === 'carrera') return htmlResumenCarrera(v);
    const e = v.equipos[v.turno];
    const r = v.resultado;
    const [ic, tit, txt] = motivoDe(r);
    const puede = v.local || v.esHost || v.rol !== 'publico';
    return `<div data-z="resumen" class="sj-zona">${htmlRonda(v)}
      <div class="turno-de" style="--c:${e.color}"><div class="overlay-emoji">${ic}</div><strong>${tit}</strong><p>${txt}</p></div>
      <div class="resumen-cabeza" style="--c:${e.color}"><span>${esc(e.nombre)}<br><small>${r.manual ? `${r.cartas} de ${r.total} módulos` : r.cartas + ' instrucciones'}${r.extra ? ` + ${r.extra} ${r.manual ? 'por tiempo' : '⏳'} de sobra` : ''}</small></span><b>+${r.puntos}</b></div>
      ${htmlMarcador(v)}
      ${puede ? '<button type="button" class="btn btn-primario btn-grande" data-acc="siguiente">Siguiente ▶</button>' : '<p class="ayuda centrado">⏳ Esperando el próximo vuelo…</p>'}</div>`;
  }

  function htmlFinal(v) {
    const botones = `${v.esHost ? '<button type="button" class="btn btn-primario btn-grande" data-acc="otraPartida">🔁 Otra partida</button>' : ''}
      <button type="button" class="btn btn-sec" data-ir="#/">🏠 Menú</button>`;
    if (v.cfg.modo === 'coop') {
      const pts = v.equipos[0].puntos;
      const [, ic, tit, txt] = RANGOS.find(r => (v.cfg.estilo === 'manual' ? pts / (v.equipos[0].max || 1) * 5 : pts / v.rondas) >= r[0]);
      return `<div class="final"><div class="final-emoji">${ic}</div><h2>${tit}</h2><p class="ayuda">${txt}</p>
        <div class="resumen-cabeza" style="--c:${v.equipos[0].color}"><span>${v.rondas} vuelos</span><b>${pts} pts</b></div>${botones}</div>`;
    }
    const rk = v.equipos.slice().sort((a, b) => b.puntos - a.puntos);
    const gan = rk.filter(e => e.puntos === rk[0].puntos);
    return `<div class="final"><div class="final-emoji">🏆</div><h2>${gan.length > 1 ? 'Empate' : '¡Gana ' + esc(gan[0].nombre) + '!'}</h2>
      <ul class="ranking">${rk.map((e, i) => `<li style="--c:${e.color}"><span class="rk-pos">${['🥇', '🥈', '🥉'][i] || i + 1}</span><span class="rk-nombre">${esc(e.nombre)}</span><b class="rk-pts">${e.puntos}</b></li>`).join('')}</ul>${botones}</div>`;
  }

  const sala = App.crearSalaJuego({
    id: ID, nombre: NOMBRE, icono: '🐧', min: 2,
    nuevo, empezar, accion, vista, tick,
    jugadorNuevo(s) {
      const n = s.equipos.map((_, i) => s.jugadores.filter(j => j.eq === i).length);
      return { eq: n.indexOf(Math.min(...n)) };
    },
    reiniciar(s) { if (s.jugadores.length) { s.cfg = cargarConfig(); s.equipos = equiposDe(s.cfg); s.jugadores.forEach((j, i) => { j.eq = i % s.equipos.length; }); } },
    faltaPara(v) {
      if (v.cfg.modo === 'coop') return null;
      const mal = v.equipos.find((e, i) => v.jugadores.filter((j, n) => j.conectado && v.eqs[n] === i).length < 2);
      return mal ? `${mal.nombre} necesita al menos 2 personas conectadas.` : null;
    },
    htmlSala(v) {
      const res = `<p class="ayuda">⚙️ Nivel <b>${NIVELES[v.cfg.nivel].nombre}</b> · ${v.cfg.estilo === 'manual' ? 'con manual 📖' : 'rápido ⚡'} · ${{ coop: 'todos juntos 🤝', equipos: 'por turnos ⚔️', carrera: 'carrera 🏁' }[v.cfg.modo]} · panel ${v.cfg.panel === 'repartido' ? 'repartido 🧩' : 'compartido'}</p>`;
      if (v.cfg.modo === 'coop') return res;
      return res + `<div class="pg-equipos">${v.equipos.map((e, i) => `
        <button type="button" class="pg-equipo ${v.eq === i ? 'on' : ''}" data-acc="equipo" data-e="${i}" style="--c:${e.color}">
          <b>${esc(e.nombre)}</b><small>${v.jugadores.filter((_, n) => v.eqs[n] === i).map(j => esc(j.nombre)).join(', ') || 'vacía'}</small></button>`).join('')}</div>
        <p class="ayuda centrado">Toca una aerolínea para cambiarte.</p>`;
    },
    completa: v => v.fase === 'vuelo',
    firma: v => [v.rol, v.ronda, v.turno].join(),
    html: (v, ses) => ({ previa: htmlPrevia, vuelo: htmlVuelo, resumen: htmlResumen, final: htmlFinal })[v.fase](v, ses),
    reloj: (raiz, v, ses) => pintarReloj(raiz, v.fin, v.seg, ses.v.fase === 'vuelo'),
    alEvento: (tipo, v, app) => sonar(tipo, app),
    alPintar(raiz, v, ses) { enlazar(v, ses); activarArrastre(raiz, ses); },
    clic(acc, d, v, ses) {
      if (acc === 'pagina') { ses.ui.pagina = d.p; sala.pintar(); return true; }
      if (acc !== 'clavija') return false;
      ses.ui.clavija = Number(d.i);
      sala.pintar();
      return true;
    },
    registrar(s, app) {
      const max = Math.max(...s.equipos.map(e => e.puntos));
      app.registrarPartida(ID, NOMBRE, s.equipos.map(e => ({ id: e.id, nombre: e.nombre, color: e.color, puntos: e.puntos })),
        s.equipos.filter(e => e.puntos === max).map(e => e.id));
    }
  });

  // ---------- Torre de control sin sala (con código) ----------
  function pantallaTorre(app, codigo) {
    codigo = String(codigo || '').toUpperCase();
    if (!codigoValido(codigo)) {
      app.render(`<section class="card entrar-sala"><h2>🗼 Torre de control</h2>
        <form id="f" class="form-sala"><label>Código que aparece en el panel
          <input class="input input-codigo" id="c" maxlength="4" autocomplete="off" autocapitalize="characters" value="${esc(codigo)}"></label>
          ${codigo ? '<p class="aviso">Ese código no es válido. Revísalo.</p>' : ''}
          <button class="btn btn-primario btn-grande">Entrar ▶</button></form></section>`, raiz => {
        const i = raiz.querySelector('#c');
        i.focus();
        raiz.querySelector('#f').addEventListener('submit', e => { e.preventDefault(); if (i.value.trim()) app.ir('#/juego/' + ID + '/torre/' + i.value.trim().toUpperCase()); });
      });
      return;
    }
    const plan = planDe(codigo);
    let n = -1;          // instrucción que se muestra; sin conexión la mueve la torre a mano
    let panel = null;    // último aviso del panel
    let pagina = null;   // página abierta del manual
    let conectado = false, sig = null, raiz = null, con = null;

    const cartaHtml = () => {
      const c = plan.cartas[n];
      return htmlCarta(Object.assign({}, c, { dibujo: c.tipo === 'boton' ? plan.pads[c.m][c.i] : null }), n);
    };
    const otroCodigo = `<button type="button" class="btn btn-sec btn-chico centrar" data-ir="#/juego/${ID}/torre">🔢 Escribir otro código</button>`;

    function htmlTerminado() {
      const r = panel.resultado;
      const [ic, tit, txt] = r ? motivoDe(r) : ['🛬', 'Vuelo terminado', ''];
      return `<div class="turno-de" style="--c:#3fa7ff"><div class="overlay-emoji">${ic}</div><strong>${tit}</strong><p>${txt}</p>${r ? `<p><b>+${r.puntos}</b> puntos</p>` : ''}</div>
        ${sig ? `<div class="rol-caja">🐧 <b>Ya viene el próximo vuelo.</b><br>La torre va rotando: que otra persona escanee el código del panel.</div>
            <button type="button" class="btn btn-sec" data-ir="#/juego/${ID}/torre/${sig}">🗼 Este celular sigue siendo la torre</button>`
          : panel.fase === 'final' ? '<p class="ayuda centrado">🏁 Se acabó la partida. El resultado está en el panel.</p>'
            : '<p class="ayuda centrado">⏳ Esperando el próximo vuelo…</p>'}${otroCodigo}`;
    }
    function htmlConectado() {
      if (panel.fase === 'previa') {
        return `<div class="rol-caja rol-describe"><b>Eres la torre de control.</b><br>🟢 Conectado al panel: ${plan.paginas ? 'el manual se abre solo' : 'la primera instrucción aparece sola'} cuando aprieten <b>¡Despegar!</b> No muestres tu pantalla.</div>`;
      }
      const x = panel.vuelo;
      return `<div class="pg-top-fila"><div class="reloj" data-reloj>–</div><div class="pg-estado">
          ${plan.paginas ? `<span title="Módulos resueltos">🧩 ${x.carta}/${x.total}</span>` : `<span title="Fichas de tiempo">⏳ ${x.fichas}</span>`}<span title="Errores">${x.errores ? '❌' : '✅'} ${x.errores}/${x.max}</span></div></div>
        <div class="barra-tiempo"><div data-barra></div></div>
        ${htmlAviso((panel.evento || {}).tipo, false, !!plan.paginas)}${plan.paginas ? htmlManual(codigo, pagina)
          : cartaHtml() + '<p class="ayuda centrado">🟢 Cambia sola cuando la cabina acierta.</p>'}`;
    }
    function htmlAMano() {
      const estado = App.red.disponible() ? '<p class="ayuda centrado">⚪ Buscando el panel… ' + (plan.paginas ? 'Sin internet se juega igual, pero no verás el reloj.' : 'Si no hay internet, avanza a mano.') + '</p>' : '';
      if (n < 0) {
        return `<div class="rol-caja rol-describe"><b>Eres la torre de control.</b><br>Si no alcanza a conectarse, toca el botón justo cuando el panel despegue. No muestres tu pantalla.</div>
          ${estado}<button type="button" class="btn btn-primario btn-gigante" data-n="1">${plan.paginas ? '📖 Abrir el manual' : '👀 Ver instrucción 1'}</button>${otroCodigo}`;
      }
      if (plan.paginas) return htmlManual(codigo, pagina) + estado + otroCodigo;
      if (n >= CARTAS) return `<div class="turno-de" style="--c:#3fa7ff"><div class="overlay-emoji">🛬</div><strong>¡Eran todas!</strong></div>${otroCodigo}`;
      return `${cartaHtml()}
        <button type="button" class="btn btn-primario btn-gigante" data-n="1">✅ Lista, la siguiente</button>
        <p class="ayuda centrado">Pasa a la siguiente solo cuando el panel la marque como correcta.</p>${estado}
        ${n > 0 ? '<button type="button" class="btn btn-sec btn-chico centrar" data-n="-1">↩️ Volver a la anterior</button>' : ''}`;
    }

    const pintar = () => {
      const terminado = panel && (sig || panel.fase === 'resumen' || panel.fase === 'final');
      app.render(`<div class="sj sj-pinguinos pg-torre"><div class="ronda-tag">🗼 Vuelo ${codigo} · ${NIVELES[plan.nivel].nombre}</div>
        ${terminado ? htmlTerminado() : conectado && panel ? htmlConectado() : htmlAMano()}</div>`, r => {
        raiz = r;
        r.querySelectorAll('[data-n]').forEach(b => b.addEventListener('click', () => { n += Number(b.dataset.n); pintar(); }));
        r.querySelectorAll('[data-acc=pagina]').forEach(b => b.addEventListener('click', () => { pagina = b.dataset.p; pintar(); }));
      });
      reloj();
    };
    const reloj = () => { if (raiz && conectado && panel) pintarReloj(raiz, panel.fin, panel.seg, panel.fase === 'vuelo'); };

    const liberar = App.util.mantenerPantalla();
    const intervalo = setInterval(reloj, 200);
    app.alSalir(() => { clearInterval(intervalo); if (con) con.cerrar(); if (liberar) liberar(); });
    document.addEventListener('pointerdown', () => app.sonido.desbloquear(), { once: true });
    pintar();

    if (!App.red.disponible()) return;
    con = App.red.invitado(canal(codigo), { id: App.red.miId(), nombre: 'Torre' }, {
      alConexion(ok) {
        if (ok === conectado) return; // los reintentos no redibujan
        conectado = ok;
        if (!ok) pintar(); // al conectar se dibuja con el primer aviso del panel
      },
      alMensaje(m) {
        if (m.t !== 'torre') return;
        if (m.sig) {
          sig = m.sig;
          panel = panel || { fase: 'resumen' };
          con.cerrar();
          return pintar();
        }
        const antes = panel && panel.evento ? panel.evento.n : null;
        panel = m;
        panel.fin = m.restante == null ? null : Date.now() + m.restante;
        n = m.fase === 'vuelo' ? m.vuelo.carta : n;
        pintar();
        if (m.evento && antes !== null && antes !== m.evento.n) sonar(m.evento.tipo, app);
      }
    });
  }

  // ---------- Ajustes ----------
  function pantallaConfig(app) {
    const cfg = cargarConfig();
    const pend = sala.guardadaLocal();
    app.render(`<div class="sj sj-pinguinos">
      ${pend ? '<div class="aviso">Tienes una partida a medias.<button type="button" class="btn btn-chico btn-sec" id="seguir">Continuar</button></div>' : ''}
      <section class="card reglas"><h2>🐧 ${NOMBRE}</h2>
        <p>La <b>torre</b> sabe qué hacer, la <b>cabina</b> tiene los controles. ¡A hablar claro antes de que se acabe el tiempo!</p>
        <button type="button" class="link" id="reglas">📖 Ver reglas</button></section>
      <h3 class="subtitulo">Estilo</h3>
      ${segmentos('estilo', [['manual', '📖 Con manual'], ['rapido', '⚡ Rápido']], cfg.estilo)}
      <p class="ayuda" id="estiloAyuda"></p>
      <h3 class="subtitulo">Nivel</h3>
      ${segmentos('nivel', NIVELES.map((n, i) => [i, n.nombre]), cfg.nivel)}
      <p class="ayuda" id="nivelAyuda"></p>
      <h3 class="subtitulo">Modo</h3>
      ${segmentos('modo', [['coop', '🤝 Todos juntos'], ['equipos', '⚔️ Equipos por turnos'], ['carrera', '🏁 Carrera']], cfg.modo)}
      <p class="ayuda" id="modoAyuda"></p>
      <h3 class="subtitulo">¿Cómo juegan?</h3>
      <section class="card sj-zona"><b>📡 Cada uno con su celular</b>
        <p class="ayuda">El celular le muestra a cada uno lo que le toca. Necesita internet.</p>
        <div class="oculto" id="numEquipos"><small class="ayuda">Aerolíneas</small>${segmentos('equipos', [[2, 2], [3, 3], [4, 4]], cfg.equipos)}</div>
        <small class="ayuda">Panel de la cabina</small>${segmentos('panel', [['repartido', '🧩 Repartido'], ['comun', '👥 Todos ven todo']], cfg.panel)}
        <p class="ayuda">Repartido: con 2 o más en la cabina, cada persona controla módulos distintos.</p>
        <button type="button" class="btn btn-primario" id="online">Crear sala ▶</button></section>
      <section class="card sj-zona" id="tarjetaLocal"><b>💻 Panel en este aparato</b>
        <p class="ayuda">El panel queda aquí (ideal PC o tablet) y la torre usa su celular con un código. Con internet se sincronizan solos; sin internet la torre avanza a mano.</p>
        <div class="oculto" id="numPersonas"><small class="ayuda">¿Cuántas personas son?</small>${segmentos('personas', [2, 3, 4, 5, 6].map(n => [n, n]), cfg.personas)}</div>
        <p class="ayuda oculto" id="equiposApp">Juegan: ${app.equipos.map(e => esc(e.nombre)).join(', ')}. <button type="button" class="link" data-ir="#/equipos">Editar</button></p>
        <button type="button" class="btn btn-primario" id="local">Usar este como panel ▶</button>
        <button type="button" class="btn btn-sec" data-ir="#/juego/${ID}/torre">🗼 Soy la torre (tengo un código)</button></section></div>`, raiz => {
      const $ = q => raiz.querySelector(q);
      const ver = () => {
        const coop = cfg.modo === 'coop';
        $('#estiloAyuda').textContent = cfg.estilo === 'manual'
          ? 'La cabina describe la pista de cada módulo y la torre busca la respuesta en su manual. Todos pueden avanzar a la vez.'
          : 'La torre dicta una instrucción a la vez y la cabina la cumple. Bueno para 2 personas o partidas cortas.';
        $('#nivelAyuda').textContent = cfg.estilo === 'manual'
          ? `${MANUAL.modulos[cfg.nivel]} módulos o más · ${MANUAL.entradas[cfg.nivel]} pistas por página${cfg.modo === 'carrera' ? '' : ` · desde ${MANUAL.seg[cfg.nivel] / 60} min`}`.replace('.', ',')
          : `${CARTAS} instrucciones${cfg.modo === 'carrera' ? '' : ` · ${NIVELES[cfg.nivel].seg} segundos`}`;
        $('#modoAyuda').textContent = {
          coop: 'Un solo avión: suman puntos entre todos.',
          equipos: 'Vuela un equipo a la vez y los demás vigilan.',
          carrera: `Todos los equipos vuelan al mismo tiempo, cada uno con su torre y su cabina. Gana el primero en terminar. Desde 4 personas, cada una con su celular.`
        }[cfg.modo];
        $('#tarjetaLocal').classList.toggle('oculto', cfg.modo === 'carrera');
        $('#numEquipos').classList.toggle('oculto', coop);
        $('#equiposApp').classList.toggle('oculto', coop);
        $('#numPersonas').classList.toggle('oculto', !coop);
      };
      ver();
      raiz.querySelectorAll('.seg').forEach(g => g.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        cfg[g.dataset.grupo] = ['modo', 'panel', 'estilo'].includes(g.dataset.grupo) ? b.dataset.v : Number(b.dataset.v);
        g.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
        Store.set('pinguinos.config', cfg);
        ver();
      }));
      $('#reglas').addEventListener('click', () => app.mostrarReglas(ID));
      if (pend) $('#seguir').addEventListener('click', () => { app.sonido.desbloquear(); sala.local(app, pend); });
      $('#online').addEventListener('click', () => { app.sonido.desbloquear(); sala.salaNueva(); app.ir('#/juego/' + ID + '/sala'); });
      $('#local').addEventListener('click', () => {
        if (pend && !confirm('Se perderá la partida a medias. ¿Empezar una nueva?')) return;
        app.sonido.desbloquear();
        const s = nuevo();
        s.jugadores = [];
        if (cfg.modo === 'equipos') s.equipos = app.equipos.map(e => ({ id: e.id, nombre: e.nombre, color: e.color, puntos: 0, vuelos: 0 }));
        empezar(s);
        sala.local(app, s);
      });
    });
  }

  const REGLAS = `
    <h3>🎯 Objetivo</h3>
    <p>Aterrizar el avión hablando claro, antes de que se acabe el tiempo.</p>
    <h3>📖 Estilo con manual</h3>
    <ul>
      <li>Cada módulo del panel muestra una <b>pista</b>: un dibujo o un código como BK7.</li>
      <li>La <b>cabina</b> cuenta qué módulo tiene y describe su pista. La <b>torre</b> abre esa página del manual, busca la pista y dice qué hacer.</li>
      <li>Hay que resolver <b>todos los módulos, en cualquier orden</b>. Cada uno tiene su propio OK (en los botones con dibujos basta apretar el correcto).</li>
      <li>Un error congela ese módulo. Al <b>tercer error</b> se acaba el vuelo.</li>
      <li>1 punto por módulo. Si resuelven todos, 1 punto más por cada ${MANUAL.bono} segundos que sobraron. Por equipos se juega a ${MANUAL.meta} puntos.</li>
    </ul>
    <h3>⚡ Estilo rápido</h3>
    <p>La torre dicta <b>${CARTAS} instrucciones</b>, una a la vez. Lo que sigue sobre instrucciones, fichas ⏳ y segundo error es de este estilo.</p>
    <h3>🧑‍✈️ Roles</h3>
    <ul>
      <li><b>🗼 Torre de control</b> (una persona, va rotando): tiene el manual o la instrucción y la explica con palabras.</li>
      <li><b>🐧 Cabina</b> (el resto): ve el panel, no lo que sabe la torre. Puede preguntar todo lo que quiera. </li>
    </ul>
    <h3>🧩 Panel repartido</h3>
    <p>En salas, si hay 2 o más en la cabina, cada persona recibe <b>módulos distintos</b> y solo puede mover los suyos.
      La torre no sabe quién tiene cada cosa: ¡todos atentos! Aprieta <b>OK</b> quien tenga el módulo.
      Con "Todos ven todo", la cabina entera maneja el mismo panel.</p>
    <h3>📋 Instrucciones</h3>
    <ul>
      <li><b>Botón:</b> hay que apretar el pingüino o símbolo correcto entre varios parecidos. No lleva OK.</li>
      <li><b>Piezas:</b> dejar la perilla, palanca, clavijas, etc. en la posición mostrada y apretar <b>OK</b>.</li>
      <li><b>Secuencia:</b> partiendo desde la luz con el 🐧, seguir las flechas apretando cada luz por la que pasas. Después <b>OK</b>.</li>
      <li><b>Coordenadas y palabra</b> (solo Capitán): apretar A1, C3… en orden, o escribir la palabra que lee la torre sin deletrearla. Después <b>OK</b>.</li>
    </ul>
    <h3>🚫 La torre no puede</h3>
    <p>Mostrar su pantalla, apuntar, ni decir en qué parte del panel está el módulo ("arriba a la derecha").</p>
    <h3>⏳ Tiempo</h3>
    <p>45, 35 o 30 segundos según el nivel. Las instrucciones con ⏳ dan una <b>ficha de tiempo</b>: si el reloj llega a cero,
      se gasta sola y el reloj parte de nuevo.</p>
    <h3>🧊 Errores</h3>
    <p>Al primer error se congela un módulo: hay que tocarlo ${HIELO} veces para romper el hielo. Al <b>segundo error</b> se acaba el vuelo.</p>
    <h3>🏆 Puntos y modos</h3>
    <ul>
      <li>1 punto por instrucción completada. Si completan las 5, además 1 punto por cada ⏳ que sobró.</li>
      <li><b>Equipos por turnos:</b> se juega hasta que alguien llegue a ${META} (${MANUAL.meta} con manual); se termina la ronda y gana quien tenga más.</li>
      <li><b>Carrera</b> (solo en salas): todos los equipos vuelan a la vez en aviones distintos y gana el primero que termine.
        No hay fichas de tiempo ni se cae nadie, pero cada error congela un módulo por más toques. Si pasan ${SEG_CARRERA / 60} minutos (${MANUAL.segCarrera / 60} con manual), gana quien lleve más.
        La partida es del primero en ganar ${META_CARRERA} carreras.</li>
      <li><b>Todos juntos:</b> un número fijo de vuelos según cuántos son, y al final reciben su rango.</li>
    </ul>`;

  App.registrarJuego({
    id: ID, nombre: NOMBRE, icono: '🐧', color: '#3fa7ff',
    descripcion: 'La torre da instrucciones, la cabina mueve los controles del avión. ¡Contra el reloj!',
    jugadores: '2 a 8 · equipos o coop',
    reglas: REGLAS,
    abrir(app) {
      const [, , , sub, extra] = location.hash.split('/');
      if (sub === 'sala') { app.setTitulo(NOMBRE + ' · Sala'); return sala.anfitrion(app); }
      if (sub === 'torre') { app.setTitulo(NOMBRE + ' · Torre'); return pantallaTorre(app, extra); }
      pantallaConfig(app);
    }
  });
  App.salasJuegos[ID].motor = { generar, codigoVuelo, nuevo, empezar, accion, tick, vista, planDe };
})();
