/*
 * Núcleo de la app: navegación, equipos, marcador general y utilidades.
 *
 * Para agregar un juego nuevo, crea js/juegos/mi-juego.js, inclúyelo en
 * index.html y llama a:
 *
 *   App.registrarJuego({
 *     id: 'mi-juego', nombre: 'Mi Juego', icono: '🎲', color: '#3fa7ff',
 *     descripcion: '...', jugadores: '2+ equipos',
 *     reglas: '<h3>Objetivo</h3><p>...</p>',   // HTML, se ve con app.mostrarReglas(id)
 *     abrir(app) { app.render('<p>Hola</p>'); }
 *   });
 */
(function () {
  'use strict';

  const COLORES = ['#ff5d73', '#3fa7ff', '#ffc145', '#3ddc97', '#b388ff', '#ff8a3d', '#2ee6d6', '#f06292'];
  const NOMBRES_AL_AZAR = [
    'Los Cabros Chicos', 'Las Cachureras', 'Los Pulentos', 'Los Bacanes', 'Las Choras',
    'Los Fomes', 'Team Completo Italiano', 'Los Pololos', 'Los Quiltros', 'Las Sopaipillas',
    'Los Patiperros', 'Los Achuntadores', 'Las Lucas', 'Los Chascones', 'Los del Carrete',
    'Las Empanadas de Pino', 'Los Cuáticos', 'Team Piscola', 'Los Guatones', 'Los Apitutados',
    'Las Marraquetas', 'Los Copuchentos', 'Los Pichangueros', 'Team Al Tiro'
  ];
  const MAX_EQUIPOS = 8;

  // ---------- Utilidades ----------
  const Store = {
    get(clave, porDefecto) {
      try {
        const v = localStorage.getItem('jdm.' + clave);
        return v === null ? porDefecto : JSON.parse(v);
      } catch (e) { return porDefecto; }
    },
    set(clave, valor) {
      try { localStorage.setItem('jdm.' + clave, JSON.stringify(valor)); } catch (e) { /* sin espacio */ }
    },
    quitar(clave) {
      try { localStorage.removeItem('jdm.' + clave); } catch (e) { /* nada */ }
    }
  };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function uid() { return Math.random().toString(36).slice(2, 10); }

  function barajar(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function vibrar(patron) {
    if (navigator.vibrate) { try { navigator.vibrate(patron); } catch (e) { /* nada */ } }
  }

  /** Mantiene la pantalla encendida (si el navegador lo permite). Devuelve función para liberar. */
  function mantenerPantalla() {
    let lock = null, activo = true;
    const pedir = () => {
      if (!activo || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
      navigator.wakeLock.request('screen').then(l => { lock = l; }).catch(() => {});
    };
    const alVolver = () => { if (document.visibilityState === 'visible') pedir(); };
    pedir();
    document.addEventListener('visibilitychange', alVolver);
    return () => {
      activo = false;
      document.removeEventListener('visibilitychange', alVolver);
      if (lock) { lock.release().catch(() => {}); lock = null; }
    };
  }

  // ---------- Sonido (sintetizado, sin archivos) ----------
  const Sonido = {
    ctx: null,
    get activo() { return Store.get('sonido', true); },
    set activo(v) { Store.set('sonido', !!v); },
    /** Llamar desde un toque/click para desbloquear el audio en celulares. */
    desbloquear() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    },
    tono(freq, dur, tipo = 'sine', vol = 0.18, retraso = 0) {
      if (!this.activo || !this.ctx) return;
      const t = this.ctx.currentTime + retraso;
      const osc = this.ctx.createOscillator();
      const gan = this.ctx.createGain();
      osc.type = tipo;
      osc.frequency.setValueAtTime(freq, t);
      gan.gain.setValueAtTime(0.0001, t);
      gan.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      gan.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gan).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    },
    ok() { this.tono(660, 0.12, 'triangle'); this.tono(990, 0.18, 'triangle', 0.18, 0.09); },
    error() { this.tono(160, 0.35, 'sawtooth', 0.15); },
    pase() { this.tono(440, 0.12, 'sine', 0.12); },
    tick() { this.tono(1200, 0.05, 'square', 0.06); },
    fin() { [0, 0.25, 0.5].forEach(r => this.tono(320, 0.22, 'square', 0.14, r)); this.tono(240, 0.6, 'square', 0.14, 0.75); },
    victoria() { [523, 659, 784, 1047].forEach((f, i) => this.tono(f, 0.25, 'triangle', 0.16, i * 0.13)); }
  };

  function equipoNuevo(i, usados) {
    const color = COLORES.find(c => !usados.includes(c)) || COLORES[i % COLORES.length];
    return { id: uid(), nombre: 'Equipo ' + (i + 1), color, puntos: 0, victorias: 0, integrantes: [] };
  }

  // ---------- App ----------
  const App = {
    juegos: [],
    equipos: [],
    sinEquipo: [],   // personas que todavía no están en ningún equipo
    util: { Store, esc, uid, barajar, vibrar, mantenerPantalla },
    sonido: Sonido,
    COLORES,
    _limpieza: null,
    _guardia: null,
    _alSalir: null,
    salas: null,     // modo varios celulares: { anfitrion(app), unirse(app, codigo) }
    _hashPrevio: '#/',
    _revirtiendo: false,

    registrarJuego(juego) { this.juegos.push(juego); },

    iniciar() {
      this.vista = document.getElementById('vista');
      this.titulo = document.getElementById('titulo');

      const guardados = Store.get('equipos', null);
      if (Array.isArray(guardados) && guardados.length >= 2) {
        this.equipos = guardados;
      } else {
        this.equipos = [];
        this.equipos.push(equipoNuevo(0, []));
        this.equipos.push(equipoNuevo(1, [this.equipos[0].color]));
        this.guardarEquipos();
      }
      this.equipos.forEach(e => { if (!Array.isArray(e.integrantes)) e.integrantes = []; });
      const pool = Store.get('sinEquipo', []);
      this.sinEquipo = Array.isArray(pool) ? pool : [];

      document.querySelectorAll('.barra [data-ir]').forEach(b =>
        b.addEventListener('click', () => this.ir(b.dataset.ir)));
      window.addEventListener('hashchange', () => this._alCambiarHash());
      this._enrutar();

      // Modo app instalable / offline (solo funciona servido por http/https)
      if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
        navigator.serviceWorker.register('sw.js').catch(() => {});
      }
    },

    // ----- Navegación -----
    ir(hash) {
      const actual = location.hash || '#/';
      if (actual === hash) {
        if (this._puedeSalir()) this._enrutar();
      } else {
        location.hash = hash;
      }
    },

    /** Función que se ejecuta una vez al salir de la pantalla actual (ej. cerrar conexiones). */
    alSalir(fn) { this._alSalir = fn; },

    /** Un juego puede poner una "guardia" que pide confirmación antes de salir. */
    setGuardia(fn) { this._guardia = fn; },

    _puedeSalir() {
      if (!this._guardia) return true;
      const ok = this._guardia();
      if (ok) this._guardia = null;
      return ok;
    },

    _alCambiarHash() {
      if (this._revirtiendo) { this._revirtiendo = false; return; }
      if (!this._puedeSalir()) {
        this._revirtiendo = true;
        location.hash = this._hashPrevio;
        return;
      }
      this._enrutar();
    },

    _enrutar() {
      const hash = location.hash || '#/';
      this._hashPrevio = hash;
      this._guardia = null;
      if (this._alSalir) {
        const f = this._alSalir;
        this._alSalir = null;
        try { f(); } catch (e) { console.error(e); }
      }
      this.setModoJuego(false);
      const partes = hash.replace(/^#\/?/, '').split('/');

      if (this.salas && partes[0] === 'sala') { this.setTitulo('Sala'); return this.salas.anfitrion(this); }
      if (this.salas && partes[0] === 'unirse') { this.setTitulo('Unirse a una sala'); return this.salas.unirse(this, partes[1] || ''); }

      if (partes[0] === 'equipos') return this.pantallaEquipos();
      if (partes[0] === 'marcador') return this.pantallaMarcador();
      if (partes[0] === 'juego') {
        const juego = this.juegos.find(j => j.id === partes[1]);
        if (juego) { this.setTitulo(juego.nombre); return juego.abrir(this); }
      }
      this.pantallaMenu();
    },

    /** Dibuja una pantalla. alMontar(raiz) puede devolver una función de limpieza. */
    render(html, alMontar) {
      if (this._limpieza) {
        try { this._limpieza(); } catch (e) { console.error(e); }
        this._limpieza = null;
      }
      const raiz = document.createElement('div');
      raiz.className = 'pantalla';
      raiz.innerHTML = html;
      this.vista.replaceChildren(raiz);
      window.scrollTo(0, 0);
      raiz.addEventListener('click', e => {
        const b = e.target.closest('[data-ir]');
        if (b) this.ir(b.dataset.ir);
      });
      const limpieza = alMontar ? alMontar(raiz) : null;
      if (typeof limpieza === 'function') this._limpieza = limpieza;
      return raiz;
    },

    setTitulo(t) {
      this.titulo.textContent = t;
      document.title = t === 'Juegos de Mesa' ? t : t + ' · Juegos de Mesa';
    },

    /** Abre las reglas de un juego en una ventana encima de la pantalla actual. */
    mostrarReglas(id) {
      const juego = this.juegos.find(j => j.id === id);
      if (!juego || !juego.reglas) return;
      const dlg = document.createElement('dialog');
      dlg.className = 'reglas-dialogo';
      dlg.style.setProperty('--c', juego.color);
      dlg.innerHTML = `
        <div class="reglas-cabeza">
          <h2>${juego.icono} Reglas · ${esc(juego.nombre)}</h2>
          <button type="button" class="btn-icono" data-cerrar aria-label="Cerrar">✕</button>
        </div>
        <div class="reglas-cuerpo">${juego.reglas}</div>
        <button type="button" class="btn btn-primario" data-cerrar>Entendido 👍</button>`;
      const cerrar = () => dlg.close();
      dlg.addEventListener('click', e => {
        if (e.target === dlg || e.target.closest('[data-cerrar]')) cerrar();
      });
      dlg.addEventListener('close', () => dlg.remove());
      document.body.appendChild(dlg);
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
      dlg.querySelector('.reglas-cuerpo').scrollTop = 0;
    },

    /** Oculta la barra superior para usar toda la pantalla. */
    setModoJuego(activo) { document.body.classList.toggle('modo-juego', !!activo); },

    // ----- Equipos -----
    guardarEquipos() {
      Store.set('equipos', this.equipos);
      Store.set('sinEquipo', this.sinEquipo);
    },
    equipo(id) { return this.equipos.find(e => e.id === id); },

    /** Agrega un equipo nuevo con un color libre. Devuelve el equipo o null si ya hay el máximo. */
    agregarEquipo() {
      if (this.equipos.length >= MAX_EQUIPOS) return null;
      const e = equipoNuevo(this.equipos.length, this.equipos.map(x => x.color));
      this.equipos.push(e);
      this.guardarEquipos();
      return e;
    },

    /**
     * Suma el resultado de una partida al marcador general.
     * resultados: [{ id, nombre, color, puntos }], ganadores: [id]
     */
    registrarPartida(juegoId, nombreJuego, resultados, ganadores) {
      resultados.forEach(r => {
        const e = this.equipo(r.id);
        if (e) e.puntos += r.puntos;
      });
      ganadores.forEach(id => {
        const e = this.equipo(id);
        if (e) e.victorias += 1;
      });
      this.guardarEquipos();

      const historial = Store.get('historial', []);
      historial.unshift({
        juego: juegoId,
        nombreJuego,
        fecha: Date.now(),
        resultados: resultados.map(r => ({ nombre: r.nombre, color: r.color, puntos: r.puntos })),
        ganadores: ganadores.map(id => (resultados.find(r => r.id === id) || {}).nombre).filter(Boolean)
      });
      Store.set('historial', historial.slice(0, 30));
    },

    chipsEquipos() {
      return this.equipos.map(e =>
        `<span class="chip-equipo" style="--c:${e.color}">${esc(e.nombre)}${e.integrantes.length ? ` <small>· ${e.integrantes.length}</small>` : ''}</span>`).join('');
    },

    /** Reparte a todas las personas (de los equipos y sin equipo) al azar y parejo. */
    repartirAlAzar() {
      const todas = barajar(this.sinEquipo.concat(...this.equipos.map(e => e.integrantes)));
      // Los equipos se recorren en orden aleatorio para que el "sobrante" no caiga siempre en el primero
      const orden = barajar(this.equipos.slice());
      this.equipos.forEach(e => { e.integrantes = []; });
      todas.forEach((p, i) => orden[i % orden.length].integrantes.push(p));
      this.sinEquipo = [];
      this.guardarEquipos();
    },

    // ----- Pantallas del núcleo -----
    pantallaMenu() {
      this.setTitulo('Juegos de Mesa');
      const tarjetas = this.juegos.map(j => `
        <div class="juego-wrap" style="--c:${j.color}">
          <button class="juego-card" data-ir="#/juego/${j.id}">
            <span class="juego-icono">${j.icono}</span>
            <span class="juego-nombre">${esc(j.nombre)}</span>
            <span class="juego-desc">${esc(j.descripcion)}</span>
            <span class="juego-meta">${esc(j.jugadores || '')}</span>
          </button>
          ${j.reglas ? `<button type="button" class="juego-reglas" data-reglas="${j.id}">📖 Reglas</button>` : ''}
        </div>`).join('');

      const proximamente = [
        ['🎭', 'Mímica'], ['✏️', 'Dibuja y Adivina'], ['❓', 'Trivia Chilena']
      ].map(([i, n]) => `
        <div class="juego-card deshabilitado">
          <span class="juego-icono">${i}</span>
          <span class="juego-nombre">${n}</span>
          <span class="juego-meta">Próximamente</span>
        </div>`).join('');

      this.render(`
        <section class="hero">
          <h2>¿A qué jugamos?</h2>
          <p>Arma los equipos, elige un juego y que gane el mejor.</p>
        </section>

        <section class="card equipos-resumen">
          <div class="equipos-resumen-chips">${this.chipsEquipos()}</div>
          <button class="btn btn-sec btn-chico" data-ir="#/equipos">✏️ Editar equipos</button>
        </section>

        ${this.salas ? `<button class="btn btn-sec" data-ir="#/unirse">🔗 Unirse a una sala <small>(jugar desde tu celular)</small></button>` : ''}

        <div class="grilla-juegos">${tarjetas}${proximamente}</div>
      `, raiz => {
        raiz.querySelectorAll('[data-reglas]').forEach(b =>
          b.addEventListener('click', () => this.mostrarReglas(b.dataset.reglas)));
      });
    },

    pantallaEquipos(enfocar) {
      this.setTitulo('Equipos');
      const chipPersona = (p, i, dueño) => `
        <span class="persona" style="--c:${dueño ? dueño.color : 'var(--suave)'}">
          <button type="button" class="persona-nombre" data-mover="${dueño ? dueño.id : ''}" data-i="${i}"
            title="Tocar para cambiar de equipo">${esc(p)}</button>
          <button type="button" class="persona-x" data-borrar="${dueño ? dueño.id : ''}" data-i="${i}"
            aria-label="Quitar a ${esc(p)}" title="Quitar">×</button>
        </span>`;
      const agregar = id => `
        <form class="agregar-persona" data-agregar="${id}">
          <input class="input input-chico" placeholder="Agregar persona (o varias separadas por coma)" maxlength="80" aria-label="Agregar persona">
          <button class="btn-icono" aria-label="Agregar">＋</button>
        </form>`;

      const fila = e => `
        <div class="equipo-card" data-id="${e.id}" style="--c:${e.color}">
          <div class="equipo-fila">
            <button class="color-btn" style="background:${e.color}" aria-label="Cambiar color" title="Cambiar color"></button>
            <input class="input nombre-equipo" value="${esc(e.nombre)}" maxlength="28" aria-label="Nombre del equipo">
            <span class="equipo-pts" title="Puntos totales">${e.puntos} pts</span>
            <button class="btn-icono borrar" aria-label="Eliminar equipo" title="Eliminar" ${this.equipos.length <= 2 ? 'disabled' : ''}>🗑️</button>
          </div>
          <div class="personas">${e.integrantes.length
            ? e.integrantes.map((p, i) => chipPersona(p, i, e)).join('')
            : '<span class="ayuda">Sin integrantes</span>'}</div>
          ${agregar(e.id)}
        </div>`;

      const total = this.sinEquipo.length + this.equipos.reduce((t, e) => t + e.integrantes.length, 0);

      this.render(`
        <h2 class="titulo-seccion">Equipos</h2>
        <p class="ayuda">Toca el círculo para cambiar el color y el nombre de una persona para moverla al siguiente equipo.
        Todo se guarda solo en este dispositivo.</p>

        <section class="card sin-equipo">
          <h3 class="subtitulo">🙋 Personas sin equipo</h3>
          <div class="personas">${this.sinEquipo.length
            ? this.sinEquipo.map((p, i) => chipPersona(p, i, null)).join('')
            : '<span class="ayuda">Escribe aquí a todos y luego repártelos al azar.</span>'}</div>
          ${agregar('')}
        </section>

        <div class="fila-botones">
          <button class="btn btn-primario" id="repartir" ${total < 2 ? 'disabled' : ''}>🔀 Repartir personas al azar</button>
          <button class="btn btn-sec" id="soltar" ${total === this.sinEquipo.length ? 'disabled' : ''}>↩️ Sacar a todos de los equipos</button>
        </div>

        <div class="lista-equipos">${this.equipos.map(fila).join('')}</div>
        <div class="fila-botones">
          <button class="btn btn-sec" id="agregar" ${this.equipos.length >= MAX_EQUIPOS ? 'disabled' : ''}>+ Agregar equipo</button>
          <button class="btn btn-sec" id="azar">🎲 Nombres al azar</button>
        </div>
        <button class="btn btn-primario btn-grande" data-ir="#/">Listo</button>
      `, raiz => {
        const lista = id => (id ? this.equipo(id).integrantes : this.sinEquipo);
        const redibujar = foco => { this.guardarEquipos(); this.pantallaEquipos(foco); };

        raiz.querySelectorAll('.equipo-card').forEach(f => {
          const e = this.equipo(f.dataset.id);
          f.querySelector('.nombre-equipo').addEventListener('input', ev => {
            e.nombre = ev.target.value.trim() || 'Sin nombre';
            this.guardarEquipos();
          });
          f.querySelector('.color-btn').addEventListener('click', ev => {
            const usados = this.equipos.filter(x => x !== e).map(x => x.color);
            let i = COLORES.indexOf(e.color);
            for (let k = 0; k < COLORES.length; k++) {
              i = (i + 1) % COLORES.length;
              if (!usados.includes(COLORES[i])) break;
            }
            e.color = COLORES[i];
            redibujar();
          });
          f.querySelector('.borrar').addEventListener('click', () => {
            if (this.equipos.length <= 2) return;
            if (!confirm(`¿Eliminar a "${e.nombre}"? Sus integrantes quedarán sin equipo.`)) return;
            this.sinEquipo.push(...e.integrantes);
            this.equipos = this.equipos.filter(x => x !== e);
            redibujar();
          });
        });

        // Agregar personas (acepta varias separadas por coma o salto de línea)
        raiz.querySelectorAll('[data-agregar]').forEach(form => form.addEventListener('submit', ev => {
          ev.preventDefault();
          const input = form.querySelector('input');
          const nombres = input.value.split(/[,;\n]/).map(x => x.trim().slice(0, 28)).filter(Boolean);
          if (!nombres.length) return;
          lista(form.dataset.agregar).push(...nombres);
          redibujar(form.dataset.agregar);
        }));

        // Tocar a una persona: pasa al siguiente equipo (y después a "sin equipo")
        raiz.querySelectorAll('[data-mover]').forEach(b => b.addEventListener('click', () => {
          const destinos = this.equipos.map(e => e.id).concat('');
          const desde = b.dataset.mover;
          const hacia = destinos[(destinos.indexOf(desde) + 1) % destinos.length];
          const [p] = lista(desde).splice(+b.dataset.i, 1);
          lista(hacia).push(p);
          redibujar();
        }));
        raiz.querySelectorAll('[data-borrar]').forEach(b => b.addEventListener('click', () => {
          lista(b.dataset.borrar).splice(+b.dataset.i, 1);
          redibujar();
        }));

        raiz.querySelector('#repartir').addEventListener('click', () => {
          this.repartirAlAzar();
          vibrar(30);
          this.pantallaEquipos();
        });
        raiz.querySelector('#soltar').addEventListener('click', () => {
          this.equipos.forEach(e => { this.sinEquipo.push(...e.integrantes); e.integrantes = []; });
          redibujar();
        });
        raiz.querySelector('#agregar').addEventListener('click', () => {
          if (this.agregarEquipo()) redibujar();
        });
        raiz.querySelector('#azar').addEventListener('click', () => {
          const nombres = barajar(NOMBRES_AL_AZAR.slice());
          this.equipos.forEach((e, i) => { e.nombre = nombres[i]; });
          redibujar();
        });

        if (enfocar !== undefined) {
          const inp = raiz.querySelector(`[data-agregar="${enfocar}"] input`);
          if (inp) { inp.focus(); inp.scrollIntoView({ block: 'center' }); }
        }
      });
    },

    pantallaMarcador() {
      this.setTitulo('Marcador');
      const ranking = this.equipos.slice().sort((a, b) => b.victorias - a.victorias || b.puntos - a.puntos);
      const medallas = ['🥇', '🥈', '🥉'];
      const historial = Store.get('historial', []);

      const filas = ranking.map((e, i) => `
        <div class="marcador-fila" data-id="${e.id}" style="--c:${e.color}">
          <span class="marcador-pos">${medallas[i] || (i + 1) + '°'}</span>
          <span class="marcador-nombre">${esc(e.nombre)}</span>
          <span class="marcador-vic" title="Partidas ganadas">🏅 ${e.victorias}</span>
          <div class="marcador-pts">
            <button class="btn-icono menos" aria-label="Restar punto">−</button>
            <b>${e.puntos}</b>
            <button class="btn-icono mas" aria-label="Sumar punto">+</button>
          </div>
        </div>`).join('');

      const fecha = t => new Date(t).toLocaleString('es-CL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
      const hist = historial.length ? historial.map(h => `
        <li class="hist-item">
          <div class="hist-top"><b>${esc(h.nombreJuego || h.juego)}</b><small>${fecha(h.fecha)}</small></div>
          <div class="hist-res">${h.resultados.map(r =>
            `<span class="chip-equipo" style="--c:${r.color}">${esc(r.nombre)} · ${r.puntos}</span>`).join('')}</div>
          <div class="hist-gan">${h.ganadores.length === 1 ? '🏆 ' + esc(h.ganadores[0]) : '🤝 Empate'}</div>
        </li>`).join('') : '<p class="ayuda">Todavía no hay partidas terminadas.</p>';

      this.render(`
        <h2 class="titulo-seccion">Marcador general</h2>
        <p class="ayuda">Suma de todas las partidas. Puedes ajustar los puntos a mano con − y +.</p>
        <div class="marcador">${filas}</div>
        <h3 class="subtitulo">Últimas partidas</h3>
        <ul class="historial">${hist}</ul>
        <button class="btn btn-peligro" id="reiniciar">Reiniciar marcador</button>
      `, raiz => {
        raiz.querySelectorAll('.marcador-fila').forEach(f => {
          const e = this.equipo(f.dataset.id);
          const b = f.querySelector('b');
          f.querySelector('.mas').addEventListener('click', () => { e.puntos++; b.textContent = e.puntos; this.guardarEquipos(); });
          f.querySelector('.menos').addEventListener('click', () => { e.puntos--; b.textContent = e.puntos; this.guardarEquipos(); });
        });
        raiz.querySelector('#reiniciar').addEventListener('click', () => {
          if (!confirm('¿Borrar todos los puntos, victorias e historial?')) return;
          this.equipos.forEach(e => { e.puntos = 0; e.victorias = 0; });
          this.guardarEquipos();
          Store.set('historial', []);
          this.pantallaMarcador();
        });
      });
    }
  };

  window.App = App;
})();
