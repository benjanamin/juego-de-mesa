/*
 * Palabras de "Pista Clave", por categoría. Separadas por coma (los saltos de línea son solo para ordenar).
 * Funcionan mejor las palabras con más de un significado (Banco, Gato, Planta…).
 * Usa palabras sueltas (sin espacios). Las repetidas se ignoran. Cada categoría necesita al menos 25.
 *
 * OJO:
 *  - NO cambies el ORDEN de las categorías ni borres ninguna (el código del tablero las usa por posición).
 *    Las nuevas van al final (máximo 10 en total).
 *  - Si cambias las palabras, los jefes de pistas deben tener la misma versión de la app
 *    para que la clave en su celular coincida con el tablero.
 */
window.PISTA_CATEGORIAS = [
  {
    id: 'clasicas', nombre: 'Clásicas', icono: '🎲',
    palabras: `
Banco, Gato, Planta, Carta, Llave, Cola, Hoja, Pila, Bota, Corte, Lima, Mango, Muñeca, Sierra, Tabla,
Vela, Ratón, Red, Estrella, Capital, Bolsa, Marco, Nota, Copa, Pluma, Radio, Tienda, Traje, Cubo, Pico,
Polo, Cuento, Disco, Golpe, Partido, Ficha, Moneda, Billete, Tarjeta, Cadena, Pata, Lengua, Cabo, Canal,
Puerto, Muelle, Gemelo, Grano, Cometa, Paleta, Clavo, Botón, Puente, Mesa, Sobre, Tubo, Línea, Punto,
Cruz, Círculo, Bandera, Pantalla, Ola, Ronda, Ala, Banda, Bloque, Caña, Coco, Esfera, Fuente, Jarra,
Mina, Nudo, Ojo, Palma, Pase, Saco, Tapa, Tiro, Vaso, Visita, Yema, Zapato, Cámara, Batería,
Mano, Pie, Boca, Nariz, Oreja, Diente, Corazón, Cerebro, Hueso, Sangre, Pelo, Uña, Rodilla, Espalda,
Cuello, Dedo, Brazo, Cabeza, Ombligo, Codo, Barba, Bigote,
Reloj, Espejo, Lámpara, Silla, Cama, Puerta, Ventana, Techo, Escalera, Candado, Anillo, Collar,
Sombrero, Guante, Calcetín, Bufanda, Paraguas, Mochila, Maleta, Billetera, Celular, Computador,
Teclado, Control, Cable, Enchufe, Fósforo, Tijera, Cuchillo, Tenedor, Cuchara, Plato, Taza, Olla,
Sartén, Horno, Refrigerador, Escoba, Balde, Jabón, Toalla, Cepillo, Libro, Lápiz, Goma, Cuaderno, Mapa,
Brújula, Pelota, Dado, Naipe, Juguete, Regalo, Caja, Botella, Corcho, Martillo, Tornillo, Imán, Rueda,
Motor, Freno, Bocina, Ancla, Lentes, Corbata, Cinturón, Almohada, Alfombra, Linterna, Escudo, Espada,
Flecha, Arco, Corona, Trono, Cofre, Tesoro, Varita, Telescopio, Microscopio, Termómetro, Jeringa,
Avión, Barco, Tren, Taxi, Bicicleta, Moto, Cohete, Submarino, Helicóptero, Globo, Camión, Ambulancia,
Tractor, Patineta, Semáforo, Carretera, Túnel,
Amor, Guerra, Paz, Sueño, Miedo, Suerte, Tiempo, Historia, Música, Fiesta, Cumpleaños, Navidad, Boda,
Examen, Vacaciones, Viaje, Secreto, Mentira, Verdad, Chiste, Truco, Trampa, Premio, Medalla, Trofeo,
Gol, Penal, Raqueta, Guitarra, Piano, Tambor, Trompeta, Violín, Flauta, Micrófono, Baile, Canción,
Lotería, Internet, Virus, Magia, Leyenda, Ciencia, Dinero, Deuda, Sueldo, Huelga, Elección`
  },
  {
    id: 'naturaleza', nombre: 'Naturaleza y animales', icono: '🌋',
    palabras: `
Mar, Río, Lago, Isla, Playa, Volcán, Montaña, Desierto, Bosque, Selva, Glaciar, Nieve, Lluvia, Nube,
Rayo, Trueno, Viento, Tormenta, Terremoto, Fuego, Humo, Piedra, Arena, Barro, Oro, Plata, Cobre,
Diamante, Cristal, Hierro, Árbol, Flor, Rosa, Raíz, Semilla, Pasto, Cactus, Hongo, Arcoíris, Sombra,
Eclipse, Planeta, Galaxia, Luna, Sol, Marte, Cielo, Invierno, Verano, Otoño, Primavera, Cascada, Cueva,
Ola, Hielo, Estrella, Cometa, Palma, Coco, Planta, Hoja,
Perro, Gato, León, Tigre, Oso, Lobo, Zorro, Águila, Cóndor, Pingüino, Ballena, Tiburón, Pulpo, Araña,
Abeja, Mosca, Hormiga, Serpiente, Rana, Tortuga, Conejo, Gallo, Pato, Vaca, Chancho, Oveja, Llama,
Puma, Mono, Elefante, Jirafa, Camello, Murciélago, Búho, Loro, Delfín, Foca, Caracol, Gusano,
Mariposa, Dinosaurio, Caballo, Toro, Burro, Cangrejo, Medusa, Ardilla, Cisne, Gorila, Canguro,
Zancudo, Ratón, Cocodrilo, Hipopótamo, Rinoceronte, Cebra, Panda, Koala, Flamenco, Pavo, Paloma,
Cucaracha, Escorpión, Lagartija, Erizo, Mapache, Castor, Morsa, Nutria, Ganso, Gaviota`
  },
  {
    id: 'comida', nombre: 'Comida', icono: '🍔',
    palabras: `
Pan, Queso, Palta, Tomate, Limón, Naranja, Manzana, Plátano, Uva, Pera, Sandía, Melón, Piña, Frutilla,
Cereza, Durazno, Kiwi, Coco, Mango, Lima, Choclo, Papa, Cebolla, Ajo, Ají, Zanahoria, Lechuga, Pepino,
Huevo, Leche, Café, Té, Vino, Cerveza, Jugo, Agua, Bebida, Chocolate, Helado, Torta, Galleta, Pizza,
Sushi, Hamburguesa, Arroz, Fideos, Sal, Azúcar, Miel, Pimienta, Mostaza, Mayonesa, Ketchup, Pollo,
Pescado, Carne, Jamón, Salchicha, Tocino, Atún, Camarón, Mantequilla, Yogur, Cereal, Avena, Tostada,
Sándwich, Taco, Burrito, Nachos, Ramen, Lasaña, Ravioles, Ñoquis, Sopa, Ensalada, Puré, Papas,
Paleta, Chicle, Caramelo, Gomita, Flan, Donut, Pastel, Crepe, Waffle, Popcorn, Grano, Yema, Copa,
Botella, Olla, Sartén, Horno, Cuchara, Tenedor, Plato, Taza`
  },
  {
    id: 'lugares', nombre: 'Lugares y países', icono: '🗺️',
    palabras: `
Hospital, Cárcel, Iglesia, Museo, Circo, Estadio, Cine, Teatro, Biblioteca, Casino, Hotel, Mercado,
Castillo, Torre, Pirámide, Faro, Granja, Fábrica, Laboratorio, Oficina, Plaza, Parque, Zoológico,
Cementerio, Aeropuerto, Supermercado, Gimnasio, Piscina, Universidad, Escuela, Bar, Discoteca, Banco,
Puerto, Puente, Isla, Playa, Desierto, Selva, Polo, Luna, Marte, Espacio, Cocina, Baño, Living, Jardín,
Garaje, Sótano, Ático, Balcón, Ascensor, Palacio, Templo, Museo, Muralla, Coliseo, Barrio, Ciudad, Pueblo,
Chile, Perú, Argentina, Brasil, México, España, Francia, Italia, Japón, China, Egipto, Rusia, Inglaterra,
Alemania, Grecia, India, Australia, Canadá, Cuba, Colombia, Bolivia, Uruguay, Corea, Holanda, Suiza,
Noruega, Turquía, Marruecos, Hawái, Roma, París, Londres, Hollywood, África, Europa, Asia, Tokio,
Venecia, Atlántida, Amazonas, Sahara, Himalaya, Everest, Caribe, Vaticano, Olimpo`
  },
  {
    id: 'personajes', nombre: 'Personajes y oficios', icono: '🦸',
    palabras: `
Doctor, Policía, Bombero, Profesor, Ladrón, Detective, Espía, Payaso, Mago, Chef, Piloto, Astronauta,
Soldado, Juez, Abogado, Cartero, Pirata, Vaquero, Princesa, Príncipe, Rey, Reina, Bebé, Abuelo, Suegra,
Vecino, Gigante, Enano, Héroe, Villano, Ninja, Fantasma, Vampiro, Bruja, Dragón, Unicornio, Sirena,
Robot, Alien, Momia, Zombi, Ángel, Diablo, Turista, Cantante, Futbolista, Árbitro, Dentista, Enfermera,
Carpintero, Pescador, Granjero, Minero, Jardinero, Panadero, Peluquero, Cajero, Guardia, Chofer,
Científico, Inventor, Explorador, Caballero, Samurái, Vikingo, Faraón, Emperador, Presidente, Alcalde,
Monja, Cura, Sacerdote, Hada, Duende, Ogro, Elfo, Hechicero, Cíclope, Centauro, Fénix, Yeti, Influencer,
Youtuber, Gamer, Actor, Modelo, Bailarín, Boxeador, Nadador, Ciclista, Tenista, Capitán, Marinero,
Mesero, Estudiante, Jefe, Gemelo, Estrella`
  },
  {
    id: 'chile', nombre: 'Chilensis', icono: '🇨🇱',
    palabras: `
Completo, Empanada, Sopaipilla, Marraqueta, Pebre, Cazuela, Mote, Once, Asado, Choripán, Kuchen, Charqui,
Manjar, Humita, Pastel, Chorrillana, Curanto, Chupe, Alfajor, Palta, Choclo, Pisco, Piscola, Chicha,
Chela, Navegado, Terremoto, Huaso, Cueca, Rodeo, Dieciocho, Fonda, Ramada, Teletón, Copihue, Araucaria,
Huemul, Cóndor, Micro, Metro, Liceo, Pololo, Polola, Guagua, Cabro, Lolo, Pega, Lucas, Luca, Gamba,
Carrete, Previa, Pichanga, Volantín, Trompo, Emboque, Valparaíso, Viña, Chiloé, Atacama, Patagonia,
Pascua, Moai, Arica, Iquique, Concepción, Santiago, Temuco, Antofagasta, Guata, Pana, Cana, Taco, Pituto,
Cahuín, Copucha, Pucho, Cuico, Pilucho, Polera, Chaleco, Kiosco, Feria, Animita, Cerro, Ascensor,
Teleférico, Cordillera, Temblor, Salitre, Cobre, Minero, Pirquén, Mapuche, Kultrún, Trutruca, Chamanto,
Espuela, Carreta, Peaje, Almacén, Cachureo, Gásfiter, Junaeb, Sencillo, Bencina, Fome`
  },
  {
    id: 'pop', nombre: 'Anime, series y juegos', icono: '🎮',
    palabras: `
Goku, Vegeta, Gohan, Naruto, Sasuke, Luffy, Zoro, Tanjiro, Nezuko, Eren, Titán, Saitama, Pikachu, Ash,
Pokébola, Charizard, Totoro, Doraemon, Kamehameha, Shinigami, Mario, Luigi, Bowser, Yoshi, Sonic, Kirby,
Link, Zelda, Pacman, Tetris, Minecraft, Creeper, Fortnite, Roblox, Kratos, Batman, Superman, Spiderman,
Hulk, Thor, Thanos, Groot, Wolverine, Deadpool, Joker, Shrek, Simba, Nemo, Elsa, Stitch, Minion,
Pinocho, Cenicienta, Aladino, Hércules, Mulán, Tarzán, Rapunzel, Moana, Buzz, Woody, Yoda, Vader,
Hogwarts, Gandalf, Frodo, Sauron, Avatar, Titanic, Matrix, Godzilla, Barbie, Lego, Homero, Bart,
Patricio, Calamardo, Scooby, Garfield, Snoopy, Mickey, Goofy, Pluto, Chucky, Drácula, Frankenstein,
Sherlock, Rocky, Rambo, Terminator, Tamagotchi, Gameboy, Joystick, Jefe, Nivel, Vida, Espada, Escudo,
Poción, Dragón, Zombi, Mago, Ninja, Robot, Alien, Fantasma, Samurái, Portal, Tesoro, Corona, Estrella,
Hongo, Moneda`
  }
];
