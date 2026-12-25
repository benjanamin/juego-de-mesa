// Cache para que la app funcione sin internet una vez instalada.
// Estrategia "red primero": siempre intenta la versión nueva y usa la copia si no hay conexión.
const CACHE = 'juegos-de-mesa-v17';
const ARCHIVOS = [
  './', './index.html', './css/estilos.css', './js/app.js',
  './js/datos/tabu-palabras.js', './js/juegos/tabu.js', './manifest.json', './icono.svg',
  './js/vendor/peerjs.min.js', './js/vendor/qrcode.js', './js/red.js', './js/voz.js', './js/juegos/tabu-online.js',
  './js/datos/talla-cartas.js', './js/juegos/talla.js',
  './js/datos/pista-palabras.js', './js/juegos/pista-clave.js',
  './js/sala.js', './js/juegos/pinguinos.js', './js/datos/pituto-proyectos.js', './js/juegos/pituto.js',
  './js/juegos/asado.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(claves => Promise.all(claves.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        const copia = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copia));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
