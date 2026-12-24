/*
 * "Pitutolandia": senadores que proponen proyectos, reparten pegas, negocian, coimean y votan.
 * Se juega solo en sala (cada uno con su celular): las manos, los votos y los secretos son privados.
 *
 * Rutas:  #/juego/pituto       → portada y ajustes
 *         #/juego/pituto/sala  → crear sala (anfitrión)
 *
 * La mesa es un "muro de ladrillos": cada carta está en la fila r y columna x (en medias cartas),
 * y toca hasta 6 cartas: (r, x±2) y (r±1, x±1).
 */
(function () {
  'use strict';
  const { esc, barajar, vibrar } = App.util;
  const ID = 'pituto';
  const NOMBRE = 'Pitutolandia';
  const RONDAS = 5;
  const VALE = 5;                               // puntos por apoyo ciudadano y por pituto en reserva
  const FUERA = { 3: 30, 4: 16, 5: 2 };         // cartas que no se usan según jugadores
  const DEPTOS = window.PITUTO_DEPARTAMENTOS.map(d => Object.assign({}, d, {
    proyectos: d.proyectos.split('\n').map(x => x.trim()).filter(Boolean)
  }));
  const PARTIDOS = window.PITUTO_PARTIDOS;

  // Combinaciones de sueldos para los 3 cargos de un proyecto
  const PEGAS = [];
  for (let a = 1; a <= 3; a++) for (let b = a; b <= 3; b++) for (let c = b; c <= 3; c++) PEGAS.push([a, b, c]);

  /** Carta c (0-89): renta = sueldo al que aspiran sus funcionarios; pegas = sueldos que ofrece. */
  const CARTAS = [];
  DEPTOS.forEach((d, di) => d.proyectos.forEach((nombre, i) => {
    CARTAS.push({ d: di, nombre, renta: i % 3 + 1, pegas: PEGAS[(i * 3 + di * 2 + Math.floor(i / 10)) % 10] });
  }));

  // =====================================================================
  //  MOTOR
  // =====================================================================
  const jug = (s, k) => s.jugadores.find(j => j.k === k);
  const seat = (s, k) => s.p[k];
  const nom = (s, k) => (jug(s, k) || {}).nombre || '¿?';
  const conectado = (s, k) => !!(jug(s, k) || {}).conectado;
  const activo = s => s.orden[s.turno];
  function evento(s, tipo) { s.evento = { n: ((s.evento || {}).n || 0) + 1, tipo }; }
  function anotar(s, texto) { s.log.unshift(texto); s.log.length = Math.min(s.log.length, 25); }

  const vecinas = (mesa, r, x) => mesa.map((_, i) => i).filter(i => {
    const dr = Math.abs(mesa[i].r - r), dx = Math.abs(mesa[i].x - x);
    return (dr === 0 && dx === 2) || (dr === 1 && dx === 1);
  });

  /** Espacios libres que tocan al menos una carta. */
  function espacios(mesa) {
    const out = new Map();
    mesa.forEach(c => [[0, -2], [0, 2], [-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([dr, dx]) => {
      const r = c.r + dr, x = c.x + dx;
      // Tampoco puede quedar montada sobre otra carta de la misma fila
      if (!mesa.some(o => o.r === r && Math.abs(o.x - x) < 2)) out.set(r + ',' + x, { r, x });
    }));
    return [...out.values()];
  }

  /** Quiénes pueden ocupar cada cargo: índices de la mesa con funcionarios de esa renta. */
  const candidatas = (mesa, r, x, sueldo) => vecinas(mesa, r, x).filter(i => mesa[i].fun > 0 && CARTAS[mesa[i].c].renta === sueldo);

  /** Llena los 3 cargos solo: primero funcionarios, y pitutos ('P') donde falten. */
  function autollenar(mesa, c, r, x) {
    const usados = {};
    return CARTAS[c].pegas.map(sueldo => {
      const i = candidatas(mesa, r, x, sueldo).find(k => (usados[k] || 0) < mesa[k].fun);
      if (i === undefined) return 'P';
      usados[i] = (usados[i] || 0) + 1;
      return i;
    });
  }
  const pitutosEn = f => f.filter(x => x === 'P').length;

  function fuentesValidas(mesa, c, r, x, f) {
    if (!Array.isArray(f) || f.length !== 3) return false;
    const usados = {};
    return f.every((o, n) => {
      if (o === 'P') return true;
      if (!Number.isInteger(o) || !candidatas(mesa, r, x, CARTAS[c].pegas[n]).includes(o)) return false;
      usados[o] = (usados[o] || 0) + 1;
      return usados[o] <= mesa[o].fun;
    });
  }
  const hayJugada = (mesa, mano, pitutos) => pitutos >= 3 || espacios(mesa).some(e => mano.some(c => pitutosEn(autollenar(mesa, c, e.r, e.x)) <= pitutos));

  /** Valor de cada departamento: por bloque de cartas vecinas del mismo color, cartas × trabajadores. */
  function valores(mesa) {
    const visto = new Set();
    const total = DEPTOS.map(() => 0);
    mesa.forEach((_, i) => {
      if (visto.has(i)) return;
      const d = CARTAS[mesa[i].c].d;
      const cola = [i];
      let cartas = 0, gente = 0;
      visto.add(i);
      while (cola.length) {
        const k = cola.pop();
        cartas++;
        gente += mesa[k].fun + mesa[k].pit;
        vecinas(mesa, mesa[k].r, mesa[k].x).forEach(v => {
          if (!visto.has(v) && CARTAS[mesa[v].c].d === d) { visto.add(v); cola.push(v); }
        });
      }
      total[d] += cartas * gente;
    });
    return total;
  }

  function puntaje(s, k) {
    const val = valores(s.mesa);
    const p = seat(s, k);
    const porDepto = DEPTOS.map((_, d) => p.mano.filter(c => CARTAS[c].d === d).length * val[d]);
    const cartas = porDepto.reduce((a, b) => a + b, 0);
    return { porDepto, cartas, apoyo: p.apoyo * VALE, pitutos: p.pitutos * VALE, total: cartas + p.apoyo * VALE + p.pitutos * VALE };
  }

  const nuevo = () => ({ cfg: {}, fase: 'sala', orden: [], p: {}, log: [], evento: null });

  function empezar(s) {
    s.orden = barajar(s.jugadores.filter(j => j.conectado).slice(0, 5).map(j => j.k));
    const n = s.orden.length;
    const partidos = barajar([0, 1, 2, 3, 4]).slice(0, n);
    let mazo = barajar(CARTAS.map((_, i) => i)).slice(FUERA[n]);

    // Triángulo inicial: tres departamentos y tres rentas distintas
    const inicio = [];
    while (inicio.length < 3) {
      const i = mazo.findIndex(c => inicio.every(o => CARTAS[o].d !== CARTAS[c].d && CARTAS[o].renta !== CARTAS[c].renta));
      inicio.push(mazo.splice(i, 1)[0]);
    }
    s.mesa = [[0, -1], [0, 1], [1, 0]].map(([r, x], i) => ({ c: inicio[i], r, x, fun: 6, pit: 0 }));
    s.mazo = mazo;
    s.p = {};
    s.orden.forEach((k, i) => {
      s.p[k] = { partido: partidos[i], pitutos: 3, apoyo: 0, mano: mazo.splice(0, 3), chantajes: s.orden.filter(o => o !== k) };
    });
    s.descarte = mazo.splice(0, n); // una carta por participante
    s.log = []; s.ronda = 0; s.final = null;
    anotar(s, `🏛️ ${nom(s, s.orden[0])} tiene la presidencia.`);
    nuevaRonda(s);
  }

  function nuevaRonda(s) {
    s.ronda++;
    s.turno = 0;
    s.orden.forEach(k => seat(s, k).mano.push(...s.mazo.splice(0, 2)));
    s.descarte.unshift(...s.mazo.splice(0, 3));
    nuevoTurno(s);
  }

  function nuevoTurno(s) {
    s.dado = Math.floor(Math.random() * 6); // 0-4: departamento, 5: revolución
    s.propuesta = null; s.chantajes = []; s.votos = {}; s.res = null; s.cambios = [];
    s.fase = 'proponer';
    evento(s, 'turno');
  }

  function siguiente(s) {
    s.turno++;
    if (s.turno < s.orden.length) return nuevoTurno(s);
    if (s.ronda < RONDAS) return nuevaRonda(s);
    s.final = s.orden.map(k => Object.assign({ k, apoyos: seat(s, k).apoyo, mano: seat(s, k).mano }, puntaje(s, k)))
      .sort((a, b) => b.total - a.total || b.apoyos - a.apoyos);
    s.fase = 'final';
    evento(s, 'final');
  }

  function descartar(s, k, c) {
    const m = seat(s, k).mano;
    m.splice(m.indexOf(c), 1);
    s.descarte.unshift(c);
  }

  /** Cuenta los votos y aplica las consecuencias. Quien no alcanzó a votar no cuenta. */
  function resolver(s) {
    const pr = s.propuesta;
    const a = activo(s);
    const cuenta = v => s.orden.filter(k => s.votos[k] === v).length;
    const si = cuenta('si'), no = cuenta('no');
    const empate = si === no;
    const aprobado = empate ? Math.random() < 0.5 : si > no;
    const revolucion = s.dado === 5;
    const cambios = {};

    if (aprobado) {
      const pit = pitutosEn(pr.f);
      pr.f.forEach(o => { if (o !== 'P') s.mesa[o].fun--; });
      s.mesa.push({ c: pr.c, r: pr.r, x: pr.x, fun: 3 - pit, pit });
      seat(s, a).pitutos -= pit;
      const m = seat(s, a).mano;
      m.splice(m.indexOf(pr.c), 1);
    } else descartar(s, a, pr.c);

    s.orden.forEach(k => {
      const v = s.votos[k];
      const motivos = [];
      let d = 0;
      if (v === 'si' && !revolucion && CARTAS[pr.c].d === s.dado) { d++; motivos.push('apoyó lo que quería el pueblo'); }
      if (v === 'no' && revolucion) { d++; motivos.push('se plegó a la revolución'); }
      if (v === 'ausente') { d--; motivos.push('no fue a votar'); }
      const ch = s.chantajes.find(x => x.para === k);
      if (ch && v && v !== ch.pide) { d--; motivos.push('no obedeció un chantaje'); }
      const p = seat(s, k);
      const antes = p.apoyo;
      p.apoyo = Math.max(0, antes + d);
      if (motivos.length) cambios[k] = { d: p.apoyo - antes, motivos };
    });

    // Los ausentes, en orden de turno, pueden cambiar una carta con el descarte
    const desde = s.turno;
    s.cambios = s.orden.map((_, i) => s.orden[(desde + i) % s.orden.length]).filter(k => s.votos[k] === 'ausente');
    s.res = { aprobado, empate, si, no, ausentes: cuenta('ausente'), cambios, votos: Object.assign({}, s.votos) };
    anotar(s, `${aprobado ? '✅' : '❌'} «${CARTAS[pr.c].nombre}» de ${nom(s, a)}: ${si} sí, ${no} no${empate ? ' (se decidió a la suerte)' : ''}.`);
    s.fase = 'resultado';
    evento(s, aprobado ? 'aprobado' : 'rechazado');
  }

  function accion(s, j, a, ctx) {
    if (!j) return false;
    const k = j.k;
    const yo = seat(s, k);
    const act = activo(s);
    const mando = ctx.host && !conectado(s, act); // el anfitrión destraba si el de turno se cayó

    if (ctx.host && a.a === 'forzar') { // el anfitrión sigue sin los que faltan
      if (s.fase === 'proponer' || s.fase === 'negociar') {
        if (conectado(s, act)) return false;
        const m = seat(s, act).mano;
        const c = m[Math.floor(Math.random() * m.length)];
        descartar(s, act, c);
        anotar(s, `📴 ${nom(s, act)} perdió su turno.`);
        siguiente(s);
        return true;
      }
      if (s.fase === 'votar' && Object.keys(s.votos).length) { resolver(s); return true; }
      if (s.fase === 'resultado' && s.cambios.length) { s.cambios = []; return true; }
      return false;
    }
    if (!yo) return false; // público

    switch (a.a) {
      case 'proponer': {
        const c = Number(a.c), r = Number(a.r), x = Number(a.x);
        if (s.fase !== 'proponer' || k !== act || !yo.mano.includes(c)) return false;
        if (!espacios(s.mesa).some(e => e.r === r && e.x === x) || !fuentesValidas(s.mesa, c, r, x, a.f)) return false;
        if (pitutosEn(a.f) > yo.pitutos) return false;
        s.propuesta = { c, r, x, f: a.f.slice() };
        s.fase = 'negociar';
        evento(s, 'propuesta');
        return true;
      }
      case 'corregir':
        if (s.fase !== 'negociar' || k !== act) return false;
        s.fase = 'proponer';
        s.propuesta = null;
        return true;
      case 'botar': { // solo si no hay ninguna jugada posible
        const c = Number(a.c);
        if (s.fase !== 'proponer' || k !== act || !yo.mano.includes(c) || hayJugada(s.mesa, yo.mano, yo.pitutos)) return false;
        descartar(s, k, c);
        anotar(s, `🗑️ ${j.nombre} no pudo proponer nada y botó un proyecto.`);
        siguiente(s);
        return true;
      }
      case 'pasar': { // coima: se entrega al tiro y no se devuelve
        const para = Number(a.para), que = String(a.que);
        const otro = seat(s, para);
        if (!['proponer', 'negociar'].includes(s.fase) || para === k || !otro) return false;
        let txt;
        if (que === 'pituto') {
          const comprometidos = s.propuesta && k === act ? pitutosEn(s.propuesta.f) : 0;
          if (yo.pitutos - comprometidos < 1) return false;
          yo.pitutos--; otro.pitutos++; txt = 'un pituto 🤵';
        } else if (que === 'apoyo') {
          if (yo.apoyo < 1) return false;
          yo.apoyo--; otro.apoyo++; txt = 'un apoyo ciudadano 👏';
        } else {
          const i = yo.chantajes.indexOf(Number(que));
          if (i < 0) return false;
          otro.chantajes.push(yo.chantajes.splice(i, 1)[0]); txt = 'un chantaje 📁';
        }
        anotar(s, `💼 ${j.nombre} le pasó ${txt} a ${nom(s, para)}.`);
        evento(s, 'coima');
        return true;
      }
      case 'chantajear': {
        const para = Number(a.para);
        const i = yo.chantajes.indexOf(para);
        if (s.fase !== 'negociar' || i < 0 || para === k || !['si', 'no'].includes(a.pide)) return false;
        if (seat(s, para).apoyo < 1 || s.chantajes.some(c => c.para === para)) return false;
        yo.chantajes.splice(i, 1);
        s.chantajes.push({ de: k, para, pide: a.pide });
        anotar(s, `📁 ${j.nombre} chantajeó a ${nom(s, para)} para que vote ${a.pide === 'si' ? 'SÍ' : 'NO'}.`);
        evento(s, 'chantaje');
        return true;
      }
      case 'aVotar':
        if (s.fase !== 'negociar' || !(k === act || mando)) return false;
        s.fase = 'votar';
        s.votos = {};
        evento(s, 'votar');
        return true;
      case 'votar':
        if (s.fase !== 'votar' || !['si', 'no', 'ausente'].includes(a.v)) return false;
        if (a.v === 'ausente' && yo.apoyo < 1) return false;
        s.votos[k] = a.v;
        if (s.orden.every(o => s.votos[o] || !conectado(s, o))) resolver(s);
        return true;
      case 'cambiar': { // ausente: cambia una carta por una del descarte, o no cambia nada
        if (s.fase !== 'resultado' || s.cambios[0] !== k) return false;
        if (a.no) { s.cambios.shift(); return true; }
        const da = yo.mano.indexOf(Number(a.da)), toma = s.descarte.indexOf(Number(a.toma));
        if (da < 0 || toma < 0) return false;
        const c = yo.mano[da];
        yo.mano[da] = s.descarte[toma];
        s.descarte[toma] = c;
        s.cambios.shift();
        return true;
      }
      case 'siguiente':
        if (s.fase !== 'resultado' || s.cambios.length || !(k === act || ctx.host)) return false;
        siguiente(s);
        return true;
    }
    return false;
  }

  function vista(s, j) {
    if (s.fase === 'sala') return {};
    const k = j ? j.k : null;
    const yo = seat(s, k);
    return {
      ronda: s.ronda, activo: activo(s), dado: s.dado, mesa: s.mesa, valores: valores(s.mesa), propuesta: s.propuesta,
      senadores: s.orden.map(o => ({
        k: o, nombre: nom(s, o), partido: seat(s, o).partido, conectado: conectado(s, o),
        pitutos: seat(s, o).pitutos, apoyo: seat(s, o).apoyo, chantajes: seat(s, o).chantajes.length, voto: !!s.votos[o]
      })),
      chantajesMesa: s.chantajes, miVoto: s.votos[k] || null,
      mano: yo ? yo.mano : null, misChantajes: yo ? yo.chantajes : [],
      sinJugada: !!yo && s.fase === 'proponer' && k === activo(s) && !hayJugada(s.mesa, yo.mano, yo.pitutos),
      res: s.res, cambios: s.cambios, descarte: s.descarte, log: s.log, final: s.final
    };
  }

  // =====================================================================
  //  PANTALLAS
  // =====================================================================
  const plata = n => '$'.repeat(n);
  const sen = (v, k) => v.senadores.find(x => x.k === k) || { nombre: '¿?', partido: 0 };
  const colorSen = (v, k) => PARTIDOS[sen(v, k).partido].color;

  function htmlCarta(c, extra, attrs, gente) {
    const t = CARTAS[c], d = DEPTOS[t.d];
    const el = attrs ? 'button type="button"' : 'div';
    return `<${el} class="pi-carta ${extra || ''}" style="--c:${d.color}" ${attrs || ''}>
      <span class="pi-pegas" title="Sueldos de los 3 cargos que ofrece">${t.pegas.map(p => `<i>${plata(p)}</i>`).join('')}</span>
      <span class="pi-nombre">${esc(t.nombre)}</span>
      <span class="pi-pie"><span>${d.icono}</span>${gente || ''}<b title="Sueldo al que aspiran sus funcionarios">${plata(t.renta)}</b></span></${attrs ? 'button' : 'div'}>`;
  }

  const ANCHO = 112, ALTO = 104;
  function htmlMesa(v, ses) {
    const u = ses.ui;
    const poniendo = v.fase === 'proponer' && v.yo === v.activo && u.carta != null;
    const huecos = poniendo ? espacios(v.mesa) : [];
    const pr = v.propuesta && v.fase !== 'resultado' ? v.propuesta : poniendo && u.pos ? { c: u.carta, r: u.pos.r, x: u.pos.x, f: u.f } : null;
    // Siempre se reserva el borde para que la mesa no salte al elegir una carta
    const borde = espacios(v.mesa);
    const r0 = Math.min(...borde.map(e => e.r)), x0 = Math.min(...borde.map(e => e.x));
    const r1 = Math.max(...borde.map(e => e.r)), x1 = Math.max(...borde.map(e => e.x));
    const donde = e => `left:${(e.x - x0) * ANCHO / 2}px;top:${(e.r - r0) * ALTO}px`;
    const usados = {};
    if (pr) pr.f.forEach(o => { if (o !== 'P') usados[o] = (usados[o] || 0) + 1; });
    return `<div class="pi-mesa" data-z="mesa" style="width:${(x1 - x0 + 2) * ANCHO / 2}px;height:${(r1 - r0 + 1) * ALTO}px">
      ${v.mesa.map((m, i) => `<div class="pi-lugar ${usados[i] ? 'origen' : ''}" style="${donde(m)}">${
        htmlCarta(m.c, '', '', `<span class="pi-gente">${m.fun ? '🧑‍💼' + m.fun : ''}${m.pit ? ' 🤵' + m.pit : ''}${usados[i] ? ` <em>−${usados[i]}</em>` : ''}</span>`)}</div>`).join('')}
      ${huecos.filter(e => !(pr && pr.r === e.r && pr.x === e.x)).map(e =>
        `<button type="button" class="pi-lugar pi-hueco" style="${donde(e)}" data-acc="lugar" data-r="${e.r}" data-x="${e.x}" aria-label="Poner aquí">＋</button>`).join('')}
      ${pr ? `<div class="pi-lugar pi-propuesta" style="${donde(pr)}">${htmlCarta(pr.c, '', '', '<span class="pi-gente">❓</span>')}</div>` : ''}
    </div>`;
  }

  function htmlCabeza(v) {
    const d = DEPTOS[v.dado];
    return `<div class="ronda-tag">Ronda ${v.ronda} de ${RONDAS} · turno de <b>${esc(sen(v, v.activo).nombre)}</b></div>
      <div class="pi-dado" style="--c:${d ? d.color : '#ff4d5e'}">${d
        ? `🎲 El pueblo quiere <b>${d.icono} ${d.nombre}</b><small>Votar SÍ a un proyecto de ese color da +1 👏</small>`
        : '🔥 <b>¡Revolución!</b><small>Votar NO da +1 👏</small>'}</div>`;
  }

  function htmlSenadores(v) {
    return `<div class="pi-senadores">${v.senadores.map(x => {
      const p = PARTIDOS[x.partido];
      const ch = v.chantajesMesa.find(c => c.para === x.k);
      return `<div class="pi-senador ${x.k === v.activo ? 'actual' : ''} ${x.conectado ? '' : 'desconectado'}" style="--c:${p.color}">
        <b>${p.icono} ${esc(x.nombre)}${x.k === v.yo ? ' <small>(tú)</small>' : ''}${x.conectado ? '' : ' 📴'}${v.fase === 'votar' ? (x.voto ? ' ✅' : ' ⏳') : ''}</b>
        <small>${p.sigla}</small>
        <span>👏 ${x.apoyo} · 🤵 ${x.pitutos} · 📁 ${x.chantajes}</span>
        ${ch ? `<em>📁 le exigen votar ${ch.pide === 'si' ? 'SÍ' : 'NO'}</em>` : ''}</div>`;
    }).join('')}</div>`;
  }

  /** Cargos de la propuesta: quién ocupa cada uno. El de turno puede cambiarlos. */
  function htmlCargos(v, pr, editable) {
    const nombreDe = o => (o === 'P' ? '🤵 Pituto' : `🧑‍💼 de «${esc(CARTAS[v.mesa[o].c].nombre)}»`);
    return `<div class="pi-cargos">${CARTAS[pr.c].pegas.map((sueldo, n) => `<label><b>${plata(sueldo)}</b>${editable
      ? `<select data-cargo="${n}">${['P', ...candidatas(v.mesa, pr.r, pr.x, sueldo)].map(o =>
        `<option value="${o}" ${pr.f[n] === o ? 'selected' : ''}>${nombreDe(o)}</option>`).join('')}</select>`
      : `<span>${nombreDe(pr.f[n])}</span>`}</label>`).join('')}</div>`;
  }

  function htmlMano(v, ses, acc, sel) {
    if (!v.mano) return '';
    return `<h3 class="subtitulo">Tus proyectos <small>· valen puntos al final</small></h3>
      <div class="pi-mano">${v.mano.slice().sort((a, b) => a - b).map(c =>
        htmlCarta(c, sel === c ? 'sel' : '', acc ? `data-acc="${acc}" data-c="${c}"` : '')).join('')}</div>`;
  }

  function htmlTratos(v) {
    if (!v.mano) return '';
    const yo = sen(v, v.yo);
    const otros = v.senadores.filter(x => x.k !== v.yo);
    const neg = v.fase === 'negociar';
    return `<section class="card sj-zona"><b>💼 Coimas</b>
        <p class="ayuda">Prometan de palabra lo que quieran. Lo que pasas aquí se entrega al tiro y <b>no se devuelve</b>.</p>
        ${otros.map(o => `<div class="pi-trato" style="--c:${colorSen(v, o.k)}"><span>${esc(o.nombre)}</span>
          <button type="button" class="btn btn-sec btn-chico" data-acc="pasar" data-que="pituto" data-para="${o.k}" ${yo.pitutos ? '' : 'disabled'}>🤵 dar</button>
          <button type="button" class="btn btn-sec btn-chico" data-acc="pasar" data-que="apoyo" data-para="${o.k}" ${yo.apoyo ? '' : 'disabled'}>👏 dar</button></div>`).join('')}
      </section>
      <section class="card sj-zona"><b>📁 Tus chantajes</b>
        ${v.misChantajes.length ? v.misChantajes.map(k => {
          const o = sen(v, k);
          const ya = v.chantajesMesa.some(c => c.para === k);
          const no = k === v.yo ? 'Es sobre ti: guárdalo bien.' : !neg ? 'Se usa cuando haya una propuesta.' : ya ? 'Ya está chantajeado este turno.' : !o.apoyo ? 'No tiene apoyo ciudadano que perder.' : '';
          return `<div class="pi-trato" style="--c:${colorSen(v, k)}"><span>${esc(o.nombre)}</span>${no ? `<small class="ayuda">${no}</small>` : `
            <button type="button" class="btn btn-sec btn-chico" data-acc="chantajear" data-para="${k}" data-pide="si">Que vote 👍</button>
            <button type="button" class="btn btn-sec btn-chico" data-acc="chantajear" data-para="${k}" data-pide="no">Que vote 👎</button>`}</div>`;
        }).join('') : '<p class="ayuda">No te quedan secretos ajenos.</p>'}
        ${v.misChantajes.length ? `<div class="pi-trato"><select data-ui="chQue" aria-label="Chantaje">${v.misChantajes.map(k => `<option value="${k}">📁 ${esc(sen(v, k).nombre)}</option>`).join('')}</select>
          <select data-ui="chPara" aria-label="Para quién">${otros.map(o => `<option value="${o.k}">para ${esc(o.nombre)}</option>`).join('')}</select>
          <button type="button" class="btn btn-sec btn-chico" data-acc="darChantaje">Dar</button></div>` : ''}</section>`;
  }

  function htmlPaso(v, ses) {
    const u = ses.ui;
    const mio = v.yo === v.activo;
    const quien = esc(sen(v, v.activo).nombre);
    const caido = !sen(v, v.activo).conectado;
    const forzar = t => (v.esHost ? `<button type="button" class="btn btn-sec btn-chico centrar" data-acc="forzar">${t}</button>` : '');

    if (v.fase === 'proponer') {
      if (!mio) return `<div class="talla-rol">📜 <b>${quien}</b> está preparando un proyecto. Ofrécele algo… o amenázalo.</div>${caido ? forzar('⏩ Saltar su turno') : ''}`;
      if (v.sinJugada) {
        return `<div class="talla-rol">😬 <b>No te alcanza para llenar los cargos de ningún proyecto.</b><br>Consigue un pituto con alguien o bota una carta.</div>
          ${u.carta != null ? `<button type="button" class="btn btn-primario" data-acc="botar" data-c="${u.carta}">🗑️ Botar la carta elegida</button>` : ''}`;
      }
      if (u.carta == null) return '<div class="talla-rol">📜 <b>Te toca proponer.</b><br>Elige uno de tus proyectos de abajo.</div>';
      if (!u.pos) return '<div class="talla-rol">📍 Ahora toca un <b>＋</b> de la mesa para ponerlo.</div>';
      const pit = pitutosEn(u.f);
      const mal = pit > sen(v, v.yo).pitutos ? `Necesitas ${pit} pitutos y tienes ${sen(v, v.yo).pitutos}.`
        : !fuentesValidas(v.mesa, u.carta, u.pos.r, u.pos.x, u.f) ? 'Estás usando más funcionarios de los que hay en esa carta.' : '';
      return `<div class="talla-rol"><b>¿Quién se queda con las 3 pegas?</b>
          ${htmlCargos(v, { c: u.carta, r: u.pos.r, x: u.pos.x, f: u.f }, true)}${mal ? `<p class="aviso">${mal}</p>` : ''}</div>
        <button type="button" class="btn btn-primario btn-grande" data-acc="proponer" ${mal ? 'disabled' : ''}>📢 Proponer</button>`;
    }
    const pr = v.propuesta;
    const ficha = `<div class="talla-rol"><small>${quien} propone</small><br><b>${DEPTOS[CARTAS[pr.c].d].icono} ${esc(CARTAS[pr.c].nombre)}</b>
      ${v.fase === 'resultado' ? '' : htmlCargos(v, pr, false)}</div>`;

    if (v.fase === 'negociar') {
      return `${ficha}
        ${mio || (caido && v.esHost) ? '<button type="button" class="btn btn-primario btn-grande" data-acc="aVotar">🗳️ ¡A votar!</button>' : `<p class="ayuda centrado">🗣️ Negocien. ${quien} decide cuándo votar.</p>`}
        ${mio ? '<button type="button" class="btn btn-sec btn-chico centrar" data-acc="corregir">✏️ Cambiar la propuesta</button>' : ''}
        ${caido ? forzar('⏩ Saltar su turno') : ''}`;
    }
    if (v.fase === 'votar') {
      const b = (val, cls, ic, t, no) => `<button type="button" class="accion ${cls} ${v.miVoto === val ? 'pi-voto' : ''}" data-acc="votar" data-v="${val}" ${no ? 'disabled' : ''}><i>${ic}</i><span>${t}</span></button>`;
      const ch = v.chantajesMesa.find(c => c.para === v.yo);
      return `${ficha}
        ${ch ? `<p class="aviso">📁 ${esc(sen(v, ch.de).nombre)} te exige votar ${ch.pide === 'si' ? 'SÍ' : 'NO'}. Si no obedeces pierdes 1 👏.</p>` : ''}
        ${v.mano ? `<div class="acciones pi-votos">${b('no', 'accion-tabu', '👎', 'NO')}${b('ausente', 'accion-pase', '✋', 'No voy', !sen(v, v.yo).apoyo)}${b('si', 'accion-ok', '👍', 'SÍ')}</div>
          <p class="ayuda centrado">${v.miVoto ? 'Voto guardado. Puedes cambiarlo mientras falte alguien.' : 'Tu voto es secreto hasta que voten todos.'}${sen(v, v.yo).apoyo ? '' : ' Faltar cuesta 1 👏 y no tienes.'}</p>` : ''}
        ${v.senadores.some(x => x.voto) ? forzar('⏩ Contar sin los que faltan') : ''}`;
    }

    // Resultado
    const r = v.res;
    const VOTO = { si: '👍', no: '👎', ausente: '✋' };
    const turnoCambio = v.cambios[0];
    let pie;
    if (turnoCambio === v.yo && v.cambios.length) {
      pie = `<section class="card sj-zona"><b>✋ Aprovechaste de faltar: puedes cambiar una carta</b>
        <p class="ayuda">Elige una tuya (abajo) y una del descarte.</p>
        <div class="pi-mano">${v.descarte.map(c => htmlCarta(c, u.toma === c ? 'sel' : '', `data-acc="tomar" data-c="${c}"`)).join('')}</div>
        <div class="fila-botones"><button type="button" class="btn btn-sec" data-acc="cambiar" data-no="1">No cambiar</button>
        <button type="button" class="btn btn-primario" data-acc="hacerCambio" ${u.carta != null && u.toma != null ? '' : 'disabled'}>🔄 Cambiar</button></div></section>`;
    } else if (v.cambios.length) pie = `<p class="ayuda centrado">🔄 ${esc(sen(v, turnoCambio).nombre)} está mirando el descarte…</p>${forzar('⏩ Seguir sin cambios')}`;
    else pie = mio || v.esHost ? '<button type="button" class="btn btn-primario btn-grande" data-acc="siguiente">Siguiente ▶</button>' : `<p class="ayuda centrado">⏳ ${quien} pasa al siguiente turno.</p>`;
    return `${ficha}
      <div class="turno-de" style="--c:${r.aprobado ? '#2fd18b' : '#ff4d5e'}"><small>${r.si} sí · ${r.no} no${r.ausentes ? ` · ${r.ausentes} ausente(s)` : ''}</small>
        <strong>${r.aprobado ? '✅ Aprobado' : '❌ Rechazado'}</strong>${r.empate ? '<p>Empate: se tiró la moneda presidencial 🪙</p>' : ''}</div>
      <ul class="pi-res">${v.senadores.map(x => {
        const c = r.cambios[x.k];
        return `<li style="--c:${colorSen(v, x.k)}"><span>${VOTO[r.votos[x.k]] || '➖'}</span><b>${esc(x.nombre)}</b>${c ? `<small>${c.motivos.join(' y ')}</small><em>${c.d > 0 ? '+' : ''}${c.d} 👏</em>` : ''}</li>`;
      }).join('')}</ul>${pie}`;
  }

  function htmlFinal(v) {
    const tope = v.final[0];
    const gan = v.final.filter(f => f.total === tope.total && f.apoyos === tope.apoyos);
    return `<div class="final"><div class="final-emoji">🏛️</div>
      <h2>${gan.length > 1 ? 'Empate' : `¡Gana ${esc(sen(v, tope.k).nombre)}!`}</h2>
      <p class="ayuda">${gan.length > 1 ? 'Gana quien salga electo senador en la vida real.' : esc(PARTIDOS[sen(v, tope.k).partido].nombre)}</p>
      <ul class="ranking">${v.final.map((f, i) => `<li style="--c:${colorSen(v, f.k)}"><span class="rk-pos">${['🥇', '🥈', '🥉'][i] || i + 1}</span>
        <span class="rk-nombre">${esc(sen(v, f.k).nombre)}<small>${DEPTOS.map((d, n) => (f.porDepto[n] ? `${d.icono} ${f.porDepto[n]}` : '')).filter(Boolean).join(' · ')} · 👏 ${f.apoyo} · 🤵 ${f.pitutos}</small></span><b class="rk-pts">${f.total}</b></li>`).join('')}</ul>
      <div class="pi-valores">${htmlValores(v)}</div>
      ${v.esHost ? '<button type="button" class="btn btn-primario btn-grande" data-acc="otraPartida">🔁 Otra partida</button>' : ''}
      <button type="button" class="btn btn-sec" data-ir="#/">🏠 Menú</button></div>`;
  }

  const htmlValores = v => DEPTOS.map((d, i) => `<span style="--c:${d.color}" title="${d.nombre}">${d.icono} ${v.valores[i]}</span>`).join('');

  function limpiarUi(v, ses) {
    const u = ses.ui;
    const turno = [v.ronda, v.activo, v.fase === 'resultado'].join();
    if (u.turno !== turno) { u.turno = turno; u.carta = null; u.pos = null; u.f = null; u.toma = null; }
    if (v.mano && u.carta != null && !v.mano.includes(u.carta)) { u.carta = null; u.pos = null; }
  }

  const sala = App.crearSalaJuego({
    id: ID, nombre: NOMBRE, icono: '🏛️', min: 3,
    nuevo, empezar, accion, vista,
    alSalir(s, j) {
      if (s.fase === 'votar' && Object.keys(s.votos).length && s.orden.every(o => s.votos[o] || !conectado(s, o))) resolver(s);
      if (s.fase === 'resultado') s.cambios = s.cambios.filter(k => k !== j.k);
    },
    htmlSala: v => (v.jugadores.filter(j => j.conectado).length > 5 ? '<p class="aviso">Juegan los primeros 5. Los demás miran.</p>' : '<p class="ayuda">De 3 a 5 jugadores · unos 45 minutos.</p>'),
    firma: () => 'mesa',
    html(v, ses) {
      if (v.fase === 'final') return htmlFinal(v);
      limpiarUi(v, ses);
      const u = ses.ui;
      const eligeMano = v.fase === 'proponer' && v.yo === v.activo ? 'carta' : v.fase === 'resultado' && v.cambios[0] === v.yo ? 'carta' : '';
      return `<div data-z="cabeza" class="sj-zona">${htmlCabeza(v)}${v.mano ? '' : '<p class="ayuda centrado">👀 Estás mirando esta partida.</p>'}</div>
        <div data-z="paso" class="sj-zona">${htmlPaso(v, ses)}</div>
        <div class="pi-marco">${htmlMesa(v, ses)}</div>
        <div data-z="valores" class="pi-valores">${htmlValores(v)}<small>valor actual de cada carta de ese color</small></div>
        <div data-z="mano" class="sj-zona">${htmlMano(v, ses, eligeMano, u.carta)}</div>
        <div data-z="gente" class="sj-zona"><h3 class="subtitulo">Senado</h3>${htmlSenadores(v)}</div>
        <div data-z="tratos" class="sj-zona">${['proponer', 'negociar'].includes(v.fase) ? htmlTratos(v) : ''}</div>
        <details class="pc-log"><summary>📰 Diario de sesiones</summary><ul data-z="log">${v.log.map(l => `<li>${esc(l)}</li>`).join('')}</ul></details>
        <button type="button" class="btn btn-sec btn-chico centrar" data-acc="reglas">📖 Reglas</button>`;
    },
    alPintar(raiz, v, ses) { // la primera vez se centra la mesa
      const marco = raiz.querySelector('.pi-marco');
      if (!marco || ses.ui.marco === marco) return;
      ses.ui.marco = marco;
      marco.scrollLeft = (marco.scrollWidth - marco.clientWidth) / 2;
      marco.scrollTop = (marco.scrollHeight - marco.clientHeight) / 2;
    },
    clic(acc, d, v, ses) {
      const u = ses.ui;
      switch (acc) {
        case 'carta': {
          const c = Number(d.c);
          u.carta = u.carta === c ? null : c;
          if (u.carta == null) u.pos = null;
          else if (u.pos) u.f = autollenar(v.mesa, u.carta, u.pos.r, u.pos.x);
          else if (v.fase === 'proponer') { // la mesa queda más arriba que la mano
            sala.pintar();
            ses.raiz.querySelector('.pi-marco').scrollIntoView({ behavior: 'smooth', block: 'center' });
            return true;
          }
          break;
        }
        case 'pasar':
          return !confirm(`¿Darle ${d.que === 'pituto' ? 'un pituto 🤵' : 'un apoyo 👏'} a ${sen(v, Number(d.para)).nombre}? No se devuelve.`);
        case 'lugar':
          u.pos = { r: Number(d.r), x: Number(d.x) };
          u.f = autollenar(v.mesa, u.carta, u.pos.r, u.pos.x);
          break;
        case 'tomar': u.toma = Number(d.c); break;
        case 'hacerCambio': sala.hacer({ a: 'cambiar', da: u.carta, toma: u.toma }); return true;
        case 'proponer': sala.hacer({ a: 'proponer', c: u.carta, r: u.pos.r, x: u.pos.x, f: u.f }); return true;
        case 'darChantaje': {
          const q = n => ses.raiz.querySelector(`[data-ui="${n}"]`).value;
          sala.hacer({ a: 'pasar', que: q('chQue'), para: q('chPara') });
          return true;
        }
        default: return false;
      }
      sala.pintar();
      return true;
    },
    cambio(el, v, ses) {
      if (el.dataset.cargo === undefined) return;
      ses.ui.f[Number(el.dataset.cargo)] = el.value === 'P' ? 'P' : Number(el.value);
      sala.pintar();
    },
    alEvento(tipo, v, app) {
      if (tipo === 'aprobado') app.sonido.ok();
      else if (tipo === 'rechazado') app.sonido.error();
      else if (tipo === 'final') app.sonido.victoria();
      else if (tipo === 'chantaje' || tipo === 'coima') app.sonido.pase();
      else if ((tipo === 'turno' && v.activo === v.yo) || tipo === 'votar') { app.sonido.tick(); vibrar(80); }
    },
    registrar(s, app) {
      const t = s.final[0];
      app.registrarPartida(ID, NOMBRE,
        s.final.map(f => ({ id: ID + ':' + f.k, nombre: nom(s, f.k), color: PARTIDOS[seat(s, f.k).partido].color, puntos: f.total })),
        s.final.filter(f => f.total === t.total && f.apoyos === t.apoyos).map(f => ID + ':' + f.k));
    }
  });

  const REGLAS = `
    <h3>🎯 Objetivo</h3>
    <p>Eres senador o senadora de Pitutolandia. Tras ${RONDAS} rondas gana quien tenga más puntos: haz crecer los departamentos
      de los proyectos que <b>guardas en la mano</b>.</p>
    <h3>🃏 Las cartas</h3>
    <ul>
      <li><b>Arriba</b>: los sueldos ($, $$ o $$$) de los 3 cargos que ofrece el proyecto.</li>
      <li><b>Abajo</b>: su departamento y el sueldo al que <b>aspiran</b> los funcionarios que ya trabajan ahí.</li>
      <li>🧑‍💼 funcionarios · 🤵 pitutos (comodines tuyos, sirven para cualquier cargo).</li>
    </ul>
    <h3>🔁 Cada turno</h3>
    <ol>
      <li><b>Dado del pueblo:</b> dice qué departamento quiere la gente, o si hay revolución 🔥.</li>
      <li><b>Proponer:</b> pones una carta tocando otra de la mesa y llenas sus 3 cargos con funcionarios de cartas vecinas que aspiren
        justo a ese sueldo, o con tus pitutos.</li>
      <li><b>Negociar:</b> todos opinan, prometen y coimean con pitutos 🤵, apoyo 👏 o chantajes 📁. Los proyectos de la mano no se
        transan. Las promesas no obligan a nadie.</li>
      <li><b>Votar</b> en secreto: SÍ, NO o faltar (solo si tienes 👏). Los empates se deciden a la suerte.</li>
      <li><b>Opinión pública:</b> se reparten y quitan apoyos.</li>
    </ol>
    <p>Si se aprueba, los trabajadores se cambian de pega. Si se rechaza, la carta se descarta y todos quedan donde estaban.</p>
    <h3>👏 Apoyo ciudadano</h3>
    <ul>
      <li><b>+1</b> por votar SÍ a un proyecto del departamento que salió en el dado.</li>
      <li><b>+1</b> por votar NO durante la revolución.</li>
      <li><b>−1</b> por faltar (a cambio puedes cambiar una carta tuya por una del descarte).</li>
      <li><b>−1</b> por no obedecer un chantaje. Faltar también es desobedecer.</li>
    </ul>
    <h3>📁 Chantajes</h3>
    <p>Partes con un secreto de cada rival. Al usarlo le exiges votar SÍ o NO. Solo un chantaje por persona en cada turno, y no sirve
      contra quien no tiene 👏. Se gasta, funcione o no.</p>
    <h3>🏆 Puntaje final</h3>
    <ul>
      <li>Cada grupo de cartas vecinas del mismo color vale <b>cartas × trabajadores</b>. La suma es el valor del departamento.</li>
      <li>Cada proyecto en tu mano vale lo que valga su departamento.</li>
      <li>Cada 👏 y cada 🤵 que te sobre vale ${VALE}. En empate gana quien tenga más 👏.</li>
    </ul>`;

  App.registrarJuego({
    id: ID, nombre: NOMBRE, icono: '🏛️', color: '#ff8a3d',
    descripcion: 'Senadores, coimas y chantajes. Aprueba proyectos absurdos y acomoda a tus pitutos.',
    jugadores: '3 a 5 · varios celulares',
    reglas: REGLAS,
    abrir(app) {
      if (location.hash.split('/')[3] === 'sala') { app.setTitulo(NOMBRE + ' · Sala'); return sala.anfitrion(app); }
      app.render(`<div class="sj sj-pituto">
        <section class="card reglas"><h2>🏛️ ${NOMBRE}</h2>
          <p>Propón proyectos de ley absurdos, reparte pegas, coimea, chantajea y vota. Gana quien termine con los
            proyectos más inflados… con plata de todos.</p>
          <button type="button" class="link" id="reglas">📖 Ver reglas</button></section>
        <p class="ayuda">De <b>3 a 5 jugadores</b>, cada uno con su celular: las cartas y los votos son secretos. Mejor si están en la misma
          pieza, para negociar a gritos.</p>
        <button type="button" class="btn btn-primario btn-grande" id="online">📡 Crear sala ▶</button>
        <button type="button" class="btn btn-sec" data-ir="#/unirse">🔗 Unirse a una sala</button></div>`, raiz => {
        raiz.querySelector('#reglas').addEventListener('click', () => app.mostrarReglas(ID));
        raiz.querySelector('#online').addEventListener('click', () => { app.sonido.desbloquear(); sala.salaNueva(); app.ir('#/juego/' + ID + '/sala'); });
      });
    }
  });
  App.salasJuegos[ID].motor = { CARTAS, nuevo, empezar, accion, vista, espacios, autollenar, pitutosEn, hayJugada, activo, valores };
})();
