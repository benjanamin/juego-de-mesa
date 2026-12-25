/*
 * "¡Se Quemó el Asado!": juego de tentar la suerte. Cada uno llena su parrilla carta a carta y decide
 * cuándo servir; si le sale una comida repetida, se le quema todo y no suma en la ronda.
 *
 * Rutas:  #/juego/asado       → portada, ajustes y partida en un solo celular
 *         #/juego/asado/sala  → crear sala (anfitrión)
 *
 * Cartas (texto): 'c0'…'c12' comida · 'p2','p4','p6' pebre · 'b' carbón · 'r' rociador · 'q' quiltro · 'u' cuñado · 'm' suegra · 'h' suegro
 */
(function () {
  'use strict';
  const { Store, esc, barajar, vibrar } = App.util;
  const ID = 'asado';
  const NOMBRE = '¡Se Quemó el Asado!';
  const MAX = 8;
  const LLENA = 7;          // comidas distintas para llenar la parrilla
  const BONO = 15;
  const METAS = [[80, '80 · corta'], [150, '150 · normal'], [220, '220 · larga']];

  // [emoji, nombre]; el valor es la posición (0 a 12) y hay tantas copias como el valor (del 0, una sola)
  const COMIDAS = [
    ['🥬', 'Lechuga'], ['🍅', 'Tomate'], ['🧅', 'Cebolla'], ['🍄', 'Champiñón'], ['🥔', 'Papa'], ['🌽', 'Choclo'], ['🧀', 'Queso'],
    ['🌭', 'Choripán'], ['🍗', 'Pollo'], ['🍢', 'Anticucho'], ['🥓', 'Panceta'], ['🍖', 'Costillar'], ['🥩', 'Lomo']
  ];
  const copias = v => Math.max(1, v);
  // [emoji, nombre, copias, qué hace, etiqueta en la carta]
  const ESPECIALES = {
    p2: ['🥣', 'Pebre +2', 1, 'Suma 2 puntos si sirves sin quemarte.', '+2'],
    p4: ['🥣', 'Pebre +4', 1, 'Suma 4 puntos si sirves sin quemarte.', '+4'],
    p6: ['🥣', 'Pebre +6', 1, 'Suma 6 puntos si sirves sin quemarte.', '+6'],
    b: ['⚫', 'Carbón', 2, 'Tu comida más valiosa cuenta una vez más.', '×2'],
    r: ['💦', 'Rociador', 3, 'Se guarda y te salva una vez de quemarte. Solo puedes tener uno.'],
    q: ['🐕', 'Quiltro', 3, 'Le quita la comida más valiosa a un rival. Se descarta: nadie se la queda.'],
    u: ['🤓', 'Cuñado', 3, 'Un rival no puede servir en su próximo turno: tiene que sacar otra carta.'],
    m: ['👵', 'Suegra', 2, 'Un rival sirve al tiro: asegura sus puntos, pero no sigue en la ronda.'],
    h: ['👴', 'Suegro', 2, 'Un rival sirve al tiro: asegura sus puntos, pero no sigue en la ronda.']
  };
  // Cartas que se le mandan a un rival, con la pregunta que ve quien las saca
  const PREGUNTAS = {
    q: '🐕 ¿A quién le roba su mejor comida el quiltro?',
    u: '🤓 ¿A quién obligas a sacar otra carta en su próximo turno?',
    m: '👵 ¿A quién sienta a la mesa la suegra? Sirve al tiro y no sigue en la ronda.',
    h: '👴 ¿A quién sienta a la mesa el suegro? Sirve al tiro y no sigue en la ronda.'
  };

  // =====================================================================
  //  MOTOR
  // =====================================================================
  const esComida = c => c[0] === 'c';
  const valor = c => Number(c.slice(1));
  const info = c => (esComida(c) ? COMIDAS[valor(c)] : ESPECIALES[c]);
  const jug = (s, k) => s.jugadores.find(j => j.k === k);
  const nom = (s, k) => (jug(s, k) || {}).nombre || '¿?';
  const jugando = s => s.orden.filter(k => s.p[k].estado === 'juega');

  function mazoNuevo() {
    const m = [];
    COMIDAS.forEach((x, v) => { for (let n = 0; n < copias(v); n++) m.push('c' + v); });
    Object.keys(ESPECIALES).forEach(c => { for (let n = 0; n < ESPECIALES[c][2]; n++) m.push(c); });
    return barajar(m);
  }

  function puntosDe(p) {
    const v = p.comida.map(valor);
    let t = v.reduce((a, b) => a + b, 0);
    p.extras.forEach(c => { t += c === 'b' ? Math.max(0, ...v) : valor(c); });
    return t + (p.comida.length >= LLENA ? BONO : 0);
  }

  function nuevo() {
    return { cfg: { meta: 150, riesgo: false }, fase: 'sala', evento: { n: 0, tipo: '' } };
  }

  /** Cada acción aceptada pasa por aquí: el número evita que un doble toque juegue el turno de otro. */
  function avisar(s, tipo, texto, k, carta) {
    s.evento = { n: s.evento.n + 1, tipo };
    s.ultima = { texto, k, carta: carta || null };
    s.log.unshift(texto);
    s.log.length = Math.min(s.log.length, 12);
  }

  function empezar(s) {
    Object.assign(s, { p: {}, orden: [], mazo: mazoNuevo(), descarte: [], ronda: 0, log: [], pend: null });
    s.inicia = Math.floor(Math.random() * s.jugadores.length);
    nuevaRonda(s);
  }

  function nuevaRonda(s) {
    s.ronda++;
    // Quien llegó tarde entra en la ronda siguiente; quien está desconectado se la salta
    s.jugadores.forEach(j => {
      if (!s.p[j.k] && s.orden.length < MAX) { s.p[j.k] = { pts: 0 }; s.orden.push(j.k); }
    });
    s.orden.forEach(k => {
      Object.assign(s.p[k], { comida: [], extras: [], rociador: false, obligado: false, ganado: 0,
        estado: jug(s, k).conectado ? 'juega' : 'fuera' });
    });
    s.fase = 'jugar';
    s.pend = null;
    s.turno = s.orden[s.inicia++ % s.orden.length];
    if (s.p[s.turno].estado !== 'juega') s.turno = siguiente(s);
    avisar(s, 'ronda', `Ronda ${s.ronda}: parte ${nom(s, s.turno)}`, s.turno);
  }

  function siguiente(s) {
    const i = s.orden.indexOf(s.turno);
    for (let n = 1; n <= s.orden.length; n++) {
      const k = s.orden[(i + n) % s.orden.length];
      if (s.p[k].estado === 'juega') return k;
    }
    return null;
  }

  function avanzar(s) {
    s.pend = null;
    const k = siguiente(s);
    if (k == null) return cerrarRonda(s);
    s.fase = 'jugar';
    s.turno = k;
  }

  function cerrarRonda(s) {
    s.orden.forEach(k => {
      const p = s.p[k];
      if (p.estado === 'juega') p.estado = 'servido';
      p.ganado = p.estado === 'servido' || p.estado === 'llena' ? puntosDe(p) : 0;
      p.pts += p.ganado;
      s.descarte.push(...p.comida, ...p.extras);
      if (p.rociador) s.descarte.push('r');
    });
    s.pend = null;
    const max = Math.max(...s.orden.map(k => s.p[k].pts));
    const punteros = s.orden.filter(k => s.p[k].pts === max);
    s.fase = max >= s.cfg.meta && punteros.length === 1 ? 'final' : 'ronda';
    s.evento = { n: s.evento.n + 1, tipo: s.fase === 'final' ? 'final' : s.evento.tipo };
  }

  function sacar(s) {
    if (!s.mazo.length) { s.mazo = barajar(s.descarte); s.descarte = []; }
    return s.mazo.pop();
  }

  const objetivos = (s, tipo) => jugando(s).filter(k => k !== s.turno && (tipo === 'u' || s.p[k].comida.length));

  function sacarCarta(s) {
    const k = s.turno, p = s.p[k], quien = nom(s, k);
    const c = sacar(s);
    if (!c) { // todas las cartas están sobre la mesa: se sirve lo que hay
      avisar(s, 'servido', 'Se acabaron las cartas: ¡todos a la mesa!', k);
      return cerrarRonda(s);
    }
    const [emoji, nombre] = info(c);
    p.obligado = false;
    if (esComida(c)) {
      if (p.comida.includes(c)) {
        s.descarte.push(c);
        if (p.rociador) {
          p.rociador = false;
          s.descarte.push('r');
          avisar(s, 'salvado', `💦 ${quien} repitió ${nombre}, pero el rociador apagó el fuego`, k, c);
        } else {
          p.estado = 'quemado';
          avisar(s, 'quemado', `🔥 ¡A ${quien} se le quemó el asado! Repitió ${nombre}`, k, c);
        }
      } else {
        p.comida.push(c);
        if (p.comida.length >= LLENA) {
          p.estado = 'llena';
          avisar(s, 'llena', `🎉 ¡${quien} llenó la parrilla! +${BONO} y se acaba la ronda`, k, c);
          return cerrarRonda(s);
        }
        avisar(s, 'carta', `${quien} puso ${nombre} en la parrilla`, k, c);
      }
    } else if (PREGUNTAS[c]) {
      s.descarte.push(c);
      if (objetivos(s, c).length) {
        s.fase = 'elegir';
        s.pend = c;
        avisar(s, 'elige', `${emoji} ${quien} sacó ${nombre} y elige a quién mandárselo`, k, c);
        return;
      }
      avisar(s, 'carta', `${emoji} ${quien} sacó ${nombre}, pero no hay a quién mandárselo`, k, c);
    } else if (c === 'r') {
      if (p.rociador) s.descarte.push(c);
      avisar(s, 'carta', p.rociador ? `${quien} sacó otro Rociador, pero ya tenía uno` : `💦 ${quien} guarda un Rociador`, k, c);
      p.rociador = true;
    } else {
      p.extras.push(c);
      avisar(s, 'carta', `${emoji} ${quien} sacó ${nombre}`, k, c);
    }
    avanzar(s);
  }

  function servir(s) {
    const p = s.p[s.turno];
    p.estado = 'servido';
    avisar(s, 'servido', `🍽️ ${nom(s, s.turno)} sirvió con ${puntosDe(p)} puntos`, s.turno);
    avanzar(s);
  }

  function mandar(s, para) {
    const p = s.p[para];
    if (s.pend === 'q') {
      const mejor = p.comida.reduce((a, b) => (valor(b) > valor(a) ? b : a));
      p.comida = p.comida.filter(c => c !== mejor);
      s.descarte.push(mejor);
      avisar(s, 'robo', `🐕 El quiltro le robó ${info(mejor)[1]} a ${nom(s, para)}`, para, 'q');
    } else if (s.pend === 'm' || s.pend === 'h') {
      p.estado = 'servido';
      p.obligado = false;
      const frase = s.pend === 'm' ? '👵 «¡Ya, a la mesa, que se enfría!»' : '👴 «¡Córtala con la parrilla y siéntate!»';
      avisar(s, 'robo', `${frase}: ${nom(s, para)} sirve con ${puntosDe(p)} puntos`, para, s.pend);
    } else {
      p.obligado = true;
      avisar(s, 'robo', `🤓 «Déjalo un ratito más»: ${nom(s, para)} no puede servir en su próximo turno`, para, 'u');
    }
    avanzar(s);
  }

  function accion(s, j, a, ctx) {
    if (a.a === 'meta' || a.a === 'riesgo') {
      if (!ctx.host || s.fase !== 'sala') return false;
      if (a.a === 'riesgo') s.cfg.riesgo = a.v === '1';
      else if (METAS.some(m => m[0] === Number(a.v))) s.cfg.meta = Number(a.v);
      return true;
    }
    if (Number(a.n) !== s.evento.n) return false;
    if (a.a === 'otraRonda') {
      if (!ctx.host || s.fase !== 'ronda' || !s.jugadores.some(x => x.conectado)) return false;
      nuevaRonda(s);
      return true;
    }
    if (s.fase !== 'jugar' && s.fase !== 'elegir') return false;
    const p = s.p[s.turno];
    if (a.a === 'saltar') { // el anfitrión destraba la mesa si se cayó quien jugaba
      if (!ctx.host || jug(s, s.turno).conectado) return false;
      if (s.fase === 'elegir') avanzar(s);
      else if (p.comida.length) { servir(s); return true; }
      else { p.estado = 'fuera'; avanzar(s); }
      s.evento = { n: s.evento.n + 1, tipo: 'turno' };
      return true;
    }
    if (!ctx.local && j.k !== s.turno) return false;
    if (s.fase === 'elegir') {
      const para = Number(a.k);
      if (a.a !== 'mandar' || !objetivos(s, s.pend).includes(para)) return false;
      mandar(s, para);
      return true;
    }
    if (a.a === 'sacar') { sacarCarta(s); return true; }
    if (a.a === 'servir' && p.comida.length && !p.obligado) { servir(s); return true; }
    return false;
  }

  /** Probabilidad (0-100) de que la próxima carta repita una comida. */
  function riesgo(s) {
    const m = s.mazo.length ? s.mazo : s.descarte;
    return m.length ? Math.round(100 * m.filter(c => s.p[s.turno].comida.includes(c)).length / m.length) : 0;
  }

  /** En este juego todo está a la vista, menos el orden del mazo. */
  function vista(s) {
    if (s.fase === 'sala') return { cfg: s.cfg };
    return {
      cfg: s.cfg, ronda: s.ronda, turno: s.turno, pend: s.pend, ultima: s.ultima, log: s.log, orden: s.orden,
      quedan: s.mazo.length, objetivos: s.fase === 'elegir' ? objetivos(s, s.pend) : [],
      riesgo: s.cfg.riesgo && s.fase === 'jugar' ? riesgo(s) : null,
      p: s.orden.reduce((o, k) => { o[k] = Object.assign({ suma: puntosDe(s.p[k]) }, s.p[k]); return o; }, {})
    };
  }

  // =====================================================================
  //  PANTALLAS
  // =====================================================================
  const de = (v, k) => v.jugadores.find(j => j.k === k) || { nombre: '¿?', color: '#888', conectado: false };

  function htmlCarta(c, clase) {
    const [emoji, nombre] = info(c);
    const tono = esComida(c) ? 130 - valor(c) * 11 : 215;
    const etiqueta = esComida(c) ? valor(c) : info(c)[4];
    return `<span class="as-carta ${clase || ''}" style="--h:${tono}" title="${nombre}" ${esComida(c) ? '' : `data-acc="poder" data-c="${c}" role="button"`}>
      ${etiqueta === undefined ? '' : `<b>${etiqueta}</b>`}<i>${emoji}</i><small>${nombre}</small></span>`;
  }

  /** Ventana con lo que hace cada poder; el que se tocó sale primero y destacado. */
  function mostrarPoderes(tocado) {
    const claves = Object.keys(ESPECIALES).sort((a, b) => (b === tocado) - (a === tocado));
    const dlg = document.createElement('dialog');
    dlg.className = 'reglas-dialogo';
    dlg.innerHTML = `<div class="reglas-cabeza"><h2>✨ ¿Qué hace cada poder?</h2></div>
      <div class="reglas-cuerpo as-poderes">${claves.map(c => `<div class="${c === tocado ? 'tocado' : ''}">
        <i>${info(c)[0]}</i><p><b>${info(c)[1]}</b><br>${info(c)[3]}</p></div>`).join('')}</div>
      <button type="button" class="btn btn-primario">Entendido 👍</button>`;
    dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.btn')) dlg.close(); });
    dlg.addEventListener('close', () => dlg.remove());
    document.body.appendChild(dlg);
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }

  const ESTADOS = { servido: '🍽️ Sirvió', quemado: '🔥 Quemado', llena: '🎉 Parrilla llena', fuera: '💤 Esta ronda no juega' };

  function htmlParrilla(v, k) {
    const p = v.p[k], j = de(v, k);
    const enRonda = v.fase === 'jugar' || v.fase === 'elegir';
    const nota = p.estado === 'juega' ? (p.obligado ? '🤓 Debe sacar otra' : '') : ESTADOS[p.estado];
    const cartas = p.comida.concat(p.extras, p.rociador ? ['r'] : []);
    return `<div class="as-parrilla ${p.estado} ${enRonda && k === v.turno ? 'actual' : ''} ${k === v.yo ? 'propia' : ''} ${j.conectado ? '' : 'desconectado'}" style="--c:${j.color}">
      <div class="as-cab"><b>${esc(j.nombre)}${k === v.yo ? ' (tú)' : ''}${j.conectado ? '' : ' 📴'}</b><em>${nota}</em>
        <span>${p.pts} pts${enRonda && p.estado !== 'quemado' && p.suma ? ` <small>+${p.suma}</small>` : ''}</span></div>
      <div class="as-rejilla">${cartas.length ? cartas.map(c => htmlCarta(c)).join('') : '<small class="ayuda">Parrilla vacía</small>'}</div>
    </div>`;
  }

  function htmlPaso(v) {
    const n = `data-n="${v.evento.n}"`;
    if (v.fase === 'ronda') {
      return v.esHost ? `<button type="button" class="btn btn-primario btn-grande" data-acc="otraRonda" ${n}>Siguiente ronda ▶</button>`
        : '<p class="ayuda centrado">⏳ El anfitrión inicia la próxima ronda…</p>';
    }
    const j = de(v, v.turno), p = v.p[v.turno];
    const saltar = v.esHost && !j.conectado
      ? `<button type="button" class="btn btn-sec" data-acc="saltar" ${n}>⏭️ Saltar a ${esc(j.nombre)} (sin conexión)</button>` : '';
    if (!v.local && v.yo !== v.turno) {
      return `<p class="ayuda centrado">⏳ Juega <b>${esc(j.nombre)}</b>…${v.p[v.yo] ? '' : ' Tú entras en la próxima ronda si hay cupo.'}</p>${saltar}`;
    }
    const titulo = `<h2 class="centrado">${v.local ? 'Juega ' + esc(j.nombre) : '¡Te toca!'}</h2>`;
    if (v.fase === 'elegir') {
      return `${titulo}<p class="ayuda centrado">${PREGUNTAS[v.pend]}</p>
        <div class="fila-botones">${v.objetivos.map(k => `<button type="button" class="btn btn-primario" style="--c:${de(v, k).color}"
          data-acc="mandar" data-k="${k}" ${n}>${esc(de(v, k).nombre)}</button>`).join('')}</div>`;
    }
    const puede = p.comida.length && !p.obligado;
    return `${titulo}
      ${v.riesgo == null ? '' : `<div class="as-termo" style="--r:${v.riesgo}%"><span>🌡️ ${v.riesgo}% de quemarte</span></div>`}
      <div class="fila-botones">
        <button type="button" class="btn btn-primario btn-grande" data-acc="sacar" ${n}>🔥 Otra carta</button>
        <button type="button" class="btn btn-sec btn-grande" data-acc="servir" ${n} ${puede ? '' : 'disabled'}>🍽️ Servir${puede ? ` (+${p.suma})` : ''}</button>
      </div>
      ${puede ? '' : `<p class="ayuda centrado">${p.obligado ? '🤓 El cuñado no te deja servir todavía.' : 'Necesitas al menos una comida para servir.'}</p>`}`;
  }

  function htmlTabla(v) {
    const orden = v.orden.slice().sort((a, b) => v.p[b].pts - v.p[a].pts);
    return `<div class="marcador">${orden.map((k, i) => `<div class="marcador-fila" style="--c:${de(v, k).color}">
      <span class="marcador-pos">${['🥇', '🥈', '🥉'][i] || (i + 1) + '°'}</span>
      <span class="marcador-nombre">${esc(de(v, k).nombre)}</span>
      <span class="marcador-vic">${v.p[k].estado === 'quemado' ? '🔥' : '+' + v.p[k].ganado}</span>
      <b>${v.p[k].pts}</b></div>`).join('')}</div>`;
  }

  function htmlUltima(v) {
    const u = v.ultima;
    return `${u.carta ? htmlCarta(u.carta, 'grande') : ''}<p>${esc(u.texto)}${u.carta && !esComida(u.carta) ? `<small>${info(u.carta)[3]}</small>` : ''}</p>`;
  }

  function html(v) {
    if (v.fase === 'final') {
      const g = v.orden.reduce((a, b) => (v.p[b].pts > v.p[a].pts ? b : a));
      return `<section class="card centrado"><div class="as-trofeo">🏆</div><h2>¡${esc(de(v, g).nombre)} manda en la parrilla!</h2>
          <p class="ayuda">${esc(v.ultima.texto)}</p></section>
        <div class="${v.orden.length > 2 ? 'as-compacta' : ''}">${htmlTabla(v)}</div>
        <div data-z="paso" class="sj-zona">${v.esHost ? '<button type="button" class="btn btn-primario btn-grande" data-acc="otraPartida">🔁 Otra partida</button>'
          : '<p class="ayuda centrado">⏳ El anfitrión puede iniciar otra partida.</p>'}</div>
        <button type="button" class="btn btn-sec" data-ir="#/">🏠 Menú</button>`;
    }
    // La parrilla propia va primero
    const orden = v.p[v.yo] ? [v.yo].concat(v.orden.filter(k => k !== v.yo)) : v.orden;
    return `<div class="as-mesa ${orden.length > 2 ? 'as-compacta' : ''}"><div class="as-panel">
      <div data-z="cabeza" class="as-info"><span>Ronda <b>${v.ronda}</b></span><span>Meta <b>${v.cfg.meta}</b></span><span>Mazo <b>${v.quedan}</b></span></div>
      <div data-z="ultima" class="as-ultima ev-${v.evento.tipo}">${htmlUltima(v)}</div>
      <div data-z="paso" class="sj-zona">${htmlPaso(v)}</div>
      </div><div class="as-lado">
      <div data-z="tabla" class="sj-zona">${v.fase === 'ronda' ? htmlTabla(v) : ''}</div>
      <div data-z="gente" class="as-gente ${v.fase === 'ronda' ? 'cerrada' : ''}">${orden.map(k => htmlParrilla(v, k)).join('')}</div>
      </div></div>
      <details class="pc-log"><summary>📜 Lo que ha pasado</summary><ul data-z="log">${v.log.map(l => `<li>${esc(l)}</li>`).join('')}</ul></details>
      <div class="fila-botones"><button type="button" class="btn btn-sec btn-chico" data-acc="poder">✨ ¿Qué hace cada poder?</button>
        <button type="button" class="btn btn-sec btn-chico" data-acc="reglas">📖 Reglas</button></div>`;
  }

  const seg = (acc, opciones, actual) => `<div class="seg">${opciones.map(([x, t]) =>
    `<button type="button" data-acc="${acc}" data-v="${x}" class="${x === actual ? 'on' : ''}">${t}</button>`).join('')}</div>`;
  const htmlAjustes = cfg => `<h3 class="subtitulo">Puntos para ganar</h3>${seg('meta', METAS, cfg.meta)}
    <h3 class="subtitulo">Termómetro <small>· muestra el riesgo de quemarte</small></h3>${seg('riesgo', [[0, 'No'], [1, 'Sí 🌡️']], cfg.riesgo ? 1 : 0)}`;

  const sala = App.crearSalaJuego({
    id: ID, nombre: NOMBRE, icono: '🔥', min: 2, max: MAX,
    nuevo, empezar, accion, vista, html,
    firma: () => 'mesa',
    clic(acc, d) {
      if (acc !== 'poder') return false;
      mostrarPoderes(d.c);
      return true;
    },
    htmlSala: v => (v.esHost ? htmlAjustes(v.cfg) : `<p class="ayuda centrado">Gana quien llegue a ${v.cfg.meta} puntos.</p>`)
      + (v.jugadores.length > MAX ? `<p class="aviso">Juegan los primeros ${MAX}. Los demás miran.</p>` : ''),
    alEvento(tipo, v, app) {
      const S = app.sonido;
      if (tipo === 'quemado') { S.error(); vibrar([80, 40, 160]); }
      else if (tipo === 'final' || tipo === 'llena') S.victoria();
      else if (tipo === 'servido' || tipo === 'salvado') S.ok();
      else if (tipo === 'robo' || tipo === 'elige') S.pase();
      else S.tick();
      if (!v.local && v.turno === v.yo && (v.fase === 'jugar' || v.fase === 'elegir')) vibrar(60);
    },
    registrar(s, app) {
      const max = Math.max(...s.orden.map(k => s.p[k].pts));
      app.registrarPartida(ID, NOMBRE,
        s.orden.map(k => ({ id: 'as' + k, nombre: nom(s, k), color: App.COLORES[k % App.COLORES.length], puntos: s.p[k].pts })),
        s.orden.filter(k => s.p[k].pts === max).map(k => 'as' + k));
    }
  });

  const REGLAS = `
    <h3>Objetivo</h3>
    <p>Ser el primero en llegar a la meta (150 puntos en la partida normal) cocinando el asado más contundente sin que se te queme.</p>
    <h3>Tu turno</h3>
    <ul><li><b>🔥 Otra carta:</b> sacas una y va a tu parrilla.</li>
      <li><b>🍽️ Servir:</b> sales de la ronda y aseguras tus puntos. Necesitas al menos una comida.</li></ul>
    <p>Si sacas una <b>comida que ya tienes</b>, se te quema el asado: 0 puntos en esa ronda.</p>
    <h3>Las comidas</h3>
    <p>Valen de 0 a 12 y hay tantas cartas de cada una como su número: 12 lomos, 11 costillares… y una sola lechuga, que vale 0. Mientras más vale, más fácil es que se repita.</p>
    <p>${COMIDAS.map((x, v) => `${v} ${x[0]} ${x[1]}`).join(' · ')}</p>
    <h3>Parrilla llena</h3>
    <p>Con <b>${LLENA} comidas distintas</b> ganas ${BONO} puntos extra y la ronda termina al tiro. Los que seguían jugando suman lo que tenían.</p>
    <h3>Cartas especiales</h3>
    <ul><li>🥣 <b>Pebre:</b> suma 2, 4 o 6 puntos.</li>
      <li>⚫ <b>Carbón:</b> tu comida más valiosa cuenta una vez más.</li>
      <li>💦 <b>Rociador:</b> te salva de quemarte una vez. Solo puedes guardar uno.</li>
      <li>🐕 <b>Quiltro:</b> le roba la comida más valiosa a un rival que siga jugando (y nadie se la come).</li>
      <li>🤓 <b>Cuñado:</b> «déjalo un ratito más». Un rival no puede servir en su próximo turno.</li>
      <li>👵👴 <b>Suegra y Suegro:</b> «¡a la mesa!». Un rival con comida en la parrilla sirve al tiro: asegura sus puntos,
        pero no sigue jugando esa ronda. Los dos hacen lo mismo.</li></ul>
    <h3>Fin de la partida</h3>
    <p>Cuando alguien llega a la meta al cerrar una ronda, gana quien tenga más puntos. Si hay empate en el primer lugar, se juega otra ronda.</p>`;

  // ---------- Portada ----------
  function portada(app) {
    const cfg = Store.get(ID + '.cfg', nuevo().cfg);
    const equipos = app.sinEquipo.concat(...app.equipos.map(e => e.integrantes));
    const gente = Store.get(ID + '.gente', equipos).slice(0, MAX);
    const pend = sala.guardadaLocal();

    app.render('<div class="sj sj-asado" id="p"></div>', raiz => {
      const caja = raiz.querySelector('#p');
      const dibujar = foco => {
        Store.set(ID + '.cfg', cfg);
        Store.set(ID + '.gente', gente);
        caja.innerHTML = `
          <section class="card reglas"><h2>🔥 ${NOMBRE}</h2>
            <p>Echa comida a la parrilla carta a carta y sirve antes de que se te queme. ¿Una más… o a la mesa?</p>
            <button type="button" class="link" data-acc="reglas">📖 Ver reglas</button></section>
          ${pend ? '<button type="button" class="btn btn-primario" data-acc="seguir">▶ Seguir la partida guardada</button>' : ''}
          <section class="card sj-zona"><h2>📱 Un solo celular</h2>
            <div class="personas">${gente.map((g, i) => `<span class="persona" style="--c:${App.COLORES[i]}"><span class="persona-nombre">${esc(g)}</span>
              <button type="button" class="persona-x" data-acc="borrar" data-i="${i}" aria-label="Quitar a ${esc(g)}">×</button></span>`).join('')
              || '<span class="ayuda">Agrega de 2 a 8 jugadores.</span>'}</div>
            ${gente.length < MAX ? `<form class="agregar-persona"><input class="input input-chico" maxlength="80" aria-label="Agregar jugador"
              placeholder="Agregar jugador (o varios separados por coma)"><button class="btn-icono" aria-label="Agregar">＋</button></form>` : ''}
            ${htmlAjustes(cfg)}
            <button type="button" class="btn btn-primario btn-grande" data-acc="jugar" ${gente.length < 2 ? 'disabled' : ''}>¡Prender el fuego! ▶</button></section>
          <section class="card sj-zona"><h2>📡 Cada uno con su celular</h2>
            <button type="button" class="btn btn-sec" data-acc="online">Crear sala ▶</button>
            <button type="button" class="btn btn-sec" data-ir="#/unirse">🔗 Unirse a una sala</button></section>`;
        if (foco) { const i = caja.querySelector('input'); if (i) i.focus(); }
      };
      caja.addEventListener('submit', e => {
        e.preventDefault();
        e.target.querySelector('input').value.split(/[,;]/).map(x => x.trim().slice(0, 20)).filter(Boolean).forEach(g => {
          if (gente.length < MAX && !gente.some(x => x.toLowerCase() === g.toLowerCase())) gente.push(g);
        });
        dibujar(true);
      });
      caja.addEventListener('click', e => {
        const b = e.target.closest('[data-acc]');
        if (!b || b.disabled) return;
        const acc = b.dataset.acc;
        if (acc === 'reglas') return app.mostrarReglas(ID);
        app.sonido.desbloquear();
        if (acc === 'seguir') return sala.local(app, pend);
        if (acc === 'online') { sala.salaNueva(); return app.ir('#/juego/' + ID + '/sala'); }
        if (acc === 'jugar') {
          const s = nuevo();
          s.cfg = Object.assign({}, cfg);
          s.jugadores = gente.map((nombre, k) => ({ k, id: 'l' + k, nombre, conectado: true }));
          empezar(s);
          return sala.local(app, s);
        }
        if (acc === 'borrar') gente.splice(Number(b.dataset.i), 1);
        if (acc === 'meta') cfg.meta = Number(b.dataset.v);
        if (acc === 'riesgo') cfg.riesgo = b.dataset.v === '1';
        dibujar();
      });
      dibujar();
    });
  }

  App.registrarJuego({
    id: ID, nombre: NOMBRE, icono: '🔥', color: '#e5482d',
    descripcion: 'Tienta la suerte carta a carta: llena tu parrilla y sirve antes de que se te queme.',
    jugadores: '2 a 8 · un celular o varios',
    reglas: REGLAS,
    abrir(app) {
      if (location.hash.split('/')[3] === 'sala') { app.setTitulo(NOMBRE); return sala.anfitrion(app); }
      portada(app);
    }
  });
  App.salasJuegos[ID].motor = { nuevo, empezar, accion, vista, puntosDe, html };
})();
