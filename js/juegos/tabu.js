/*
 * "No lo Digas": describe la palabra sin decir las prohibidas.
 * Flujo: Ajustes → Antes del turno → Turno (cronómetro) → Resumen → ... → Final
 */
(function () {
  'use strict';
  const { Store, esc, barajar, vibrar, mantenerPantalla } = App.util;

  // ---------- Datos ----------
  const CATS = (window.TABU_CATEGORIAS || []).map(c => ({
    id: c.id,
    nombre: c.nombre,
    icono: c.icono,
    cartas: c.cartas.split('\n').map(l => l.trim()).filter(Boolean).map(l => {
      const [nombres, prohibidas = '', img = ''] = l.split('|');
      const [palabra, ...alias] = nombres.split('=').map(s => s.trim()).filter(Boolean);
      return {
        palabra,
        alias,                   // otros nombres (ej. título en inglés/japonés): se muestran y también están prohibidos
        prohibidas: prohibidas.split(',').map(s => s.trim()).filter(Boolean),
        img: img.trim() || null  // título de Wikipedia (en inglés) para mostrar una imagen de ayuda
      };
    })
  }));
  const catPorId = id => CATS.find(c => c.id === id);

  // ---------- Imágenes de ayuda (desde Wikipedia, solo si hay internet) ----------
  const imgListas = {};   // título → url ya resuelta (o '' si no hay)
  const imgPedidas = {};  // título → promesa en curso
  function urlImagen(titulo) {
    if (!imgPedidas[titulo]) {
      imgPedidas[titulo] = fetch('https://en.wikipedia.org/api/rest_v1/page/summary/' +
          encodeURIComponent(titulo.replace(/ /g, '_')))
        .then(r => r.ok ? r.json() : null)
        .then(d => (d && d.thumbnail && d.thumbnail.source) || '')
        .catch(() => { delete imgPedidas[titulo]; return ''; })
        .then(url => (imgListas[titulo] = url));
    }
    return imgPedidas[titulo];
  }
  /** HTML del hueco para la imagen de una carta (vacío si la carta no tiene). */
  function htmlImagen(c) {
    if (!c.img || imgListas[c.img] === '') return '';
    const src = imgListas[c.img];
    return `<div class="carta-img${src ? ' lista' : ''}"><img alt="" data-wiki="${esc(c.img)}"${src ? ` src="${esc(src)}"` : ''}></div>`;
  }
  /** Busca las imágenes pendientes dentro de raiz y las carga. */
  function cargarImagenes(raiz) {
    (raiz || document).querySelectorAll('img[data-wiki]:not([src])').forEach(el => {
      urlImagen(el.dataset.wiki).then(url => {
        const caja = el.parentNode;
        if (!url) { if (caja) caja.remove(); return; }
        el.onload = () => caja && caja.classList.add('lista');
        el.onerror = () => caja && caja.remove();
        el.src = url;
      });
    });
  }

  const FINES = {
    r3: { tipo: 'rondas', valor: 3, label: '3 rondas' },
    r5: { tipo: 'rondas', valor: 5, label: '5 rondas' },
    p20: { tipo: 'puntos', valor: 20, label: 'A 20 pts' },
    p30: { tipo: 'puntos', valor: 30, label: 'A 30 pts' }
  };
  const CONFIG_DEF = {
    categorias: CATS.map(c => c.id),
    duracion: 60,
    fin: 'r3',
    pases: 3,          // -1 = ilimitados
    tabuResta: true,
    paseResta: false,
    prohibidas: 5,     // cuántas prohibidas mostrar por carta (-1 = todas las que tenga)
    voz: false         // 🎤 escuchar y avisar si se dice la palabra o una prohibida (no marca nada solo)
  };
  const ESTADOS = {
    ok: { icono: '✓', texto: 'Correcta' },
    tabu: { icono: '✗', texto: 'Tabú' },
    pase: { icono: '⏭', texto: 'Pasada' },
    pendiente: { icono: '…', texto: 'Sin terminar' }
  };
  const CICLO = ['ok', 'tabu', 'pase', 'pendiente'];

  let app = null;
  let partida = null;

  // ---------- Configuración y partida ----------
  function cargarConfig() {
    const cfg = Object.assign({}, CONFIG_DEF, Store.get('tabu.config', {}));
    cfg.categorias = (cfg.categorias || []).filter(id => catPorId(id));
    if (!FINES[cfg.fin]) cfg.fin = CONFIG_DEF.fin;
    if (![3, 5, -1].includes(cfg.prohibidas)) cfg.prohibidas = CONFIG_DEF.prohibidas;
    return cfg;
  }

  function guardarPartida() { Store.set('tabu.partida', partida); }

  function partidaGuardada() {
    const p = Store.get('tabu.partida', null);
    if (!p || p.terminada || !Array.isArray(p.equipos)) return null;
    if (!p.equipos.every(e => app.equipo(e.id))) return null; // cambiaron los equipos
    return p;
  }

  /** Actualiza nombres/colores por si se editaron los equipos entre turnos. */
  function refrescarEquipos() {
    partida.equipos.forEach(e => {
      const real = app.equipo(e.id);
      if (real) { e.nombre = real.nombre; e.color = real.color; }
    });
  }

  function nuevaPartida(cfg) {
    partida = {
      config: cfg,
      equipos: app.equipos.map(e => ({ id: e.id, nombre: e.nombre, color: e.color })),
      puntos: {},
      turno: 0,
      mazo: nuevoMazo(cfg.categorias),
      historial: [],
      desempate: false,
      terminada: false
    };
    partida.equipos.forEach(e => { partida.puntos[e.id] = 0; });
    guardarPartida();
  }

  const nEquipos = () => partida.equipos.length;
  const equipoActual = () => partida.equipos[partida.turno % nEquipos()];
  const rondaActual = () => Math.floor(partida.turno / nEquipos()) + 1;
  /** Quién describe: rota entre los integrantes del equipo turno a turno. */
  const quienDescribe = () => {
    const real = app.equipo(equipoActual().id);
    const gente = (real && real.integrantes) || [];
    return gente.length ? gente[(rondaActual() - 1) % gente.length] : null;
  };

  // ---------- Mazo (evita repetir cartas entre partidas) ----------
  function nuevoMazo(categorias) {
    const vistas = new Set(Store.get('tabu.vistas', []));
    const todas = [];
    categorias.forEach(cid => {
      const c = catPorId(cid);
      if (c) c.cartas.forEach((_, i) => todas.push(cid + ':' + i));
    });
    let frescas = todas.filter(k => !vistas.has(k));
    if (frescas.length < 20) {
      // Se acabaron las nuevas: se vuelven a habilitar las de estas categorías
      const set = new Set(todas);
      Store.set('tabu.vistas', [...vistas].filter(k => !set.has(k)));
      frescas = todas;
    }
    return barajar(frescas);
  }

  /** Saca la siguiente carta del mazo de la partida p (la renueva si se acaba). */
  function sacarCarta(p) {
    if (!p.mazo.length) p.mazo = nuevoMazo(p.config.categorias);
    const clave = p.mazo.pop();
    const vistas = Store.get('tabu.vistas', []);
    vistas.push(clave);
    Store.set('tabu.vistas', vistas);
    const [cid, i] = clave.split(':');
    const cat = catPorId(cid);
    const carta = cat && cat.cartas[+i];
    if (!carta) return sacarCarta(p); // por si el banco de palabras cambió
    // Si la carta trae más prohibidas de las pedidas, se eligen al azar (así cada vez sale distinta)
    const cuantas = p.config.prohibidas === -1 || !p.config.prohibidas ? carta.prohibidas.length : p.config.prohibidas;
    const prohibidas = carta.prohibidas.length > cuantas
      ? barajar(carta.prohibidas.map((x, k) => k)).slice(0, cuantas).sort((a, b) => a - b).map(k => carta.prohibidas[k])
      : carta.prohibidas;
    return { clave, categoria: cat.nombre, icono: cat.icono, palabra: carta.palabra, alias: carta.alias, prohibidas, img: carta.img };
  }

  function puntosDe(cartas, cfg) {
    return cartas.reduce((t, c) => t +
      (c.estado === 'ok' ? 1 : 0) +
      (c.estado === 'tabu' && cfg.tabuResta ? -1 : 0) +
      (c.estado === 'pase' && cfg.paseResta ? -1 : 0), 0);
  }

  const signo = n => (n > 0 ? '+' + n : String(n));

  // ---------- Componentes ----------
  function segmentado(grupo, opciones, actual) {
    return `<div class="seg" data-grupo="${grupo}">${opciones.map(o =>
      `<button type="button" data-v="${o.v}" class="${String(o.v) === String(actual) ? 'on' : ''}">${o.l}</button>`).join('')}</div>`;
  }

  function miniMarcador(resaltarId) {
    return `<div class="mini-marcador">${partida.equipos.map(e => `
      <div class="mm-item ${e.id === resaltarId ? 'actual' : ''}" style="--c:${e.color}">
        <span>${esc(e.nombre)}</span><b>${partida.puntos[e.id]}</b>
      </div>`).join('')}</div>`;
  }

  /** Si la voz está activada, pide el permiso del micrófono al empezar. Si lo niegan, se juega sin voz. */
  function permisoVoz(config) {
    if (!config.voz || !App.voz || !App.voz.disponible()) return Promise.resolve();
    return App.voz.pedirPermiso().then(ok => {
      if (!ok) {
        config.voz = false;
        guardarPartida();
        alert('No se dio permiso para usar el micrófono: esta partida se juega sin avisos por voz.');
      }
    });
  }

  // ---------- Pantalla: ajustes ----------
  function pantallaConfig() {
    const cfg = cargarConfig();
    const pendiente = partidaGuardada();

    app.render(`
      ${pendiente ? `
        <div class="aviso">
          <span>Tienes una partida a medias (ronda ${Math.floor(pendiente.turno / pendiente.equipos.length) + 1}).</span>
          <button class="btn btn-primario btn-chico" id="continuar">Continuar ▶</button>
        </div>` : ''}

      <section class="card reglas">
        <h2>🤐 No lo Digas</h2>
        <p>Una persona describe la palabra a su equipo <b>sin decir las palabras prohibidas</b>
        (ni la palabra misma, ni partes de ella, ni gestos tipo mímica). Un integrante de otro equipo vigila:
        si se escapa una prohibida, ¡aprieta <b>Tabú</b>!</p>
        <button type="button" class="btn btn-sec btn-chico" data-reglas>📖 Reglas completas</button>
      </section>

      <h3 class="subtitulo">Categorías <small id="cuenta"></small></h3>
      <div class="fila-mini">
        <button type="button" class="link" id="todas">Todas</button> ·
        <button type="button" class="link" id="ninguna">Ninguna</button>
      </div>
      <div class="chips">${CATS.map(c => `
        <button type="button" class="chip ${cfg.categorias.includes(c.id) ? 'on' : ''}" data-cat="${c.id}">
          ${c.icono} ${esc(c.nombre)} <small>${c.cartas.length}</small>
        </button>`).join('')}
      </div>

      <h3 class="subtitulo">Tiempo por turno</h3>
      ${segmentado('duracion', [45, 60, 90, 120].map(v => ({ v, l: v + 's' })), cfg.duracion)}

      <h3 class="subtitulo">Fin de la partida</h3>
      ${segmentado('fin', Object.entries(FINES).map(([v, f]) => ({ v, l: f.label })), cfg.fin)}

      <h3 class="subtitulo">Prohibidas por carta</h3>
      ${segmentado('prohibidas', [{ v: 3, l: '3 · fácil' }, { v: 5, l: '5 · normal' }, { v: -1, l: 'Todas · difícil' }], cfg.prohibidas)}
      <p class="ayuda">Muchas cartas tienen más de 5 prohibidas: en cada partida se eligen al azar.</p>

      <h3 class="subtitulo">Pases por turno</h3>
      ${segmentado('pases', [{ v: 0, l: 'Ninguno' }, { v: 3, l: '3' }, { v: 5, l: '5' }, { v: -1, l: '∞' }], cfg.pases)}

      <div class="opciones">
        <label class="switch"><input type="checkbox" id="tabuResta" ${cfg.tabuResta ? 'checked' : ''}><span></span> Decir una prohibida resta 1 punto</label>
        <label class="switch"><input type="checkbox" id="paseResta" ${cfg.paseResta ? 'checked' : ''}><span></span> Pasar resta 1 punto</label>
        <label class="switch"><input type="checkbox" id="sonido" ${app.sonido.activo ? 'checked' : ''}><span></span> Sonido</label>
      </div>

      <h3 class="subtitulo">🎤 Reconocimiento de voz <small>(opcional, beta)</small></h3>
      ${App.voz && App.voz.disponible() ? `
      <div class="opciones">
        <label class="switch"><input type="checkbox" id="voz" ${cfg.voz ? 'checked' : ''}><span></span> Avisar por voz si se dice la palabra o una prohibida</label>
      </div>
      <p class="ayuda">La voz <b>no marca nada sola</b>: solo avisa, y ustedes deciden si apretar ✓ o ✗ (podría haber escuchado mal).
      Con <b>varios celulares</b>: si quien describe dice una prohibida o la palabra, se avisa a quien vigila, a los rivales y
      a quienes adivinan; si quien adivina dice la palabra, se le avisa a quien describe.
      Con <b>un solo celular</b> el aviso aparece en la pantalla.</p>`
      : '<p class="ayuda">Tu navegador no permite reconocimiento de voz. Prueba con Chrome (celular o PC).</p>'}

      <h3 class="subtitulo">Equipos</h3>
      <div class="equipos-resumen-chips">${app.chipsEquipos()}</div>
      <button type="button" class="btn btn-sec btn-chico" data-ir="#/equipos">✏️ Editar equipos</button>

      <button type="button" class="btn btn-primario btn-grande" id="jugar">📱 ¡Jugar! <small>(un celular, pasándolo)</small></button>
      <button type="button" class="btn btn-sec btn-grande" id="online">📡 Cada uno con su celular</button>
      <p class="ayuda centrado">Crea una sala y los demás entran desde su celular con un código o QR.</p>
    `, raiz => {
      const $ = s => raiz.querySelector(s);
      $('[data-reglas]').addEventListener('click', () => app.mostrarReglas('tabu'));
      const guardar = () => Store.set('tabu.config', cfg);
      const actualizarCuenta = () => {
        const total = cfg.categorias.reduce((t, id) => t + catPorId(id).cartas.length, 0);
        $('#cuenta').textContent = `· ${total} palabras`;
      };
      const pintarChips = () => raiz.querySelectorAll('.chip').forEach(ch =>
        ch.classList.toggle('on', cfg.categorias.includes(ch.dataset.cat)));
      actualizarCuenta();

      raiz.querySelectorAll('.chip').forEach(ch => ch.addEventListener('click', () => {
        const id = ch.dataset.cat;
        cfg.categorias = cfg.categorias.includes(id)
          ? cfg.categorias.filter(x => x !== id)
          : cfg.categorias.concat(id);
        pintarChips(); actualizarCuenta(); guardar();
      }));
      $('#todas').addEventListener('click', () => { cfg.categorias = CATS.map(c => c.id); pintarChips(); actualizarCuenta(); guardar(); });
      $('#ninguna').addEventListener('click', () => { cfg.categorias = []; pintarChips(); actualizarCuenta(); guardar(); });

      raiz.querySelectorAll('.seg').forEach(seg => seg.addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        const g = seg.dataset.grupo;
        cfg[g] = g === 'fin' ? b.dataset.v : Number(b.dataset.v);
        seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
        guardar();
      }));

      $('#tabuResta').addEventListener('change', e => { cfg.tabuResta = e.target.checked; guardar(); });
      $('#paseResta').addEventListener('change', e => { cfg.paseResta = e.target.checked; guardar(); });
      $('#sonido').addEventListener('change', e => { app.sonido.activo = e.target.checked; });
      ['voz'].forEach(k => {
        const el = $('#' + k);
        if (el) el.addEventListener('change', e => { cfg[k] = e.target.checked; guardar(); });
      });

      if (pendiente) {
        $('#continuar').addEventListener('click', () => {
          partida = pendiente;
          refrescarEquipos();
          permisoVoz(partida.config).then(pantallaPreTurno);
        });
      }

      $('#jugar').addEventListener('click', () => {
        if (!cfg.categorias.length) { alert('Elige al menos una categoría.'); return; }
        if (pendiente && !confirm('Se perderá la partida a medias. ¿Empezar una nueva?')) return;
        app.sonido.desbloquear();
        nuevaPartida(Object.assign({}, cfg));
        permisoVoz(partida.config).then(pantallaPreTurno);
      });

      $('#online').addEventListener('click', () => {
        if (!cfg.categorias.length) { alert('Elige al menos una categoría.'); return; }
        app.sonido.desbloquear();
        Store.quitar('tabu.online'); // sala nueva (una recarga de #/sala sí recupera la anterior)
        app.ir('#/sala');
      });
    });
  }

  // ---------- Pantalla: antes del turno ----------
  function pantallaPreTurno() {
    const eq = equipoActual();
    const describe = quienDescribe();
    const fin = FINES[partida.config.fin];
    const textoRonda = fin.tipo === 'rondas'
      ? `Ronda ${rondaActual()} de ${Math.max(fin.valor, rondaActual())}`
      : `Ronda ${rondaActual()} · Meta: ${fin.valor} pts`;

    app.render(`
      <div class="pre-turno">
        <div class="ronda-tag">${textoRonda}</div>
        ${partida.desempate ? '<div class="aviso aviso-centro">⚔️ ¡Empate! Ronda de desempate</div>' : ''}
        ${miniMarcador(eq.id)}
        <div class="turno-de" style="--c:${eq.color}">
          <small>Le toca a</small>
          <strong>${esc(eq.nombre)}</strong>
          ${describe ? `<div class="describe">🗣️ Describe: <b>${esc(describe)}</b></div>` : ''}
        </div>
        <p class="ayuda centrado">
          📱 Pásenle el aparato a ${describe ? esc(describe) : 'quien va a describir'}.<br>
          👀 Alguien de otro equipo vigile las palabras prohibidas.
        </p>
        <button type="button" class="btn btn-primario btn-gigante" id="empezar" style="--c:${eq.color}">
          ¡Empezar! <small>${partida.config.duracion}s</small>
        </button>
        <div class="fila-botones">
          <button type="button" class="btn btn-sec btn-chico" id="reglas">📖 Reglas</button>
          <button type="button" class="btn btn-sec btn-chico" id="terminar">Terminar partida aquí</button>
        </div>
      </div>
    `, raiz => {
      raiz.querySelector('#reglas').addEventListener('click', () => app.mostrarReglas('tabu'));
      raiz.querySelector('#empezar').addEventListener('click', () => {
        app.sonido.desbloquear();
        pantallaTurno();
      });
      raiz.querySelector('#terminar').addEventListener('click', () => {
        if (confirm('¿Terminar la partida ahora? Gana quien vaya primero.')) pantallaFinal();
      });
    });
  }

  // ---------- Pantalla: turno en juego ----------
  function pantallaTurno() {
    const cfg = partida.config;
    const eq = equipoActual();
    const total = cfg.duracion * 1000;
    const cartas = [];          // { ...carta, estado }
    let actual = null;
    let pasesUsados = 0;
    let restante = total;
    let ultimo = performance.now();
    let pausado = false;
    let terminado = false;
    let ultimoTick = null;
    let bloqueadoHasta = 0;
    let intervalo = null;
    let liberarPantalla = null;

    app.setModoJuego(true);
    app.setGuardia(() => confirm('¿Salir? Se pierden los puntos de este turno.'));

    app.render(`
      <div class="juego" style="--c:${eq.color}">
        <div class="juego-top">
          <div class="juego-equipo">${esc(eq.nombre)}${quienDescribe() ? ` · <small>${esc(quienDescribe())}</small>` : ''}</div>
          <div class="reloj" id="reloj">${cfg.duracion}</div>
          <div class="juego-pts"><b id="pts">0</b><small>pts</small></div>
          <button type="button" class="btn-icono" id="pausa" aria-label="Pausa">⏸</button>
        </div>
        <div class="barra-tiempo"><div id="barra"></div></div>
        <div class="voz-aviso oculto" id="voz"></div>

        <div class="carta-zona" id="zona"><div class="carta" id="carta"></div></div>

        <div class="acciones">
          <button type="button" class="accion accion-tabu" id="b-tabu"><i>✗</i><span>Tabú</span></button>
          <button type="button" class="accion accion-pase" id="b-pase"><i>⏭</i><span>Pasar <small id="pases"></small></span></button>
          <button type="button" class="accion accion-ok" id="b-ok"><i>✓</i><span>¡Correcto!</span></button>
        </div>
        <div class="atajos">Teclado: → o Espacio = correcto · ← = pasar · ↓ = tabú · P = pausa</div>

        <div class="overlay oculto" id="overlay"></div>
      </div>
    `, raiz => {
      const $ = s => raiz.querySelector(s);
      const juego = $('.juego');
      const cartaEl = $('#carta');
      const zona = $('#zona');
      const overlay = $('#overlay');

      const puedePasar = () => cfg.pases === -1 || pasesUsados < cfg.pases;

      function pintarEstado() {
        $('#pts').textContent = puntosDe(cartas, cfg);
        $('#pases').textContent = cfg.pases === -1 ? '' : `(${cfg.pases - pasesUsados})`;
        $('#b-pase').disabled = !puedePasar();
      }

      function mostrarCarta() {
        actual = Object.assign(sacarCarta(partida), { estado: 'pendiente' });
        cartas.push(actual);
        cartaEl.innerHTML = `
          <div class="carta-cat">${actual.icono} ${esc(actual.categoria)}</div>
          <div class="carta-palabra">${esc(actual.palabra)}</div>
          ${actual.alias && actual.alias.length ? `<div class="carta-alias">${actual.alias.map(esc).join(' · ')}</div>` : ''}
          ${htmlImagen(actual)}
          <div class="carta-sep">no puedes decir</div>
          <ul class="carta-prohibidas">${actual.prohibidas.map(p => `<li>${esc(p)}</li>`).join('')}</ul>`;
        cargarImagenes(cartaEl);
        cartaEl.classList.remove('entra');
        void cartaEl.offsetWidth; // reinicia la animación
        cartaEl.classList.add('entra');
      }

      // 🎤 Voz (opcional)
      const usaVoz = cfg.voz && App.voz && App.voz.disponible();
      let oido = null, avisoVoz = null;
      const vozEl = $('#voz');
      function mostrarVoz(texto, clase) {
        vozEl.textContent = texto;
        vozEl.className = 'voz-aviso ' + (clase || '');
        clearTimeout(avisoVoz);
        if (clase) avisoVoz = setTimeout(() => { vozEl.className = 'voz-aviso'; vozEl.textContent = '🎤 Escuchando…'; }, 4000);
      }
      function encenderVoz() {
        if (!usaVoz || oido) return;
        mostrarVoz('🎤 Escuchando…');
        oido = App.voz.escuchar({
          alTexto(texto) {
            if (terminado || pausado || !actual) return;
            // Solo avisa (una vez por término y carta); las personas deciden si es ✓ o ✗
            const avisados = actual.avisosVoz || (actual.avisosVoz = []);
            const nuevo = App.voz.detectar(texto, actual).find(d => !avisados.includes(d.termino));
            if (!nuevo) return;
            avisados.push(nuevo.termino);
            vibrar([80, 50, 80]);
            app.sonido.pase();
            if (nuevo.tipo === 'prohibida') {
              mostrarVoz(`⚠️ Se escuchó «${nuevo.termino}» (prohibida) — ¿Tabú?`, 'voz-tabu');
            } else {
              mostrarVoz(`🎤 Se escuchó «${nuevo.termino}» — si lo adivinaron ✓, si lo dijo quien describe ✗`, 'voz-ok');
            }
          },
          alError(tipo) {
            oido = null;
            mostrarVoz(tipo === 'permiso' ? '🎤 Sin permiso de micrófono' : '🎤 La voz dejó de funcionar', 'voz-error');
          }
        });
      }
      function apagarVoz() { if (oido) { oido.detener(); oido = null; } }

      function marcar(estado) {
        if (terminado || pausado) return false;
        const ahora = performance.now();
        if (ahora < bloqueadoHasta) return false; // evita doble toque
        if (estado === 'pase' && !puedePasar()) { vibrar(80); return false; }
        bloqueadoHasta = ahora + 300;

        actual.estado = estado;
        if (estado === 'pase') pasesUsados++;
        if (estado === 'ok') { app.sonido.ok(); vibrar(25); }
        if (estado === 'tabu') { app.sonido.error(); vibrar([60, 40, 60]); }
        if (estado === 'pase') { app.sonido.pase(); vibrar(15); }

        zona.classList.remove('flash-ok', 'flash-tabu', 'flash-pase');
        void zona.offsetWidth;
        zona.classList.add('flash-' + estado);

        mostrarCarta();
        if (oido) oido.olvidar(); // lo ya escuchado no cuenta para la carta nueva
        pintarEstado();
        return true;
      }

      function tick() {
        if (pausado || terminado) return;
        const ahora = performance.now();
        restante -= ahora - ultimo;
        ultimo = ahora;
        const seg = Math.max(0, Math.ceil(restante / 1000));
        $('#reloj').textContent = seg;
        $('#barra').style.width = Math.max(0, (restante / total) * 100) + '%';
        juego.classList.toggle('apurado', seg <= 10);
        if (seg <= 5 && seg > 0 && seg !== ultimoTick) { ultimoTick = seg; app.sonido.tick(); }
        if (restante <= 0) finDelTiempo();
      }

      function finDelTiempo() {
        terminado = true;
        apagarVoz();
        clearInterval(intervalo);
        app.sonido.fin();
        vibrar([300, 120, 300]);
        overlay.innerHTML = `
          <div class="overlay-caja">
            <div class="overlay-emoji">⏰</div>
            <h2>¡Tiempo!</h2>
            <p>La última palabra (<b>${esc(actual.palabra)}</b>) no cuenta, salvo que la hayan adivinado justo antes del pitazo.</p>
            <button type="button" class="btn btn-primario btn-grande" id="ver-resumen">Ver resumen</button>
          </div>`;
        overlay.classList.remove('oculto');
        overlay.querySelector('#ver-resumen').addEventListener('click', () => pantallaResumen(eq, cartas));
      }

      function pausar() {
        if (terminado || pausado) return;
        pausado = true;
        apagarVoz();
        overlay.innerHTML = `
          <div class="overlay-caja">
            <div class="overlay-emoji">⏸</div>
            <h2>Pausa</h2>
            <p>Quedan ${Math.ceil(restante / 1000)} segundos.</p>
            <button type="button" class="btn btn-primario btn-grande" id="reanudar">▶ Reanudar</button>
            <button type="button" class="btn btn-sec" id="ver-reglas">📖 Ver reglas</button>
            <button type="button" class="btn btn-sec" id="cortar">Terminar turno ahora</button>
            <button type="button" class="btn btn-sec" id="salir">Salir al menú</button>
          </div>`;
        overlay.classList.remove('oculto');
        overlay.querySelector('#reanudar').addEventListener('click', reanudar);
        overlay.querySelector('#ver-reglas').addEventListener('click', () => app.mostrarReglas('tabu'));
        overlay.querySelector('#cortar').addEventListener('click', () => {
          terminado = true;
          apagarVoz();
          pantallaResumen(eq, cartas);
        });
        overlay.querySelector('#salir').addEventListener('click', () => app.ir('#/'));
      }

      function reanudar() {
        if (!pausado) return;
        pausado = false;
        ultimo = performance.now();
        overlay.classList.add('oculto');
        encenderVoz();
      }

      $('#b-ok').addEventListener('click', () => marcar('ok'));
      $('#b-tabu').addEventListener('click', () => marcar('tabu'));
      $('#b-pase').addEventListener('click', () => marcar('pase'));
      $('#pausa').addEventListener('click', () => (pausado ? reanudar() : pausar()));

      const teclas = e => {
        if (e.repeat || document.querySelector('dialog[open]')) return; // reglas abiertas
        const k = e.key;
        if (k === 'ArrowRight' || k === ' ' || k === 'Enter') { e.preventDefault(); if (!pausado) marcar('ok'); }
        else if (k === 'ArrowLeft') { e.preventDefault(); marcar('pase'); }
        else if (k === 'ArrowDown' || k === 't' || k === 'T') { e.preventDefault(); marcar('tabu'); }
        else if (k === 'p' || k === 'P' || k === 'Escape') { pausado ? reanudar() : pausar(); }
      };
      const alOcultar = () => { if (document.visibilityState === 'hidden') pausar(); };
      document.addEventListener('keydown', teclas);
      document.addEventListener('visibilitychange', alOcultar);

      liberarPantalla = mantenerPantalla();
      mostrarCarta();
      pintarEstado();
      encenderVoz();
      ultimo = performance.now();
      intervalo = setInterval(tick, 100);

      return () => {
        clearInterval(intervalo);
        apagarVoz();
        clearTimeout(avisoVoz);
        document.removeEventListener('keydown', teclas);
        document.removeEventListener('visibilitychange', alOcultar);
        if (liberarPantalla) liberarPantalla();
        app.setModoJuego(false);
      };
    });
  }

  // ---------- Pantalla: resumen del turno ----------
  function pantallaResumen(eq, cartas) {
    const cfg = partida.config;
    app.setGuardia(() => confirm('¿Salir sin confirmar? Se pierden los puntos de este turno.'));
    // Lo que se marcó durante el turno: cualquier cambio después lo tiene que aceptar un rival
    const original = cartas.map(c => c.estado);
    const cambios = () => cartas.map((c, i) => ({ c, i, antes: original[i] })).filter(x => x.c.estado !== x.antes);
    const ptsOriginal = puntosDe(cartas.map((c, i) => ({ estado: original[i] })), cfg);

    const item = (c, i) => `
      <li>
        <button type="button" class="res-item est-${c.estado}" data-i="${i}">
          <span class="res-icono">${ESTADOS[c.estado].icono}</span>
          <span class="res-palabra">${esc(c.palabra)}${c.voz ? ` <small class="res-voz" title="Marcado por voz">🎤 ${esc(c.voz)}</small>` : ''}</span>
          <span class="res-estado"></span>
        </button>
      </li>`;

    app.render(`
      <h2 class="titulo-seccion centrado">Resumen del turno</h2>
      <div class="resumen-cabeza" style="--c:${eq.color}">
        <span>${esc(eq.nombre)}</span>
        <b id="total">${signo(puntosDe(cartas, cfg))}</b>
      </div>
      <p class="ayuda centrado">¿Algo se marcó mal? Toca una palabra para cambiarla
      (✓ correcta → ✗ tabú → ⏭ pasada → … nada). Los cambios los tiene que aceptar el equipo rival.</p>
      <ul class="resumen-lista">${cartas.map(item).join('')}</ul>
      <div id="aprobar"></div>
      <button type="button" class="btn btn-primario btn-grande" id="confirmar">Confirmar puntos ✓</button>
    `, raiz => {
      const aprobar = raiz.querySelector('#aprobar');
      const btnConfirmar = raiz.querySelector('#confirmar');

      function pintar() {
        raiz.querySelectorAll('.res-item').forEach(b => {
          const i = +b.dataset.i, c = cartas[i];
          b.className = 'res-item est-' + c.estado + (c.estado !== original[i] ? ' cambiada' : '');
          b.querySelector('.res-icono').textContent = ESTADOS[c.estado].icono;
          b.querySelector('.res-estado').innerHTML = c.estado !== original[i]
            ? `<s>${ESTADOS[original[i]].texto}</s> → ${ESTADOS[c.estado].texto}`
            : ESTADOS[c.estado].texto;
        });
        raiz.querySelector('#total').textContent = signo(puntosDe(cartas, cfg));
        aprobar.innerHTML = '';
        btnConfirmar.classList.remove('oculto');
        btnConfirmar.textContent = cambios().length ? 'Confirmar con cambios…' : 'Confirmar puntos ✓';
      }

      function pedirAprobacion() {
        const lista = cambios();
        const rivales = partida.equipos.filter(e => e.id !== eq.id).map(e => esc(e.nombre)).join(' o ');
        btnConfirmar.classList.add('oculto');
        aprobar.innerHTML = `
          <div class="aprobacion">
            <h3>✋ Cambios para aprobar</h3>
            <ul>${lista.map(x => `<li><b>${esc(x.c.palabra)}</b>: ${ESTADOS[x.antes].texto} → ${ESTADOS[x.c.estado].texto}</li>`).join('')}</ul>
            <p>Puntaje del turno: <b>${signo(ptsOriginal)}</b> → <b>${signo(puntosDe(cartas, cfg))}</b></p>
            <p class="ayuda">Pásenle el celular a alguien de <b>${rivales}</b> para que acepte.</p>
            <div class="fila-botones">
              <button type="button" class="btn btn-sec" id="rechazar">❌ No aceptamos</button>
              <button type="button" class="btn btn-primario" id="aceptar">✅ El rival acepta</button>
            </div>
          </div>`;
        aprobar.querySelector('#aceptar').addEventListener('click', guardarTurno);
        aprobar.querySelector('#rechazar').addEventListener('click', () => {
          cartas.forEach((c, i) => { c.estado = original[i]; }); // vuelve a lo marcado en el turno
          pintar();
        });
        aprobar.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }

      function guardarTurno() {
        const pts = puntosDe(cartas, cfg);
        partida.puntos[eq.id] += pts;
        partida.historial.push({
          equipo: eq.id,
          puntos: pts,
          aciertos: cartas.filter(c => c.estado === 'ok').length,
          tabues: cartas.filter(c => c.estado === 'tabu').length
        });
        partida.turno++;
        app.setGuardia(null);

        if (verificarFin(partida)) { pantallaFinal(); return; }
        guardarPartida();
        pantallaPreTurno();
      }

      raiz.querySelectorAll('.res-item').forEach(b => b.addEventListener('click', () => {
        const c = cartas[+b.dataset.i];
        c.estado = CICLO[(CICLO.indexOf(c.estado) + 1) % CICLO.length];
        pintar();
      }));
      btnConfirmar.addEventListener('click', () => (cambios().length ? pedirAprobacion() : guardarTurno()));
      pintar();
    });
  }

  /** La partida termina al completar una ronda, si se cumple la meta y hay un único líder. */
  function verificarFin(p) {
    const n = p.equipos.length;
    if (p.turno % n !== 0) return false;
    const fin = FINES[p.config.fin];
    const rondas = p.turno / n;
    const valores = Object.values(p.puntos);
    const max = Math.max(...valores);
    const meta = fin.tipo === 'rondas' ? rondas >= fin.valor : max >= fin.valor;
    if (!meta) return false;
    const lideres = valores.filter(v => v === max).length;
    if (lideres > 1) { p.desempate = true; return false; }
    return true;
  }

  // ---------- Pantalla: final ----------
  function pantallaFinal() {
    const ranking = partida.equipos.slice().sort((a, b) => partida.puntos[b.id] - partida.puntos[a.id]);
    const max = partida.puntos[ranking[0].id];
    const ganadores = ranking.filter(e => partida.puntos[e.id] === max);
    const empate = ganadores.length > 1;

    if (!partida.terminada) {
      partida.terminada = true;
      app.registrarPartida('tabu', 'No lo Digas',
        partida.equipos.map(e => ({ id: e.id, nombre: e.nombre, color: e.color, puntos: partida.puntos[e.id] })),
        empate ? [] : [ganadores[0].id]);
      Store.quitar('tabu.partida');
      app.sonido.victoria();
    }

    const stats = id => {
      const h = partida.historial.filter(x => x.equipo === id);
      return {
        aciertos: h.reduce((t, x) => t + x.aciertos, 0),
        tabues: h.reduce((t, x) => t + x.tabues, 0)
      };
    };
    const medallas = ['🥇', '🥈', '🥉'];

    app.render(`
      <div class="final">
        <div class="final-emoji">${empate ? '🤝' : '🏆'}</div>
        <h2>${empate ? '¡Empate!' : `¡Ganó ${esc(ganadores[0].nombre)}!`}</h2>
        <ol class="ranking">${ranking.map((e, i) => {
          const s = stats(e.id);
          return `
          <li style="--c:${e.color}">
            <span class="rk-pos">${medallas[i] || (i + 1) + '°'}</span>
            <span class="rk-nombre">${esc(e.nombre)}<small>✓ ${s.aciertos} adivinadas · ✗ ${s.tabues} tabú</small></span>
            <b class="rk-pts">${partida.puntos[e.id]}</b>
          </li>`;
        }).join('')}</ol>
        <button type="button" class="btn btn-primario btn-grande" id="revancha">🔁 Revancha</button>
        <div class="fila-botones">
          <button type="button" class="btn btn-sec" data-ir="#/marcador">🏆 Marcador general</button>
          <button type="button" class="btn btn-sec" data-ir="#/">🏠 Menú</button>
        </div>
      </div>
    `, raiz => {
      raiz.querySelector('#revancha').addEventListener('click', () => {
        nuevaPartida(Object.assign({}, partida.config));
        pantallaPreTurno();
      });
    });
  }

  // ---------- Reglas ----------
  const REGLAS = `
    <h3>🎯 Objetivo</h3>
    <p>Que tu equipo adivine la mayor cantidad de palabras posible antes de que se acabe el tiempo,
    <b>sin decir ninguna de las palabras prohibidas</b> que aparecen en la carta.</p>

    <h3>🧩 Preparación</h3>
    <ul>
      <li>Formen <b>2 a 8 equipos</b> (ideal 2 o más personas por equipo) en la pantalla 👥 Equipos.
      Pueden escribir los nombres de todos y repartirlos al azar.</li>
      <li>Elijan las <b>categorías</b>, el <b>tiempo por turno</b>, cuántos <b>pases</b> se permiten
      y cómo <b>termina la partida</b>.</li>
      <li>Se necesita <b>un solo celular</b>: se lo van pasando turno a turno.</li>
    </ul>

    <h3>🔄 El turno</h3>
    <ol>
      <li>Los equipos juegan por turnos, siempre en el mismo orden.</li>
      <li>Un integrante del equipo toma el celular y <b>describe</b>; el resto de su equipo adivina.
      Si cargaron integrantes, la app indica a quién le toca describir y va rotando cada ronda.</li>
      <li>Alguien de <b>otro equipo</b> se pone al lado y <b>vigila</b> que no se digan las palabras prohibidas.</li>
      <li>Al tocar <b>¡Empezar!</b> corre el reloj y aparece la primera carta.</li>
    </ol>

    <h3>🚫 Qué NO se puede hacer al describir</h3>
    <ul>
      <li>Decir la <b>palabra de la carta</b> o alguna de sus <b>prohibidas</b> (3, 5 o todas, según los ajustes;
      si la carta tiene más, se eligen al azar, así que cada partida sale distinta).</li>
      <li>Si la carta muestra <b>otros nombres</b> en chico (ej. el título de un anime en inglés o japonés), tampoco se pueden decir.</li>
      <li>Decir <b>partes o derivados</b> de ellas (si la palabra es <i>Pastel de choclo</i>, no vale decir "pastelería").</li>
      <li>Hacer <b>mímica</b>, gestos o señalar cosas.</li>
      <li>Deletrear, decir iniciales, "rima con…" o "suena como…".</li>
      <li>Traducir la palabra a otro idioma.</li>
    </ul>
    <p class="nota">Sí se vale: sinónimos que no estén prohibidos, ejemplos, contar historias, decir "lo contrario de…".</p>

    <h3>🔘 Los botones</h3>
    <ul>
      <li><b>✓ ¡Correcto!</b> — el equipo adivinó la palabra exacta: <b>+1 punto</b>.</li>
      <li><b>✗ Tabú</b> — lo aprieta (o lo pide) quien vigila cuando se dice algo prohibido.
      La carta se pierde y, si está activado en los ajustes, <b>resta 1 punto</b>.</li>
      <li><b>⏭ Pasar</b> — salta la carta. Hay un número limitado de pases por turno (según ajustes)
      y, si está activado, también <b>resta 1 punto</b>.</li>
      <li><b>⏸ Pausa</b> — detiene el reloj. Si la app se cierra o se cambia de aplicación, se pausa sola.</li>
    </ul>

    <h3>⏰ Fin del turno</h3>
    <ul>
      <li>Cuando suena el pitazo, la palabra que estaba en pantalla <b>no cuenta</b>,
      salvo que la hayan adivinado justo antes.</li>
      <li>En el <b>resumen</b> se ven todas las cartas del turno. Si algo se marcó mal (un tabú que no fue,
      un punto que se marcó como ✗, una que no se marcó…), toquen la palabra para cambiarla
      (✓ correcta → ✗ tabú → ⏭ pasada → … nada).</li>
      <li><b>Los cambios los tiene que aceptar el equipo rival</b>: aparece el puntaje antes y después,
      y alguien del otro equipo aprieta ✅ Aceptar (o ❌ si no está de acuerdo). Con varios celulares,
      cualquiera de los dos lados puede proponer cambios y el otro lado los acepta desde su celular.</li>
      <li>Al confirmar, los puntos se suman y le toca al siguiente equipo.</li>
    </ul>

    <h3>🏁 Fin de la partida</h3>
    <ul>
      <li><b>Por rondas</b> (3 o 5): termina cuando todos los equipos jugaron esa cantidad de turnos.</li>
      <li><b>Por puntos</b> (20 o 30): cuando un equipo llega a la meta, se termina <b>la ronda en curso</b>
      para que todos jueguen la misma cantidad de turnos, y gana quien tenga más puntos.</li>
      <li>Si al final hay <b>empate</b> en el primer lugar, se juega una <b>ronda de desempate</b> completa.</li>
      <li>También se puede terminar antes con "Terminar partida aquí": gana quien vaya primero.</li>
      <li>El resultado se suma al 🏆 Marcador general.</li>
    </ul>

    <h3>🎤 Avisos por voz (opcional)</h3>
    <ul>
      <li>Se activa en los ajustes. La voz <b>nunca marca nada sola</b>: solo avisa, y ustedes deciden si apretar ✓ o ✗
      (el micrófono puede escuchar mal o captar a otra persona).</li>
      <li><b>Con varios celulares</b>:
        <ul>
          <li>Si <b>quien describe</b> dice una prohibida o la palabra misma, se avisa a quien vigila y a los rivales
          (con la palabra que se escuchó) y a quienes adivinan (sin decirles cuál, para no darles pistas).</li>
          <li>Si <b>quien adivina</b> dice la palabra, se le avisa a quien describe para que marque ✓.</li>
        </ul>
      </li>
      <li><b>Con un solo celular</b> el aviso aparece en la pantalla para que lo vean quien describe y quien vigila.</li>
      <li>Funciona en Chrome (celular o PC). La primera vez pide permiso para usar el micrófono.</li>
    </ul>

    <h3>📡 Jugar con varios celulares</h3>
    <ul>
      <li>En los ajustes toca <b>"Cada uno con su celular"</b>: ese celular será el <b>anfitrión</b> y creará una sala.</li>
      <li>Los demás entran con el <b>código</b>, el <b>QR</b> o el link (botón 🔗 Unirse a una sala del menú).</li>
      <li>El anfitrión arma los equipos con la gente conectada (o los reparte al azar) y empieza.</li>
      <li>En cada turno la app elige a quién <b>describe</b> y quién <b>vigila</b>, y van rotando:
        <ul>
          <li>🗣️ <b>Quien describe</b> ve la carta y marca ✓ Correcto o ⏭ Pasar.</li>
          <li>🤔 <b>Su equipo</b> no ve la carta: solo el reloj y los puntos. ¡A adivinar!</li>
          <li>👀 <b>Los otros equipos</b> ven la carta y pueden apretar ✗ Tabú si se dice algo prohibido.</li>
        </ul>
      </li>
      <li>El anfitrión debe <b>mantener la app abierta</b> (es el que lleva la partida). Si alguien se desconecta,
      vuelve a entrar con el mismo link y recupera su lugar.</li>
      <li>Se necesita internet en todos los celulares.</li>
    </ul>

    <h3>💡 Consejos</h3>
    <ul>
      <li>Si una carta está muy difícil, a veces conviene pasarla y no perder tiempo.</li>
      <li>Quien vigila debe ser estricto pero justo: si hay duda, decide el grupo.</li>
    </ul>`;

  // Núcleo compartido con el modo de varios celulares (tabu-online.js)
  App.tabuNucleo = {
    CATS, FINES, ESTADOS, CICLO, catPorId, cargarConfig,
    sacarCarta, puntosDe, verificarFin, signo, htmlImagen, cargarImagenes
  };

  // ---------- Registro ----------
  App.registrarJuego({
    id: 'tabu',
    nombre: 'No lo Digas',
    icono: '🤐',
    color: '#ff5d73',
    descripcion: 'Haz que tu equipo adivine la palabra sin decir las prohibidas. ¡Con chilenismos!',
    jugadores: '2 a 8 equipos',
    reglas: REGLAS,
    abrir(a) {
      app = a;
      pantallaConfig();
    }
  });
})();
