# Juegos de Mesa 🎲

App web para jugar en equipo desde el PC o el celular. Sin instalaciones ni dependencias.

## Juegos
- **🤐 No lo Digas**: describe la palabra sin decir las prohibidas. 14 categorías
  (chilenismos, comida chilena, comida del mundo, Chile, personajes de anime, títulos de anime,
  series, películas, conceptos, dinosaurios, videojuegos, animales, objetos y deportes/juegos).
  Las cartas pueden tener hasta 7 prohibidas y en cada partida se eligen al azar (3, 5 o todas).
- **🃏 Echa la Talla**: completa la frase de la carta negra con la carta más graciosa de tu mano;
  un juez rotativo elige la mejor sin saber de quién es. 5 categorías (Chilensis, Carrete y Pololeo,
  Familia/Pega/Colegio, Internet/Anime/Juegos y 🔥 Sin Filtro +18, apagada por defecto),
  cartas en blanco para escribir y cambio de mano una vez por partida. Se juega con un solo
  celular (pasándolo) o cada uno con el suyo (recomendado).
- **🕵️ Pista Clave**: dos equipos y 25 palabras. El jefe de pistas de cada equipo da una sola
  palabra + un número para que su equipo encuentre sus palabras; hay neutras y una bomba 💣.
  7 categorías (Clásicas, Naturaleza y animales, Comida, Lugares y países, Personajes y oficios,
  Chilensis y Anime/series/juegos) y opción de **pista en voz alta** (el jefe no la escribe).
  Modo **🤝 cooperativo** desde 2 personas: un jefe y el resto adivina, con turnos limitados
  (10, 8 o 6) y las palabras del otro color como trampas que quitan un turno extra.
  Se juega cada uno con su celular (salas) o con un tablero compartido: los jefes ven la clave en
  su celular escribiendo el código de 4 letras del tablero (funciona sin internet).
- **🐧 Pingüinos al Aire**: la torre de control ve las instrucciones y la cabina ve el panel del avión;
  hay que explicarlas con palabras contra el reloj. Dos estilos: con manual (la cabina
  describe una pista y la torre busca la respuesta) o rápido (la torre dicta). 3 niveles; todos juntos, equipos por turnos
  o carrera (todos vuelan a la vez). En salas el panel se puede repartir entre la cabina.
  Se juega en sala o con el panel en un aparato y la torre en otro con un código: con internet
  se sincronizan solos (despegue, aciertos y errores) y sin internet la torre avanza a mano.
  Reglas inspiradas en *Penguin Airlines*.
- **🏛️ Pitutolandia**: senadores que proponen proyectos absurdos, reparten pegas, coimean, chantajean y votan
  en secreto. 3 a 5 jugadores, cada uno con su celular. Reglas inspiradas en *Corruptia*.
- **🔥 ¡Se Quemó el Asado!**: juego de tentar la suerte. Llena tu parrilla carta a carta y sirve antes de que
  te salga una comida repetida. Comidas del 0 al 12, con tantas copias como su número. Pebre, carbón, rociador, quiltro, cuñado opinólogo y suegros. 2 a 8 jugadores, con un
  solo celular (sin internet) o en sala.

## Cómo jugar
- **En el PC:** abre `index.html` con doble clic.
- **En el celular (misma red WiFi):** en la carpeta del proyecto ejecuta
  `python -m http.server 8000` y abre en el celular `http://<IP-del-PC>:8000`
  (la IP la ves con `ipconfig`).
- **Como app instalable:** súbelo a GitHub Pages, Netlify o similar y, desde el
  celular, usa "Agregar a pantalla de inicio". Funciona sin internet después.

Equipos, puntajes, historial y partidas a medias se guardan en el navegador (localStorage).

### Cada uno con su celular 📡
En **Echa la Talla** el botón "Cada uno con su celular" crea la sala igual; los demás entran por
el mismo **🔗 Unirse a una sala** y la app los lleva solita al juego de esa sala.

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
js/juegos/tabu-online.js "No lo Digas" con varios celulares (salas) + "Unirse a una sala"
js/juegos/talla.js       Juego "Echa la Talla" (un celular y salas)
js/juegos/pista-clave.js Juego "Pista Clave" (tablero compartido y salas)
js/sala.js               Base común de salas para juegos nuevos (la usan los tres siguientes)
js/juegos/pinguinos.js   Juego "Pingüinos al Aire"
js/juegos/pituto.js      Juego "Pitutolandia"
js/juegos/asado.js       Juego "¡Se Quemó el Asado!" (un celular y salas)
js/red.js                Conexión entre celulares (anfitrión / invitado)
js/vendor/               PeerJS y generador de QR
js/datos/tabu-palabras.js Banco de palabras (fácil de editar)
js/datos/talla-cartas.js  Cartas de Echa la Talla (fácil de editar)
js/datos/pista-palabras.js Palabras de Pista Clave por categoría (no cambiar el orden de las categorías)
js/datos/pituto-proyectos.js Proyectos y partidos de Pitutolandia (18 proyectos por departamento, ni más ni menos)
sw.js, manifest.json     Modo app / offline
```

## Agregar palabras
Edita `js/datos/tabu-palabras.js`. Cada línea es:
`Palabra|prohibida1,prohibida2,prohibida3,prohibida4,prohibida5`

## Agregar cartas a Echa la Talla
Edita `js/datos/talla-cartas.js`. En `preguntas` cada línea es una carta negra y `____` marca el
espacio (máximo 2). En `respuestas` cada línea es una carta blanca, en minúscula y sin punto final.

## Agregar un juego nuevo
1. Crea `js/juegos/mi-juego.js` con `App.registrarJuego({ id, nombre, icono, color, descripcion, jugadores, abrir(app) {...} })`.
2. Agrégalo con un `<script>` en `index.html` (y en la lista de `sw.js`).
3. Usa `app.render(html, alMontar)` para dibujar pantallas, `app.equipos` para los equipos
   y `app.registrarPartida(...)` al terminar para sumar al marcador general.
4. Si se juega con varios celulares, usa `App.crearSalaJuego({...})` (explicado al inicio de `js/sala.js`).
