/*
 * Reconocimiento de voz (opcional) con la Web Speech API del navegador.
 * Funciona bien en Chrome (Android y PC). En Safari es limitado y en Firefox no existe.
 * Necesita permiso de micrófono y que la página esté en https (o localhost).
 *
 *   const oido = App.voz.escuchar({ alTexto(textoNuevo) {...}, alError(tipo) {...} });
 *   oido.olvidar();  // lo escuchado hasta ahora ya no se vuelve a entregar (ej. al cambiar de carta)
 *   oido.detener();
 */
(function () {
  'use strict';
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  function disponible() { return !!SR; }

  /** Minúsculas, sin tildes ni signos: "¡Pastelería!" → "pasteleria". */
  function normalizar(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  /**
   * ¿El texto (ya normalizado) contiene el término?
   * - Frases ("sombrero de paja"): tienen que aparecer completas.
   * - Palabras de 5+ letras también calzan con derivados y plurales (pelota → pelotas, pelotazo).
   */
  function contiene(texto, termino) {
    const t = normalizar(termino);
    if (!t || !texto) return false;
    if (t.includes(' ')) return (' ' + texto + ' ').includes(' ' + t + ' ');
    const raiz = t.length >= 5 ? t.slice(0, -1) : t;
    return texto.split(' ').some(w => w === t || (t.length >= 5 && w.startsWith(raiz) && w.length <= raiz.length + 5));
  }

  function escuchar({ alTexto, alError, idioma = 'es-CL' }) {
    if (!SR) return null;
    let activo = true;
    let rec = null;
    let offset = new Map();   // índice de resultado → largo ya entregado
    let ultimos = null;
    let fallosSeguidos = 0;

    function iniciar() {
      if (!activo) return;
      rec = new SR();
      rec.lang = idioma;
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      offset = new Map();
      ultimos = null;

      rec.onresult = e => {
        fallosSeguidos = 0;
        ultimos = e.results;
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const txt = normalizar(e.results[i][0].transcript);
          const desde = offset.get(i) || 0;
          if (txt.length > desde) {
            const nuevo = txt.slice(desde).trim();
            if (nuevo) alTexto(nuevo);
          }
        }
      };
      rec.onerror = e => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          activo = false;
          alError && alError('permiso');
        } else if (e.error === 'network' && ++fallosSeguidos > 4) {
          activo = false;
          alError && alError('red');
        }
        // 'no-speech' y 'aborted' son normales: se reinicia solo en onend
      };
      // El navegador corta la escucha cada cierto rato: se vuelve a encender
      rec.onend = () => { if (activo) setTimeout(iniciar, 250); };
      try { rec.start(); } catch (e) { if (activo) setTimeout(iniciar, 1000); }
    }

    iniciar();

    return {
      olvidar() {
        if (!ultimos) return;
        for (let i = 0; i < ultimos.length; i++) offset.set(i, normalizar(ultimos[i][0].transcript).length);
      },
      detener() {
        activo = false;
        if (rec) { try { rec.abort(); } catch (e) { /* nada */ } }
      }
    };
  }

  /**
   * Revisa lo escuchado contra una carta. Devuelve { tipo: 'ok'|'tabu', termino } o null.
   * Primero la palabra (la dicen al adivinar), después las prohibidas.
   */
  function revisarCarta(texto, carta, { ok, tabu }) {
    if (ok) {
      const nombre = [carta.palabra].concat(carta.alias || []).find(n => contiene(texto, n));
      if (nombre) return { tipo: 'ok', termino: nombre };
    }
    if (tabu) {
      const p = (carta.prohibidas || []).find(n => contiene(texto, n));
      if (p) return { tipo: 'tabu', termino: p };
    }
    return null;
  }

  /**
   * Todo lo de la carta que aparece en lo escuchado (sin marcar nada: solo para avisar).
   * Devuelve [{ tipo: 'palabra'|'prohibida', termino }].
   */
  function detectar(texto, carta) {
    const r = [];
    [carta.palabra].concat(carta.alias || []).forEach(n => { if (contiene(texto, n)) r.push({ tipo: 'palabra', termino: n }); });
    (carta.prohibidas || []).forEach(n => { if (contiene(texto, n)) r.push({ tipo: 'prohibida', termino: n }); });
    return r;
  }

  /**
   * Pide permiso de micrófono una vez (se llama al empezar la partida, solo si la voz está activada).
   * Devuelve una promesa con true/false. Después el reconocimiento ya no vuelve a preguntar.
   */
  let permiso = null;
  function pedirPermiso() {
    if (!SR) return Promise.resolve(false);
    if (permiso) return permiso;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.resolve(true); // lo pedirá el reconocimiento
    permiso = navigator.mediaDevices.getUserMedia({ audio: true })
      .then(stream => { stream.getTracks().forEach(t => t.stop()); return true; })
      .catch(() => { permiso = null; return false; }); // si lo niega, se puede volver a intentar en otra partida
    return permiso;
  }

  App.voz = { disponible, normalizar, contiene, escuchar, revisarCarta, detectar, pedirPermiso };
})();
