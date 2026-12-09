/*
 * Palabras de "Pista Clave". Separadas por coma (los saltos de línea son solo para ordenar).
 * Funcionan mejor las palabras con más de un significado (Banco, Gato, Planta…).
 * Usa palabras sueltas (sin espacios). Las repetidas se ignoran.
 *
 * OJO: si cambias esta lista, los jefes de pistas deben tener la misma versión de la app
 * para que la clave en su celular coincida con el tablero.
 */
window.PISTA_PALABRAS = `
Banco, Gato, Planta, Carta, Llave, Cola, Hoja, Pila, Bota, Corte, Lima, Mango, Muñeca, Sierra, Tabla,
Vela, Ratón, Red, Estrella, Capital, Bolsa, Marco, Nota, Copa, Pluma, Radio, Tienda, Traje, Cubo, Pico,
Polo, Cuento, Disco, Golpe, Partido, Ficha, Moneda, Billete, Tarjeta, Cadena, Pata, Lengua, Cabo, Canal,
Puerto, Muelle, Taco, Pana, Cana, Cura, Gemelo, Grano, Cometa, Paleta, Clavo, Botón, Puente, Mesa,
Sobre, Tubo, Línea, Punto, Cruz, Círculo, Bandera, Pantalla, Ola, Ronda, Ala, Banda, Bloque, Caña,
Coco, Cresta, Esfera, Fuente, Hielo, Jarra, Lote, Mina, Nudo, Ojo, Palma, Pase, Piña, Pomelo, Rodaje,
Saco, Tapa, Tiro, Vaso, Visita, Yema, Zapato, Cámara, Escuela, Batería,

Mar, Río, Lago, Isla, Playa, Volcán, Montaña, Cordillera, Desierto, Bosque, Selva, Glaciar, Nieve,
Lluvia, Nube, Rayo, Trueno, Viento, Tormenta, Terremoto, Fuego, Humo, Piedra, Arena, Barro, Oro, Plata,
Cobre, Diamante, Cristal, Hierro, Árbol, Flor, Rosa, Raíz, Semilla, Pasto, Cactus, Hongo, Arcoíris,
Sombra, Eclipse, Planeta, Galaxia, Luna, Sol, Marte, Cielo, Invierno, Verano, Copihue, Araucaria,

Perro, León, Tigre, Oso, Lobo, Zorro, Águila, Cóndor, Pingüino, Ballena, Tiburón, Pulpo, Araña, Abeja,
Mosca, Hormiga, Serpiente, Rana, Tortuga, Conejo, Gallo, Pato, Vaca, Chancho, Oveja, Llama, Huemul,
Puma, Mono, Elefante, Jirafa, Camello, Murciélago, Búho, Loro, Delfín, Foca, Caracol, Gusano, Mariposa,
Dinosaurio, Caballo, Toro, Burro, Cangrejo, Medusa, Ardilla, Cisne, Gorila, Canguro, Zancudo,

Completo, Empanada, Sopaipilla, Pan, Queso, Palta, Tomate, Limón, Naranja, Manzana, Plátano, Uva, Pera,
Sandía, Choclo, Papa, Cebolla, Ajo, Ají, Huevo, Leche, Café, Té, Vino, Cerveza, Chocolate, Helado,
Torta, Galleta, Pizza, Sushi, Hamburguesa, Arroz, Sal, Azúcar, Miel, Pollo, Pescado, Mote, Once, Asado,
Choripán, Kuchen, Pisco, Chicha, Marraqueta, Cazuela, Pebre, Manjar, Frutilla, Charqui, Mermelada,

Mano, Pie, Boca, Nariz, Oreja, Diente, Corazón, Cerebro, Hueso, Sangre, Pelo, Uña, Rodilla, Espalda,
Cuello, Dedo, Brazo, Cabeza, Guata, Ombligo, Codo, Barba, Bigote, Pestaña,

Reloj, Espejo, Lámpara, Silla, Cama, Puerta, Ventana, Techo, Escalera, Candado, Anillo, Collar,
Sombrero, Gorro, Guante, Calcetín, Bufanda, Paraguas, Mochila, Maleta, Billetera, Celular, Computador,
Teclado, Tele, Control, Cable, Enchufe, Ampolleta, Fósforo, Tijera, Cuchillo, Tenedor, Cuchara, Plato,
Taza, Olla, Sartén, Horno, Refrigerador, Lavadora, Escoba, Balde, Jabón, Toalla, Peineta, Cepillo,
Libro, Lápiz, Goma, Cuaderno, Mapa, Brújula, Pelota, Dado, Naipe, Trompo, Volantín, Juguete, Regalo,
Caja, Botella, Corcho, Martillo, Tornillo, Imán, Rueda, Motor, Freno, Bocina, Ancla, Polera, Zapatilla,
Chaleco, Lentes, Corbata, Cinturón, Almohada, Frazada, Sillón, Alfombra, Vela, Linterna, Escudo, Espada,
Flecha, Arco, Corona, Trono, Cofre, Tesoro, Varita, Telescopio, Microscopio, Termómetro, Jeringa,

Avión, Barco, Tren, Micro, Metro, Taxi, Bicicleta, Moto, Cohete, Submarino, Helicóptero, Globo, Camión,
Ambulancia, Tractor, Carreta, Patineta, Ascensor, Teleférico, Semáforo, Carretera, Túnel, Peaje,

Hospital, Cárcel, Iglesia, Museo, Circo, Estadio, Cine, Teatro, Biblioteca, Casino, Hotel, Feria,
Mercado, Castillo, Torre, Pirámide, Faro, Granja, Fábrica, Laboratorio, Oficina, Plaza, Parque, Zoológico,
Cementerio, Aeropuerto, Supermercado, Gimnasio, Piscina, Liceo, Universidad, Kiosco, Bar, Discoteca,

Doctor, Policía, Bombero, Profesor, Ladrón, Detective, Espía, Payaso, Mago, Chef, Piloto, Astronauta,
Soldado, Juez, Abogado, Cartero, Pirata, Vaquero, Princesa, Príncipe, Rey, Reina, Bebé, Abuelo, Suegra,
Vecino, Gigante, Enano, Héroe, Villano, Ninja, Fantasma, Vampiro, Bruja, Dragón, Unicornio, Sirena,
Robot, Alien, Momia, Zombi, Ángel, Diablo, Huaso, Guagua, Pololo, Turista, Cantante, Futbolista,

Amor, Guerra, Paz, Sueño, Miedo, Suerte, Tiempo, Historia, Música, Fiesta, Carrete, Cumpleaños, Navidad,
Boda, Examen, Vacaciones, Viaje, Secreto, Mentira, Verdad, Chiste, Truco, Trampa, Premio, Medalla,
Trofeo, Gol, Penal, Árbitro, Cancha, Pichanga, Raqueta, Guitarra, Piano, Tambor, Trompeta, Violín,
Flauta, Micrófono, Cueca, Baile, Canción, Rodeo, Dieciocho, Fonda, Ramada, Teletón, Lotería, Internet,
Virus, Fantasía, Magia, Leyenda, Ciencia, Dinero, Lucas, Deuda, Sueldo, Pega, Huelga, Elección,

Chile, Perú, Argentina, Brasil, México, España, Francia, Italia, Japón, China, Egipto, Rusia, Inglaterra,
Alemania, Grecia, India, Australia, Valparaíso, Santiago, Pascua, Antártica, Patagonia, Atacama, Chiloé,
Roma, París, Londres, Hollywood, África, Polo, Tokio, Venecia, Viña, Arica, Iquique, Concepción
`;
