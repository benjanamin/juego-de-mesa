/*
 * Conexión entre celulares (modo "cada uno con su celular").
 *
 * Usa WebRTC a través de PeerJS (js/vendor/peerjs.min.js). El servidor público
 * gratuito de PeerJS solo sirve para que los celulares se encuentren; los datos
 * viajan directo entre ellos.
 *
 * Modelo: un celular es el ANFITRIÓN (lleva el estado del juego) y los demás son
 * INVITADOS que le mandan acciones y reciben el estado.
 *
 *   const sala = App.red.anfitrion(codigo, { alListo, alEntrar(id, nombre), alSalir(id), alMensaje(id, msg), alError(tipo) });
 *   sala.enviarA(id, msg); sala.cerrar();
 *
 *   const con = App.red.invitado(codigo, { id, nombre }, { alConexion(ok, motivo), alMensaje(msg) });
 *   con.enviar(msg); con.cerrar();
 */
(function () {
  'use strict';
  const PREFIJO = 'jdm-sala-';
  const LETRAS = 'BCDFGHJKLMNPQRSTVWXZ'; // sin vocales: no forma palabras ni se confunde 0/O, 1/I
  const LATIDO = 3000;        // cada cuánto se manda un ping
  const SIN_RESPUESTA = 11000; // tras esto se da por caída la conexión

  function disponible() { return typeof window.Peer === 'function'; }

  function codigoNuevo() {
    let c = '';
    for (let i = 0; i < 4; i++) c += LETRAS[Math.floor(Math.random() * LETRAS.length)];
    return c;
  }

  function normalizarCodigo(c) {
    return String(c || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  }

  /** Id de este aparato para la sala. Se guarda por pestaña: así dos pestañas son dos jugadores distintos. */
  function miId() {
    let id = null;
    try { id = sessionStorage.getItem('jdm.miId'); } catch (e) { /* nada */ }
    if (!id) {
      id = App.util.uid() + App.util.uid();
      try { sessionStorage.setItem('jdm.miId', id); } catch (e) { /* nada */ }
    }
    return id;
  }

  const enviarSeguro = (conn, msg) => {
    try { if (conn && conn.open) conn.send(msg); } catch (e) { /* conexión cerrándose */ }
  };

  // ---------- Anfitrión ----------
  function anfitrion(codigo, h) {
    let peer = null;
    let cerrado = false;
    let intentos = 0;
    const conns = new Map(); // id jugador -> { conn, ultimo }

    function soltar(conn) {
      const id = conn._jid;
      if (!id) return;
      const c = conns.get(id);
      if (c && c.conn === conn) {
        conns.delete(id);
        h.alSalir && h.alSalir(id);
      }
    }

    function recibir(conn, msg) {
      if (!msg || typeof msg !== 'object') return;
      if (msg.t === 'hola' && msg.id) {
        const previa = conns.get(msg.id);
        conn._jid = msg.id;
        conns.set(msg.id, { conn, ultimo: Date.now() });
        if (previa && previa.conn !== conn) { try { previa.conn.close(); } catch (e) { /* nada */ } }
        h.alEntrar && h.alEntrar(msg.id, String(msg.nombre || '').slice(0, 20));
        return;
      }
      const c = conn._jid && conns.get(conn._jid);
      if (!c || c.conn !== conn) return;
      c.ultimo = Date.now();
      if (msg.t === 'ping') { enviarSeguro(conn, { t: 'pong', ahora: Date.now() }); return; }
      h.alMensaje && h.alMensaje(conn._jid, msg);
    }

    function iniciar() {
      if (cerrado) return;
      const p = peer = new window.Peer(PREFIJO + codigo, { debug: 0 });
      p.on('open', () => { intentos = 0; h.alListo && h.alListo(); });
      p.on('connection', conn => {
        conn.on('data', msg => recibir(conn, msg));
        conn.on('close', () => soltar(conn));
        conn.on('error', () => soltar(conn));
      });
      p.on('disconnected', () => {
        // Se perdió el servidor de presentación (las conexiones ya hechas siguen vivas)
        setTimeout(() => { if (!cerrado && p === peer && !p.destroyed) p.reconnect(); }, 2000);
      });
      p.on('error', err => {
        if (cerrado || p !== peer) return;
        if (err.type === 'unavailable-id') {
          // El código aún figura ocupado (ej. al recargar la página): se reintenta en un rato
          h.alError && h.alError('ocupado');
          p.destroy();
          if (intentos++ < 20) setTimeout(iniciar, 3000);
          return;
        }
        if (err.type === 'browser-incompatible') { h.alError && h.alError('navegador'); return; }
        if (err.type === 'peer-unavailable') return; // no aplica al anfitrión
        h.alError && h.alError('red');
        if (p.destroyed) setTimeout(iniciar, 3000);
      });
    }

    // Revisa que los invitados sigan vivos
    const vigilante = setInterval(() => {
      const limite = Date.now() - SIN_RESPUESTA;
      conns.forEach(c => {
        if (c.ultimo < limite) {
          try { c.conn.close(); } catch (e) { /* nada */ }
          soltar(c.conn);
        }
      });
    }, LATIDO);

    iniciar();

    return {
      enviarA(id, msg) { const c = conns.get(id); if (c) enviarSeguro(c.conn, msg); },
      conectado(id) { return conns.has(id); },
      cerrar() {
        cerrado = true;
        clearInterval(vigilante);
        conns.forEach(c => { try { c.conn.close(); } catch (e) { /* nada */ } });
        conns.clear();
        if (peer) { try { peer.destroy(); } catch (e) { /* nada */ } }
      }
    };
  }

  // ---------- Invitado ----------
  function invitado(codigo, hola, h) {
    let peer = null, conn = null;
    let cerrado = false, conectado = false;
    let ultimo = 0, latido = null, reintento = null, espera = null;

    function avisar(ok, motivo) {
      conectado = ok;
      h.alConexion && h.alConexion(ok, motivo);
    }

    function limpiar() {
      clearInterval(latido); latido = null;
      clearTimeout(espera); espera = null;
      if (conn) { try { conn.close(); } catch (e) { /* nada */ } }
      if (peer) { try { peer.destroy(); } catch (e) { /* nada */ } }
      conn = null; peer = null;
    }

    /** Ante cualquier falla se descarta todo y se vuelve a intentar desde cero. */
    function reiniciar(motivo) {
      if (cerrado) return;
      limpiar();
      avisar(false, motivo);
      clearTimeout(reintento);
      reintento = setTimeout(iniciar, 2500);
    }

    function iniciar() {
      if (cerrado) return;
      const p = peer = new window.Peer({ debug: 0 });
      espera = setTimeout(() => { if (p === peer && !conectado) reiniciar('lento'); }, 15000);

      p.on('open', () => {
        if (p !== peer) return;
        const c = conn = p.connect(PREFIJO + codigo, { reliable: true, serialization: 'json' });
        c.on('open', () => {
          if (c !== conn) return;
          enviarSeguro(c, Object.assign({ t: 'hola' }, hola));
          ultimo = Date.now();
          clearInterval(latido);
          latido = setInterval(() => {
            if (c !== conn) return;
            if (Date.now() - ultimo > SIN_RESPUESTA) { reiniciar('red'); return; }
            enviarSeguro(c, { t: 'ping' });
          }, LATIDO);
        });
        c.on('data', msg => {
          if (c !== conn || !msg) return;
          ultimo = Date.now();
          if (!conectado) { clearTimeout(espera); avisar(true); }
          h.alMensaje && h.alMensaje(msg);
        });
        c.on('close', () => { if (c === conn) reiniciar('red'); });
        c.on('error', () => { if (c === conn) reiniciar('red'); });
      });

      p.on('error', err => {
        if (cerrado || p !== peer) return;
        if (err.type === 'browser-incompatible') { cerrado = true; limpiar(); avisar(false, 'navegador'); return; }
        reiniciar(err.type === 'peer-unavailable' ? 'sin-anfitrion' : 'red');
      });
    }

    iniciar();

    return {
      enviar(msg) { enviarSeguro(conn, msg); },
      cerrar() { cerrado = true; clearTimeout(reintento); limpiar(); }
    };
  }

  App.red = { disponible, codigoNuevo, normalizarCodigo, miId, anfitrion, invitado };
})();
