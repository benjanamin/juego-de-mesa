# Juegos de Mesa 🎲

App web para jugar en equipo desde el PC o el celular. Sin instalaciones ni dependencias.

## Juegos
- **🤐 No lo Digas**: describe la palabra sin decir las prohibidas. 14 categorías
  (chilenismos, comida chilena, comida del mundo, Chile, personajes de anime, títulos de anime,
  series, películas, conceptos, dinosaurios, videojuegos, animales, objetos y deportes/juegos).
  Las cartas pueden tener hasta 7 prohibidas y en cada partida se eligen al azar (3, 5 o todas).

## Cómo jugar
- **En el PC:** abre `index.html` con doble clic.
- **En el celular (misma red WiFi):** en la carpeta del proyecto ejecuta
  `python -m http.server 8000` y abre en el celular `http://<IP-del-PC>:8000`
  (la IP la ves con `ipconfig`).
- **Como app instalable:** súbelo a GitHub Pages, Netlify o similar y, desde el
  celular, usa "Agregar a pantalla de inicio". Funciona sin internet después.

Equipos, puntajes, historial y partidas a medias se guardan en el navegador (localStorage).

### Cada uno con su celular 📡
En los ajustes de No lo Digas toca **"Cada uno con su celular"**: ese aparato crea una sala
(es el anfitrión y lleva la partida). Los demás entran con el código, el QR o el link
(menú → 🔗 Unirse a una sala). Quien describe ve la carta; su equipo solo ve el reloj; los
demás equipos ven la carta y pueden apretar Tabú.

- Necesita **internet** y que la app esté **publicada con https** (GitHub Pages, Netlify…).
  Abriendo `index.html` con doble clic este modo no funciona.
- Usa [PeerJS](https://peerjs.com/) (WebRTC): el servidor gratuito de PeerJS solo presenta a los
  celulares, los datos viajan directo entre ellos. En algunas WiFi muy cerradas puede fallar;
  con datos móviles suele andar.
- El anfitrión debe mantener la app abierta. Si alguien se cae, vuelve a entrar con el mismo link.

## Estructura
```
index.html               Página principal
css/estilos.css          Estilos
js/app.js                Núcleo: menú, equipos, marcador general, sonido
js/juegos/tabu.js        Juego "No lo Digas"
js/juegos/tabu-online.js "No lo Digas" con varios celulares (salas)
js/red.js                Conexión entre celulares (anfitrión / invitado)
js/vendor/               PeerJS y generador de QR
js/datos/tabu-palabras.js Banco de palabras (fácil de editar)
sw.js, manifest.json     Modo app / offline
```

## Agregar palabras
Edita `js/datos/tabu-palabras.js`. Cada línea es:
`Palabra|prohibida1,prohibida2,prohibida3,prohibida4,prohibida5`

## Agregar un juego nuevo
1. Crea `js/juegos/mi-juego.js` con `App.registrarJuego({ id, nombre, icono, color, descripcion, jugadores, abrir(app) {...} })`.
2. Agrégalo con un `<script>` en `index.html` (y en la lista de `sw.js`).
3. Usa `app.render(html, alMontar)` para dibujar pantallas, `app.equipos` para los equipos
   y `app.registrarPartida(...)` al terminar para sumar al marcador general.
