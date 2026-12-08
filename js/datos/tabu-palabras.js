/*
 * Banco de palabras de "No lo Digas".
 *
 * Formato de cada línea:   Palabra|prohibida1,prohibida2,prohibida3,prohibida4,prohibida5
 * Puede tener más de 5 prohibidas: el juego elige al azar según la dificultad.
 * Otros nombres de la misma palabra van con "=":  Nombre=Alias1=Alias2|prohibidas...
 * (se muestran en chico bajo la palabra y tampoco se pueden decir)
 * Opcional, una imagen de ayuda:  Palabra|prohibidas|Título del artículo en Wikipedia (inglés)
 * Para agregar una categoría nueva, copia un bloque { id, nombre, icono, cartas }.
 * El id debe ser único y no cambiar (se usa para recordar las cartas ya vistas).
 */
window.TABU_CATEGORIAS = [
  {
    id: 'chilenismos', nombre: 'Chilenismos', icono: '🗣️', cartas: `
Pololo|novio,pareja,amor,andar,polola
Fome|aburrido,lata,gracia,divertido,entretenido
Bacán|genial,bueno,increíble,cool,pulento
Cachai|entiendes,cachar,sabes,comprender,pregunta
Al tiro|rápido,ahora,inmediatamente,ya,pronto
Carrete|fiesta,salir,noche,copete,bailar
Copete|alcohol,trago,beber,cerveza,piscola
Pega|trabajo,oficina,jefe,sueldo,pegar
Luca|mil,pesos,billete,plata,dinero
Guagua|bebé,niño,pañal,recién nacido,mamadera
Cabro chico|niño,pequeño,infancia,colegio,menor
Flaite|delincuente,choro,ropa,barrio,ordinario
Cuico|rico,clase alta,Las Condes,millonario,pituco
Weón|amigo,garabato,tonto,compadre,palabra
Choro|valiente,mejillón,bacán,flaite,ladrón
Cuático|exagerado,increíble,loco,impactante,fuerte
Pulento|bacán,genial,bueno,excelente,top
Gallo|hombre,tipo,pollo,gallina,persona
Mina|mujer,chica,bonita,mineral,minero
Taco|tráfico,auto,atasco,calle,zapato
Micro|bus,transporte,locomoción,pasaje,Red
Pituto|contacto,trabajo,amigo,ayuda,recomendación
Cahuín|chisme,pelea,copucha,lío,problema
Copucha|chisme,rumor,pelambre,contar,secreto
Pelambre|chisme,hablar,espalda,criticar,mal
Hacer la cimarra|faltar,colegio,clases,escaparse,capear
Patiperro|viajar,mochila,recorrer,aventura,turista
Chato|aburrido,cansado,harto,lleno,plano
Achuntar|acertar,adivinar,suerte,atinar,blanco
Cachureo|cosas,viejas,basura,acumular,cachurear
Sapear|mirar,espiar,copuchento,observar,sapo
Pasarlo chancho|divertirse,bien,cerdo,disfrutar,carrete
Polerón|ropa,abrigo,capucha,polera,frío
Once|merienda,tarde,pan,té,número
Chela|cerveza,copete,schop,lata,tomar
Echar la talla|broma,chiste,humor,reír,bromear
Sacar la vuelta|flojear,trabajar,evitar,descansar,pega
Condoro|error,metida de pata,Condorito,equivocación,embarrarla
Gauchada|favor,ayuda,amigo,pedir,hacer
Ene|mucho,harto,cantidad,letra,montón
Gil|tonto,leso,ingenuo,bobo,engañado
Leso|tonto,gil,bobo,despistado,distraído
Pinchar|coquetear,pinchazo,aguja,besar,atracar
Chascón|pelo,despeinado,desordenado,melena,peinar
Guata|panza,barriga,estómago,ombligo,guatón
Pichanga|fútbol,partido,amigos,pelota,cancha
Cabrearse|aburrirse,chatearse,harto,cansarse,cabra
Bajonear|triste,deprimido,bajón,ánimo,comer
Caleta|mucho,harto,ene,montón,cantidad
Quiltro|perro,callejero,raza,mezcla,calle
Pucha|lástima,expresión,rayos,pena,lamento
`},
  {
    id: 'comida-chilena', nombre: 'Comida chilena', icono: '🥟', cartas: `
Completo|hot dog,vienesa,palta,tomate,mayonesa
Empanada de pino|carne,horno,cebolla,dieciocho,masa
Sopaipilla|zapallo,frita,masa,lluvia,pebre
Pebre|tomate,cebolla,cilantro,ají,salsa
Pastel de choclo|maíz,horno,pino,greda,verano
Humitas|choclo,hoja,maíz,albahaca,cocer
Cazuela|sopa,caldo,pollo,papa,zapallo
Charquicán|zapallo,papa,carne,huevo,guiso
Porotos con riendas|legumbres,tallarines,zapallo,plato,frejoles
Mote con huesillo|durazno,trigo,bebida,verano,jugo
Chorrillana|papas fritas,carne,cebolla,huevo,Valparaíso
Terremoto|pipeño,helado,piña,trago,fiestas patrias
Curanto|Chiloé,hoyo,piedras,mariscos,hojas
Chacarero|porotos verdes,carne,ají,pan,churrasco
Barros Luco|carne,queso,pan,presidente,sándwich
Marraqueta|pan,batido,crujiente,panadería,francés
Hallulla|pan,redondo,plano,panadería,mantequilla
Manjar|dulce de leche,leche,dulce,cajeta,untar
Calzones rotos|dulce,frito,azúcar flor,masa,ropa interior
Leche asada|postre,huevo,horno,flan,caramelo
Chilenitos|manjar,merengue,galleta,dulce,alfajor
Kuchen|torta,alemán,sur,fruta,Frutillar
Pan amasado|horno,campo,masa,harina,manteca
Choripán|chorizo,pan,asado,parrilla,longaniza
Asado|parrilla,carbón,carne,dieciocho,choripán
Pantrucas|sopa,masa,trozos,caldo,harina
Paila marina|mariscos,sopa,caldo,pescado,mar
Machas a la parmesana|queso,mariscos,horno,concha,entrada
Ceviche|pescado,limón,crudo,Perú,cebolla
Cola de mono|navidad,café,aguardiente,leche,trago
Pan de pascua|navidad,queque,frutas confitadas,diciembre,dulce
Palta|aguacate,verde,completo,pan,tostada
Cochayuyo|alga,mar,café,cortar,costa
Chancho en piedra|salsa,tomate,mortero,ajo,ají
Merkén|ají,ahumado,mapuche,condimento,picante
Cuchuflí|barquillo,manjar,tubo,dulce,galleta
Berlín|manjar,crema,pastelería,frito,Alemania
Piscola|pisco,Coca-Cola,copete,trago,bebida
Fanschop|cerveza,Fanta,schop,mezcla,naranja
Italiano|completo,palta,tomate,mayonesa,Italia
Mote|trigo,huesillo,grano,cocido,durazno
`},
  {
    id: 'comida', nombre: 'Comida del mundo', icono: '🍕', cartas: `
Pizza|Italia,queso,masa,horno,pepperoni
Hamburguesa|carne,pan,McDonald's,papas fritas,queso
Sushi|Japón,arroz,pescado,alga,palillos
Tacos|México,tortilla,carne,picante,guacamole
Lasaña|Italia,capas,pasta,salsa,horno
Spaghetti|pasta,tallarines,Italia,salsa,boloñesa
Ramen|Japón,sopa,fideos,caldo,huevo
Paella|España,arroz,mariscos,sartén,azafrán
Burrito|México,tortilla,enrollar,frijoles,carne
Guacamole|palta,México,salsa,dip,nachos
Nachos|tortilla,queso,México,crujiente,dip
Croissant|Francia,pan,mantequilla,desayuno,medialuna
Hot dog|vienesa,pan,completo,mostaza,Estados Unidos
Papas fritas|papa,aceite,ketchup,McDonald's,crujientes
Kebab|Turquía,carne,pan,giratorio,shawarma
Dumplings|China,masa,vapor,relleno,gyoza
Arroz chaufa|chino,arroz,huevo,frito,salsa de soya
Pollo asado|horno,gallina,ave,piernas,trutro
Panqueques|desayuno,sartén,miel,masa,delgados
Waffles|cuadrados,desayuno,miel,masa,plancha
Donas|rosquilla,glaseado,Homero,agujero,dulce
Brownie|chocolate,cuadrado,postre,horno,nueces
Cheesecake|queso,torta,postre,frutos rojos,galleta
Helado|frío,cono,sabores,verano,barquillo
Chocolate|cacao,dulce,barra,leche,amargo
Tiramisú|Italia,café,postre,mascarpone,bizcocho
Flan|postre,caramelo,huevo,leche,gelatina
Panqueque con manjar|crepe,dulce,enrollado,postre,sartén
Ensalada|lechuga,tomate,verduras,dieta,aliño
Sopa|caldo,cuchara,plato,caliente,crema
Tortilla de papas|España,huevo,sartén,papa,cebolla
Omelette|huevo,sartén,queso,francesa,desayuno
Huevo frito|sartén,yema,aceite,clara,desayuno
Tostada|pan,tostador,mantequilla,desayuno,palta
Sándwich|pan,jamón,queso,colación,emparedado
Palomitas|maíz,cine,cabritas,microondas,mantequilla
Fondue|queso,derretido,Suiza,olla,pinchar
Hummus|garbanzos,pasta,árabe,untar,tahini
Falafel|garbanzos,frito,árabe,bolitas,vegetariano
Curry|India,salsa,picante,amarillo,especias
Pad thai|Tailandia,fideos,maní,salteado,camarón
Ravioles|pasta,relleno,Italia,cuadrados,salsa
Ñoquis|papa,pasta,29,Italia,masa
Risotto|arroz,Italia,cremoso,queso,champiñones
Milanesa|carne,apanada,frita,Argentina,pan rallado
Arepa|Venezuela,maíz,masa,rellena,redonda
Alfajor|galleta,manjar,Argentina,chocolate,dulce
Churros|frito,masa,azúcar,chocolate,España
Brochetas|palito,carne,parrilla,verduras,pinchar
Costillas|cerdo,BBQ,hueso,parrilla,salsa
`},
  {
    id: 'chile', nombre: 'Chile: lugares y cultura', icono: '🏔️', cartas: `
Valparaíso|puerto,cerros,ascensores,Viña,porteño
Isla de Pascua|moái,Rapa Nui,Polinesia,Pacífico,estatua
Torres del Paine|Patagonia,parque nacional,montañas,Magallanes,cuernos
Desierto de Atacama|árido,norte,seco,San Pedro,arena
Chiloé|isla,palafitos,curanto,iglesias,Trauco
Fiestas Patrias|dieciocho,septiembre,fondas,cueca,independencia
Cueca|baile,pañuelo,huaso,dieciocho,nacional
Huaso|campo,caballo,sombrero,manta,rodeo
Fonda|dieciocho,ramada,comida,baile,fiestas patrias
Teletón|Don Francisco,donar,niños,meta,beneficencia
Don Francisco|Sábado Gigante,Teletón,animador,televisión,Kreutzberger
Condorito|historieta,pájaro,Pelotillehue,cómic,Yayita
Pablo Neruda|poeta,Nobel,Isla Negra,Veinte poemas,escritor
Gabriela Mistral|poeta,Nobel,profesora,Elqui,mujer
Violeta Parra|Gracias a la vida,cantante,folclore,Nicanor,guitarra
Víctor Jara|cantante,Te recuerdo Amanda,estadio,folclore,guitarra
Alexis Sánchez|futbolista,Niño Maravilla,Tocopilla,Inter,Barcelona
La Roja|selección,fútbol,Copa América,camiseta,Chile
Colo-Colo|fútbol,Cacique,Monumental,popular,equipo
Cerro San Cristóbal|Santiago,virgen,funicular,teleférico,Parque Metropolitano
Metro de Santiago|tren,subterráneo,línea,estación,Baquedano
Mapuche|pueblo originario,sur,Araucanía,mapudungun,kultrún
Pudú|ciervo,pequeño,sur,bosque,animal
Huemul|ciervo,escudo,Patagonia,peligro,animal
Cóndor|ave,escudo,Andes,volar,grande
Copihue|flor,nacional,rojo,sur,campana
Cordillera de los Andes|montañas,nieve,Argentina,Aconcagua,límite
Festival de Viña|Quinta Vergara,Gaviota,monstruo,humor,canciones
Pisco|uva,Perú,piscola,destilado,Elqui
Vino|uva,tinto,blanco,botella,carmenere
Rodeo|caballos,huasos,medialuna,novillo,collera
Santiago|capital,ciudad,Costanera,Metro,Mapocho
Río Mapocho|río,Santiago,sucio,agua,puente
Volantín|cometa,hilo,viento,dieciocho,comisión
Trompo|girar,cordel,juguete,dieciocho,bailar
Rayuela|tejo,lienzo,cuerda,huaso,lanzar
Emboque|juguete,palito,cordel,embocar,típico
Sky Costanera|edificio,alto,Santiago,mirador,torre
Los Jaivas|banda,Mira niñita,Alturas de Machu Picchu,rock,Parra
Mon Laferte|cantante,Viña,tatuajes,Tu falta de querer,México
`},
  {
    id: 'anime', nombre: 'Personajes de anime', icono: '🍥', cartas: `
Goku|Dragon Ball,saiyajin,Kamehameha,Vegeta,pelo
Vegeta|príncipe,saiyajin,Goku,Dragon Ball,orgullo
Naruto|ninja,Hokage,zorro,Sasuke,ramen
Sasuke|Uchiha,Naruto,Sharingan,venganza,hermano
Luffy|One Piece,pirata,sombrero de paja,goma,rey
Zoro|espadas,One Piece,perdido,Luffy,tres
Pikachu|Pokémon,amarillo,eléctrico,Ash,ratón
Ash Ketchum|Pokémon,entrenador,Pikachu,gorra,Pueblo Paleta
Light Yagami|Death Note,cuaderno,Kira,L,matar
L|Death Note,detective,dulces,Kira,letra
Eren Jaeger|titanes,Ataque,muralla,Mikasa,libertad
Mikasa|Eren,titanes,bufanda,Ackerman,soldado
Levi|titanes,capitán,Ackerman,limpieza,fuerte
Tanjiro|Demon Slayer,demonios,hermana,Nezuko,espada
Nezuko|Demon Slayer,bambú,demonio,hermana,Tanjiro
Saitama|One Punch Man,calvo,golpe,héroe,fuerte
Gojo Satoru|Jujutsu Kaisen,venda,ojos,infinito,profesor
Sailor Moon|guerrera,luna,Serena,marinero,transformación
Doraemon|gato,robot,bolsillo,azul,Nobita
Totoro|Ghibli,Miyazaki,gato bus,bosque,gris
Edward Elric|Fullmetal,alquimista,hermano,Alphonse,brazo
Seiya|Caballeros del Zodiaco,Pegaso,Atenea,armadura,meteoro
Shinji Ikari|Evangelion,robot,piloto,padre,Misato
Deku|My Hero Academia,All Might,héroe,poder,pecas
Gon|Hunter x Hunter,Killua,caña,padre,cazador
Killua|Gon,Hunter,asesino,pelo blanco,electricidad
Inuyasha|perro,medio demonio,Kagome,orejas,espada
Ranma|agua fría,mujer,transformación,artes marciales,panda
Oliver Atom|Supercampeones,fútbol,Benji,Japón,balón
Chihiro|Ghibli,El viaje,baños,padres,cerdos
Spike Spiegel|Cowboy Bebop,cazarrecompensas,espacio,cigarro,jazz
Ichigo Kurosaki|Bleach,shinigami,espada,naranja,Rukia
Kakashi|Naruto,maestro,máscara,Sharingan,libro
Itachi|Uchiha,Sasuke,Akatsuki,hermano,Sharingan
Nami|One Piece,navegante,mapas,dinero,pelo naranja
Chopper|One Piece,reno,médico,nariz azul,Luffy
Anya Forger|Spy x Family,telepatía,maní,espía,niña
Frieren|elfa,maga,Himmel,viaje,Más allá
Denji|Chainsaw Man,motosierra,Pochita,demonio,Makima
Gohan|Goku,hijo,Dragon Ball,Picolo,estudiante
Picolo|verde,namekiano,Dragon Ball,antenas,Gohan
Mewtwo|Pokémon,clon,psíquico,legendario,Mew
`},
  {
    id: 'animes', nombre: 'Animes (títulos)', icono: '📺', cartas: `
Dragon Ball=Doragon Bōru|Goku,esferas,Vegeta,Shenlong,Toriyama,saiyajin,kamehameha
Naruto Shippuden=Naruto Shippūden|ninja,Konoha,Sasuke,Hokage,zorro,ramen,Kakashi
One Piece=Wan Pīsu|Luffy,piratas,sombrero de paja,tesoro,Zoro,goma,barco
Ataque a los Titanes=Shingeki no Kyojin=Attack on Titan|gigantes,murallas,Eren,Levi,Mikasa,humanidad,comer
Death Note=Desu Nōto|cuaderno,Light,L,Kira,shinigami,morir,manzana
Los Caballeros del Zodiaco=Saint Seiya=Seinto Seiya|Seiya,Atenea,armaduras,cosmos,Pegaso,santuario,signos
Guardianes de la Noche=Kimetsu no Yaiba=Demon Slayer|Tanjiro,Nezuko,demonios,espada,respiración,cazadores,hermana
My Hero Academia=Boku no Hīrō Akademia|Deku,héroes,All Might,quirk,poderes,academia,UA
Hunter x Hunter=Hantā Hantā|Gon,Killua,cazador,licencia,nen,Hisoka,examen
Fullmetal Alchemist=Hagane no Renkinjutsushi|alquimia,Edward,hermanos,armadura,piedra filosofal,Alphonse,brazo
Neon Genesis Evangelion=Shin Seiki Evangerion|Shinji,robots,ángeles,EVA,NERV,piloto,Rei
Cowboy Bebop=Kaubōi Bibappu|Spike,nave,cazarrecompensas,jazz,espacio,Faye,Jet
Mi vecino Totoro=Tonari no Totoro=My Neighbor Totoro|Ghibli,Miyazaki,bosque,gatobús,hermanas,espíritu,gordo
El viaje de Chihiro=Sen to Chihiro no Kamikakushi=Spirited Away|Ghibli,Miyazaki,baños,Haku,padres,cerdos,Sin Cara
La princesa Mononoke=Mononoke Hime=Princess Mononoke|Ghibli,bosque,lobos,Ashitaka,dioses,San,Miyazaki
El castillo ambulante=Hauru no Ugoku Shiro=Howl's Moving Castle|Ghibli,Howl,Sophie,bruja,caminar,Calcifer,Miyazaki
Kiki: Entregas a domicilio=Majo no Takkyūbin=Kiki's Delivery Service|bruja,escoba,gato negro,Ghibli,pan,volar,repartir
Tu nombre=Kimi no Na wa=Your Name|Shinkai,cometa,cuerpos,intercambiar,Mitsuha,Taki,hilo rojo
Akira|Tokio,moto roja,Tetsuo,Kaneda,psíquico,explosión,Neo-Tokio
One Punch Man=Wanpanman|Saitama,calvo,golpe,héroe,Genos,aburrido,fuerte
Jujutsu Kaisen=Hechicería y Batallas|Gojo,Itadori,maldiciones,Sukuna,dedos,hechiceros,venda
Chainsaw Man=Chensō Man|Denji,motosierra,demonios,Makima,Power,Pochita,cazadores
Spy x Family=Supai Famirī|Anya,Loid,Yor,espía,asesina,telepatía,familia
Tokyo Ghoul=Tōkyō Gūru|Kaneki,ghoul,comer,carne humana,máscara,ojo,mitad
Sword Art Online=SAO|videojuego,virtual,Kirito,Asuna,atrapados,espadas,realidad
Bleach=Burīchi|Ichigo,shinigami,espada,almas,Rukia,hollow,Zanpakuto
Súper Campeones=Captain Tsubasa=Oliver y Benji|fútbol,Oliver,Benji,cancha,larga,tiro,Japón
Dr. Slump=Dokutā Suranpu|Arale,robot,Toriyama,pingüino,lentes,Senbei,caca
Ranma ½=Ranma Nibun no Ichi|agua fría,chica,Akane,artes marciales,panda,maldición,transformarse
Yu-Gi-Oh!=Yūgiō|cartas,duelo,Yugi,pirámide,Kaiba,dragón,monstruos
Digimon=Dejimon|digimundo,Agumon,digivice,digievolucionar,niños elegidos,monstruos digitales,Pokémon
Detective Conan=Meitantei Konan=Case Closed|niño,detective,lentes,veneno,crimen,Ran,pequeño
Sakura Card Captor=Kādokyaputā Sakura=Cardcaptor Sakura|cartas,Kero,magia,báculo,Clow,Tomoyo,Shaoran
Haikyuu!!=Haikyū!!|vóleibol,Hinata,Kageyama,saltar,cuervos,colegio,red
Slam Dunk=Suramu Danku|básquetbol,Sakuragi,pelirrojo,canasta,Rukawa,colegio,clavada
Mob Psycho 100=Mobu Saiko Hyaku|Dimple,psíquico,Reigen,poderes,cien,explosión,escuela
Fairy Tail=Fearī Teiru|Natsu,gremio,magos,dragón,Lucy,Happy,fuego
Black Clover=Burakku Kurōbā|Asta,magia,grimorio,capitán,mago,Yuno,antimagia
Code Geass=Kōdo Giasu|Lelouch,geass,ojo,Zero,rebelión,Britannia,robots
Steins;Gate=Shutainzu Gēto|viaje en el tiempo,microondas,científico loco,Okabe,líneas temporales,laboratorio,Kurisu
Dr. Stone=Dokutā Sutōn|piedra,petrificados,ciencia,Senku,civilización,inventos,estatuas
Vinland Saga=Vinrando Saga|vikingos,Thorfinn,venganza,Askeladd,granja,guerra,Islandia
Frieren: Más allá del final del viaje=Sōsō no Frieren=Frieren: Beyond Journey's End|elfa,maga,héroe,viaje,Himmel,demonios,tiempo
Solo Leveling=Ore dake Level Up na Ken|Jin-Woo,cazador,niveles,mazmorras,sombras,débil,sistema
Oshi no Ko=【推しの子】|idol,gemelos,renacer,Ai,actriz,fama,estrella
Bocchi the Rock!=Botchi za Rokku!|guitarra,banda,tímida,rock,Bocchi,ansiedad,rosado
Blue Lock=Burū Rokku|fútbol,delantero,egoísta,Isagi,Japón,selección,encierro
Kaiju No. 8=Kaijū 8-gō|monstruos,kaiju,transformarse,Kafka,defensa,limpieza,número
Candy Candy=Kyandi Kyandi|huérfana,rubia,Terry,Anthony,colitas,llorar,Albert
Heidi=Arupusu no Shōjo Haiji|montañas,abuelo,Alpes,cabras,Pedro,Clara,Suiza
Marco=Haha wo Tazunete Sanzenri|mamá,buscar,Argentina,mono,Amedio,viaje,Italia
Hamtaro=Tottoko Hamutarō|hámster,semillas,Laura,mascota,amigos,naranja,girasol
Shin-chan=Kureyon Shin-chan|niño,travieso,pantalones,Misae,Himawari,cejas,elefante
Beyblade=Beiburēdo|trompos,girar,lanzar,batalla,Dragoon,arena,Let it rip
Inazuma Eleven=Inazuma Irebun|fútbol,Mark,Raimon,técnicas,portero,equipo,colegio
Kimi ni Todoke=Llegando a ti|Sawako,tímida,Kazehaya,colegio,Sadako,amor,amigas
Toradora!|Taiga,Ryuji,tigre,dragón,pequeña,amor,colegio
Nanatsu no Taizai=Los Siete Pecados Capitales=The Seven Deadly Sins|Meliodas,Elizabeth,pecados,caballeros,Ban,King,Hawk
Tokyo Revengers=Tōkyō Ribenjāzu|Takemichi,pandillas,viajar en el tiempo,Mikey,Draken,salvar,Hinata
`},
  {
    id: 'series', nombre: 'Series', icono: '📺', cartas: `
Breaking Bad|Walter White,química,metanfetamina,Heisenberg,profesor
Los Simpson|Homero,amarillos,Springfield,Bart,dibujos
Friends|amigos,Rachel,Ross,cafetería,Nueva York
Game of Thrones|dragones,trono,Westeros,Jon Snow,invierno
Stranger Things|Once,Hawkins,ochentas,mundo del revés,Netflix
La Casa de Papel|robo,máscara,Dalí,Profesor,Bella Ciao
The Office|oficina,Michael Scott,Dunder Mifflin,papel,documental
El Chavo del 8|barril,vecindad,Quico,Don Ramón,Chespirito
Bob Esponja|Fondo de Bikini,cangrejo,Patricio,amarillo,mar
Dark|Alemania,viajes en el tiempo,cuevas,Winden,Netflix
El juego del calamar|Corea,muñeca,luz roja,dinero,Squid Game
The Walking Dead|zombies,Rick,apocalipsis,caminantes,sobrevivir
Merlina|Addams,colegio,Nevermore,baile,mano
The Last of Us|hongos,Joel,Ellie,infectados,videojuego
Dr. House|médico,cojera,diagnóstico,bastón,Vicodin
Grey's Anatomy|hospital,médicos,cirujanos,Meredith,Seattle
Peaky Blinders|Birmingham,gorras,Shelby,gánster,Thomas
Rick y Morty|abuelo,científico,portal,nieto,pepinillo
Los Venegas|teleserie,TVN,familia,chilena,larga
31 Minutos|títeres,Tulio,noticias,Bodoque,Calcetín con Rombos
Casado con hijos|Mega,Pepe,familia,chilena,Testi
Morandé con Compañía|Kike,humor,Mega,jaguares,sketch
The Mandalorian|Star Wars,Grogu,casco,cazarrecompensas,Baby Yoda
How I Met Your Mother|Ted,madre,Barney,bar,conocí
The Big Bang Theory|Sheldon,científicos,nerd,Penny,Bazinga
Chernobyl|nuclear,reactor,Ucrania,radiación,explosión
Black Mirror|tecnología,futuro,episodios,espejo,negro
Better Call Saul|abogado,Breaking Bad,Jimmy,Goodman,Albuquerque
The Boys|superhéroes,Homelander,Vought,Butcher,violencia
Bridgerton|duque,romance,Lady Whistledown,bailes,época
The Bear|cocina,chef,restaurante,Chicago,sándwich
Seinfeld|Jerry,nada,comedia,Kramer,Nueva York
Futurama|Fry,Bender,robot,futuro,Simpson
Avatar: La leyenda de Aang|elementos,aire,flecha,fuego,calvo
Los Picapiedra|Pedro,Pablo,prehistoria,Vilma,Piedradura
Dragon Ball Z|Goku,esferas,saiyajin,Vegeta,anime
Los Padrinos Mágicos|Timmy,hadas,Cosmo,Wanda,deseos
Pokémon|Ash,Pikachu,atrapar,entrenador,anime
El Chapulín Colorado|Chespirito,chipote,antenitas,héroe,no contaban con mi astucia
`},
  {
    id: 'peliculas', nombre: 'Películas', icono: '🎬', cartas: `
Titanic|barco,iceberg,Jack,Rose,hundir
Toy Story|juguetes,Woody,Buzz,Andy,Pixar
El Rey León|Simba,Mufasa,leones,Hakuna Matata,Disney
Harry Potter|mago,Hogwarts,varita,Voldemort,anteojos
Star Wars|Jedi,Darth Vader,espacio,sable,galaxia
Volver al futuro|DeLorean,Marty,Doc,tiempo,ochentas
Jurassic Park|dinosaurios,parque,ADN,isla,T-Rex
El Señor de los Anillos|anillo,Frodo,Gandalf,hobbit,Mordor
Shrek|ogro,verde,burro,Fiona,pantano
Matrix|Neo,píldora,realidad,Morpheus,simulación
Avengers|superhéroes,Marvel,Iron Man,Thanos,equipo
Coco|Día de Muertos,México,guitarra,Miguel,recuérdame
Buscando a Nemo|pez payaso,Dory,océano,padre,perdido
Intensamente|emociones,Alegría,Tristeza,Riley,cabeza
Frozen|Elsa,Anna,hielo,Olaf,Libre soy
El Padrino|mafia,Corleone,oferta,familia,Marlon Brando
Rápido y Furioso|autos,carreras,Toretto,familia,Vin Diesel
Barbie|muñeca,rosado,Ken,Margot Robbie,Mattel
Oppenheimer|bomba atómica,Nolan,científico,Barbenheimer,nuclear
Spider-Man|araña,Peter Parker,telaraña,Marvel,héroe
Batman|murciélago,Gotham,Joker,Bruce Wayne,Robin
Mi Pobre Angelito|navidad,niño,solo,casa,ladrones
E.T.|extraterrestre,bicicleta,luna,teléfono,casa
Tiburón|mar,ataque,playa,música,Spielberg
Up|globos,casa,abuelo,Carl,volar
Los Increíbles|superhéroes,familia,Pixar,Edna,elástica
Machuca|chilena,colegio,Andrés Wood,amistad,1973
Una mujer fantástica|Oscar,chilena,Daniela Vega,Lelio,trans
Historia de un oso|Oscar,cortometraje,chileno,animación,Punkrobot
Stefan v/s Kramer|imitador,chilena,humor,comedia,famosos
Avatar|azul,Pandora,Na'vi,Cameron,planeta
Piratas del Caribe|Jack Sparrow,barco,Johnny Depp,tesoro,perla negra
Gladiador|Roma,Coliseo,Máximo,emperador,arena
Forrest Gump|correr,chocolates,Tom Hanks,Jenny,banco
Ratatouille|rata,cocinero,París,Remy,chef
Mamma Mia|ABBA,boda,Grecia,musical,padre
Los Cazafantasmas|fantasmas,Ghostbusters,mochila,Slimer,llamar
Mi Villano Favorito|Minions,Gru,amarillos,malo,niñas
Kung Fu Panda|oso,Po,guerrero dragón,maestro,artes marciales
Jumanji|juego de mesa,selva,dados,tambores,Robin Williams
`},
  {
    id: 'conceptos', nombre: 'Conceptos', icono: '💭', cartas: `
Nostalgia|recuerdo,pasado,extrañar,tristeza,antes
Democracia|votar,pueblo,elecciones,gobierno,poder
Gravedad|caer,Newton,manzana,fuerza,Tierra
Karma|destino,acción,consecuencia,devolver,budismo
Libertad|libre,cadenas,derecho,elegir,esclavo
Inflación|precios,subir,economía,dinero,IPC
Procrastinar|postergar,flojera,mañana,dejar,tarea
Ironía|sarcasmo,contrario,decir,burla,broma
Déjà vu|ya visto,repetir,sensación,francés,antes
Paradoja|contradicción,lógica,imposible,absurdo,huevo y gallina
Infinito|fin,número,ocho,eterno,límite
Empatía|ponerse,zapatos,otro,sentir,comprender
Felicidad|feliz,alegría,sonrisa,contento,triste
Celos|pareja,envidia,posesivo,desconfianza,celoso
Meme|internet,imagen,chiste,viral,redes
Algoritmo|pasos,instrucciones,programa,computador,redes sociales
Calentamiento global|clima,temperatura,polos,CO2,planeta
Evolución|Darwin,especies,mono,cambio,selección natural
Sueño|dormir,soñar,cama,noche,pesadilla
Tiempo|reloj,hora,minuto,pasar,clima
Mentira|verdad,engañar,Pinocho,nariz,falso
Suerte|azar,trébol,fortuna,dados,lotería
Ansiedad|nervios,estrés,preocupación,miedo,angustia
Roche|vergüenza,pena,ridículo,rojo,quedar
Amistad|amigos,compañero,lealtad,confianza,compadre
Inteligencia artificial|robot,computador,ChatGPT,máquina,IA
Burocracia|trámites,papeles,oficina,lento,fila
Fama|famoso,conocido,celebridad,paparazzi,estrella
Silencio|ruido,callado,sonido,biblioteca,hablar
Destino|futuro,suerte,predestinado,llegar,viaje
Capitalismo|dinero,mercado,economía,empresa,comunismo
Energía|fuerza,luz,eléctrica,cansancio,poder
Hambre|comer,comida,estómago,guata,apetito
Aburrimiento|fome,lata,nada,bostezo,entretención
Cliché|típico,repetido,lugar común,predecible,frase
Spoiler|arruinar,final,serie,contar,adelantar
Envidia|celos,querer,otro,verde,tener
Venganza|desquite,ojo por ojo,devolver,rencor,vengarse
Belleza|bonito,lindo,feo,hermoso,ojos
Miedo|susto,terror,asustado,temblar,valiente
`},
  {
    id: 'dinosaurios', nombre: 'Dinosaurios y prehistoria', icono: '🦖', cartas: `
Tiranosaurio Rex|T-Rex,carnívoro,brazos cortos,rey,dientes|Tyrannosaurus
Triceratops|tres,cuernos,herbívoro,escudo,cara|Triceratops
Velociraptor|Jurassic Park,garra,rápido,inteligente,manada|Velociraptor
Estegosaurio|placas,espalda,cola,púas,cerebro pequeño|Stegosaurus
Braquiosaurio|cuello largo,alto,herbívoro,jirafa,grande|Brachiosaurus
Pterodáctilo|volar,alas,reptil volador,pico,cielo|Pterodactylus
Diplodocus|cuello largo,cola,herbívoro,grande,largo|Diplodocus
Anquilosaurio|armadura,coraza,cola,mazo,tanque|Ankylosaurus
Espinosaurio|vela,espalda,agua,peces,cocodrilo|Spinosaurus
Parasaurolophus|cresta,sonido,trompeta,cabeza,pico de pato|Parasaurolophus
Mosasaurio|mar,reptil marino,agua,Jurassic World,gigante|Mosasaurus
Meteorito|extinción,espacio,impacto,cayó,asteroide|Meteorite
Fósil|hueso,piedra,antiguo,excavar,museo|Fossil
Paleontólogo|científico,excavar,huesos,fósiles,dinosaurios|Paleontology
Jurásico|período,Jurassic Park,era,millones,Triásico|Jurassic
Mamut|elefante,peludo,colmillos,hielo,extinto|Woolly mammoth
Tigre dientes de sable|felino,colmillos,prehistórico,Diego,Era de Hielo|Smilodon
Ámbar|mosquito,resina,amarillo,piedra,ADN|Amber
Huevo de dinosaurio|nido,cáscara,eclosionar,cría,fósil|Dinosaur egg
Cavernícola|cueva,prehistoria,garrote,fuego,hombre|Caveman
Volcán|lava,erupción,montaña,magma,fuego|Volcano
Pangea|continente,unido,supercontinente,tierra,placas|Pangaea
Carnívoro|carne,comer,depredador,herbívoro,cazar|Carnivore
Herbívoro|plantas,hojas,comer,pasto,vegetariano|Herbivore
Extinción|desaparecer,meteorito,especies,morir,fin|Cretaceous–Paleogene extinction event
Dimetrodon|vela,espalda,reptil,pérmico,antes|Dimetrodon
Argentinosaurio|gigante,Argentina,grande,herbívoro,pesado|Argentinosaurus
Chilesaurus|Chile,Aysén,niño,descubrir,herbívoro|Chilesaurus
Paquicefalosaurio|cabeza dura,cabezazo,cráneo,golpe,domo|Pachycephalosaurus
Pintura rupestre|cueva,dibujo,prehistoria,pared,cazadores|Cave painting
Edad de Piedra|prehistoria,herramientas,cavernícola,época,hierro|Stone Age
Megalodón|tiburón,gigante,dientes,mar,extinto|Otodus megalodon
Iguanodonte|pulgar,herbívoro,púa,mano,iguana|Iguanodon
Museo de Historia Natural|exhibición,esqueletos,Quinta Normal,ballena,dinosaurios|National Museum of Natural History (Chile)
`},
  {
    id: 'videojuegos', nombre: 'Videojuegos', icono: '🎮', cartas: `
Mario Bros|fontanero,Nintendo,Luigi,hongo,princesa
Zelda|Link,Nintendo,Hyrule,trifuerza,espada
Minecraft|bloques,construir,cubos,Creeper,picar
Fortnite|battle royale,bailes,construir,tormenta,isla
Tetris|piezas,bloques,líneas,caer,ruso
Pac-Man|amarillo,fantasmas,comer,laberinto,puntos
Sonic|erizo,azul,rápido,anillos,Sega
Pokébola|Pokémon,atrapar,roja,blanca,lanzar
GTA|robar,autos,Grand Theft Auto,ciudad,crimen
Among Us|impostor,nave,tripulantes,sus,votar
Street Fighter|Ryu,Hadouken,pelea,Chun-Li,Ken
Mortal Kombat|fatality,pelea,Sub-Zero,Scorpion,sangre
Call of Duty|guerra,disparos,soldados,armas,Warzone
FIFA|fútbol,EA,Ultimate Team,partido,FC
League of Legends|LoL,MOBA,campeones,Riot,invocador
Counter-Strike|terroristas,bomba,CS,disparar,Valve
The Sims|simular,vida,casa,Simlish,familia
Candy Crush|dulces,celular,combinar,niveles,caramelos
Angry Birds|pájaros,cerdos,honda,lanzar,rojo
Donkey Kong|gorila,Nintendo,barriles,plátanos,mono
Kirby|rosado,bolita,tragar,Nintendo,volar
Crash Bandicoot|zorro,naranjo,PlayStation,cajas,Aku Aku
Resident Evil|zombies,Umbrella,virus,Raccoon City,survival
Halo|Master Chief,Xbox,espacio,casco,Covenant
Roblox|bloques,niños,juegos,Robux,plataforma
PlayStation|Sony,consola,control,PS5,juegos
Nintendo Switch|consola,portátil,Joy-Con,Mario,Zelda
Game Boy|portátil,Nintendo,Tetris,pantalla verde,pilas
Tamagotchi|mascota,virtual,huevo,llavero,alimentar
Free Fire|battle royale,celular,Garena,disparos,isla
Clash Royale|cartas,torres,Supercell,celular,rey
God of War|Kratos,dioses,Atreus,hacha,Esparta
Final Fantasy|Square Enix,Cloud,RPG,chocobo,fantasía
Pong|tenis,paletas,pelota,Atari,primero
Elden Ring|difícil,souls,Tierras Intermedias,morir,anillo
Mario Kart|carreras,caparazón,Nintendo,karts,plátano
Creeper|Minecraft,explotar,verde,ssss,monstruo
Joystick|control,palanca,botones,jugar,consola
Speedrun|rápido,terminar,récord,cronómetro,trucos
`},
  {
    id: 'animales', nombre: 'Animales', icono: '🐾', cartas: `
Jirafa|cuello largo,manchas,alta,África,hojas
Elefante|trompa,orejas,colmillos,grande,gris
Pingüino|frío,hielo,blanco y negro,ave,nadar
Canguro|Australia,saltar,bolsa,cría,marsupial
Pulpo|ocho,tentáculos,tinta,mar,brazos
Camaleón|color,cambiar,lengua,reptil,camuflaje
Perezoso|lento,flojo,árbol,dormir,colgado
Murciélago|noche,volar,cueva,Batman,vampiro
Llama|alpaca,escupir,altiplano,lana,fuego
Ornitorrinco|pato,pico,Australia,huevos,mamífero
Delfín|mar,inteligente,nadar,mamífero,saltar
Cocodrilo|reptil,dientes,río,lágrimas,caimán
Abeja|miel,picar,colmena,polen,reina
Hormiga|pequeña,colonia,reina,trabajadora,hormiguero
Búho|noche,ojos,sabio,ave,ulular
Loro|hablar,colores,pájaro,repetir,pirata
Caracol|lento,concha,baba,casa,babosa
Lobo marino|costa,foca,mar,pescado,Valparaíso
Zorro|astuto,cola,rojo,naranja,perro
Cebra|rayas,blanco y negro,caballo,África,sabana
Mono|banana,plátano,árbol,simio,colgar
Gato|miau,felino,bigotes,mascota,ronronear
Perro|ladrar,guau,mascota,hueso,mejor amigo
Tortuga|caparazón,lenta,reptil,ninja,mar
Medusa|transparente,picadura,mar,tentáculos,gelatina
Flamenco|rosado,una pata,ave,baile,lago
Koala|Australia,eucalipto,dormir,oso,árbol
Mosca|insecto,volar,basura,zumbido,matamoscas
Serpiente|culebra,veneno,reptil,arrastrarse,cobra
Gallina|huevo,pollo,cacarear,granja,gallo
Chinchilla|pelaje,roedor,suave,Andes,mascota
Hipopótamo|gordo,río,África,boca,pesado
Guanaco|llama,camélido,Patagonia,escupir,café
Ballena|mar,grande,mamífero,chorro,azul
Mapache|antifaz,basura,cola,rayas,lavar
`},
  {
    id: 'objetos', nombre: 'Objetos cotidianos', icono: '🧦', cartas: `
Paraguas|lluvia,mojar,abrir,agua,sombrilla
Cepillo de dientes|pasta,lavar,boca,baño,dentista
Control remoto|tele,canal,botones,cambiar,pilas
Refrigerador|frío,cocina,refri,comida,congelador
Tijeras|cortar,papel,dos hojas,filo,pelo
Calcetín|pie,par,zapato,lana,ropa
Espejo|reflejo,mirar,vidrio,cara,baño
Almohada|cama,dormir,cabeza,funda,blanda
Microondas|calentar,cocina,comida,minutos,plato
Audífonos|música,orejas,escuchar,bluetooth,cable
Cargador|celular,batería,enchufe,cable,cargar
Mochila|espalda,colegio,llevar,bolso,cosas
Llave|puerta,abrir,cerradura,candado,llavero
Reloj|hora,tiempo,muñeca,agujas,minutos
Escoba|barrer,bruja,piso,limpiar,polvo
Vela|fuego,cera,luz,cumpleaños,mecha
Termo|agua caliente,té,mate,café,mantener
Hervidor|agua,calentar,té,tetera,eléctrico
Tenedor|cuchara,cuchillo,comer,puntas,mesa
Guitarra|cuerdas,instrumento,tocar,música,acordes
Bicicleta|pedalear,ruedas,cadena,andar,manubrio
Lápiz|escribir,papel,grafito,goma,mina
Sartén|cocinar,freír,huevo,mango,aceite
Plancha|ropa,arrugas,calor,planchar,vapor
Cuaderno|hojas,escribir,colegio,lápiz,apuntes
Silla|sentarse,patas,mesa,respaldo,mueble
Anteojos|ver,lentes,ojos,vidrio,miope
Celular|teléfono,llamar,pantalla,apps,WhatsApp
Bombilla|mate,tomar,metal,yerba,pajita
Ampolleta|luz,lámpara,encender,idea,foco
Chalas|sandalias,pies,verano,zapatos,ojotas
Confort|papel higiénico,baño,rollo,limpiar,toilet
Scotch|cinta adhesiva,pegar,transparente,rollo,cinta
Alusa|plástico,envolver,comida,transparente,film
Lavalozas|platos,lavar,cocina,detergente,esponja
Tapete|alfombra,piso,entrada,pies,tejido
`},
  {
    id: 'deportes', nombre: 'Deportes y juegos', icono: '⚽', cartas: `
Fútbol|pelota,gol,arco,cancha,once,patear,Colo-Colo
Tenis|raqueta,red,pelota,Nadal,saque,Wimbledon,set
Básquetbol|canasta,NBA,aro,pelota,encestar,triple,Jordan
Natación|piscina,nadar,agua,estilo,brazada,crol,gorro
Boxeo|guantes,golpe,ring,pelea,knockout,round,cuerdas
Ajedrez|tablero,rey,reina,jaque,piezas,peón,caballo
Surf|tabla,ola,mar,playa,surfear,Pichilemu,traje
Esquí|nieve,montaña,bastones,tabla,pista,Farellones,invierno
Skate|patineta,tabla,ruedas,trucos,rampa,skatepark,ollie
Maratón|correr,42 kilómetros,carrera,distancia,atleta,meta,kilómetros
Ciclismo|bicicleta,pedalear,Tour de Francia,ruta,casco,pedales,ciclista
Golf|hoyo,palo,pelota,green,caddie,Tiger Woods,carrito
Rugby|ovalada,try,scrum,pelota,Nueva Zelanda,Cóndores,tackle
Vóleibol|red,pelota,mallas,saque,playa,remate,bloqueo
Penal|fútbol,arquero,once metros,tiro,gol,falta,punto
Chilena|chalaca,patada,acrobacia,fútbol,Unzaga,espalda,aire
Olimpiadas|anillos,medallas,cuatro años,juegos,antorcha,oro,atletas
Mundial|fútbol,copa,cuatro años,selecciones,FIFA,campeón,álbum
Yoga|posturas,estirar,meditación,colchoneta,respirar,flexible,namasté
Karate|artes marciales,cinturón,patada,Japón,dojo,kimono,karateca
Arquero|portero,arco,guantes,atajar,fútbol,Bravo,penal
Ping-pong|tenis de mesa,paleta,pelotita,mesa,red,raqueta,China
Gimnasio|pesas,ejercicio,máquinas,músculos,entrenar,gym,mensualidad
Pádel|raqueta,paleta,paredes,tenis,cancha,vidrio,dobles
Escondida|esconderse,contar,buscar,niños,encontrar,pillar,lugar
Pinta|pillar,correr,tocar,niños,juego,arrancar,recreo
Cachipún|piedra,papel,tijera,manos,jugar,uno dos tres,ganar
Luche|tiza,saltar,cuadros,piedra,pie,rayuela,un pie
Bolitas|canicas,vidrio,tirar,hoyo,niños,tiro,ojitos
UNO|cartas,colores,mesa,+4,gritar,reversa,comodín
Dominó|fichas,puntos,mesa,juntar,cerdo,chancho,blancas
Monopoly|dinero,propiedades,banco,cárcel,dados,hoteles,tablero
Jenga|torre,bloques,madera,sacar,caer,equilibrio,piezas
Ludo|dados,fichas,colores,casa,tablero,comer,cuatro
Damas|tablero,fichas,comer,coronar,blancas,negras,saltar
Bingo|cartón,números,bolitas,gritar,premio,línea,sorteo
Lotería|cartones,números,premio,sorteo,suerte,cantar,azar
Truco|cartas,naipe español,envido,Argentina,mentir,flor,quiero
Brisca|naipe español,cartas,triunfo,puntos,as,baraja,mesa
Carioca|cartas,tríos,escalas,naipe,bajarse,ronda,comodín
Póker|cartas,apuestas,fichas,escalera,color,farol,casino
Blackjack|21,cartas,casino,crupier,pedir,plantarse,veintiuno
Solitario|cartas,uno solo,computador,Windows,ordenar,naipe,paciencia
Naipe|cartas,baraja,mazo,barajar,repartir,palos,juego
Rompecabezas|puzzle,piezas,armar,encajar,imagen,mil,bordes
Sudoku|números,cuadrícula,nueve,lógica,diario,filas,columnas
Crucigrama|palabras,cuadros,diario,horizontal,vertical,definiciones,letras
Sopa de letras|buscar,palabras,letras,diario,encerrar,cuadrícula,ocultas
Scrabble|letras,palabras,fichas,puntos,tablero,formar,diccionario
Pictionary|dibujar,adivinar,lápiz,papel,equipos,tiempo,tarjetas
Twister|colores,círculos,manos,pies,ruleta,enredarse,alfombra
Batalla naval|barcos,hundir,coordenadas,agua,tocado,cuadrícula,flota
Clue|asesino,detective,sospechoso,arma,habitación,misterio,tablero
Risk|mapa,ejércitos,conquistar,mundo,dados,territorios,estrategia
Catan|ovejas,trigo,madera,ladrillos,colonos,isla,hexágonos
Dado|cubo,seis,caras,tirar,números,azar,puntos
Ruleta|casino,girar,números,rojo,negro,apostar,bolita
Tragamonedas|casino,máquina,monedas,palanca,premio,suerte,jackpot
Memorice|cartas,parejas,dar vuelta,recordar,memoria,iguales,pares
Ahorcado|letras,palabra,adivinar,dibujar,horca,muñeco,papel
Gato (el juego)|tres en raya,equis,círculo,cuadrícula,línea,papel,empate
Stop|letra,categorías,nombre,cosa,animal,país,basta
Palo encebado|grasa,trepar,premio,dieciocho,resbalar,poste,fonda
Carrera de sacos|saltar,saco,meta,dieciocho,correr,niños,caer
Tirar la cuerda|soga,equipos,fuerza,lado,línea,jalar,tirar
Quemadas|pelota,tirar,esquivar,equipos,colegio,eliminar,balón
Paco ladrón|policías,ladrones,pillar,cárcel,equipos,correr,niños
Sillas musicales|música,sillas,sentarse,parar,eliminar,ronda,fiesta
Gallinita ciega|ojos vendados,venda,pillar,buscar,niños,tocar,adivinar
Simón dice|ordenar,obedecer,instrucciones,niños,líder,hacer,decir
Elástico|saltar,piernas,niñas,recreo,altura,patio,elasticado
Saltar la cuerda|cuerda,saltar,girar,recreo,niños,soga,brincar
Ula ula|aro,cintura,girar,cadera,plástico,mover,hula hoop
Yo-yo|cuerda,subir,bajar,trucos,juguete,girar,dedo
Cubo Rubik|colores,girar,armar,caras,cubo,rompecabezas,seis
Lego|bloques,piezas,construir,plástico,pisar,armar,Dinamarca
Taca-taca|futbolito,palancas,mesa,girar,muñecos,gol,manillas
Pool|tacos,bolas,mesa,billar,tronera,blanca,ocho
Bolos|pinos,chuza,bola,pista,lanzar,strike,derribar
Dardos|diana,tirar,flechas,puntos,centro,pared,blanco
Yo nunca|beber,carrete,confesar,dedos,nunca nunca,trago,decir
Verdad o reto|verdad,reto,desafío,preguntas,fiesta,botella,mentir
La botella|girar,besos,ronda,fiesta,apuntar,adolescentes,círculo
Mímica|gestos,actuar,sin hablar,adivinar,películas,señas,manos
Kino|lotería,números,sorteo,millones,domingo,cartón,premio
Raspe|raspar,lotería,premio,moneda,tarjeta,suerte,Polla
Trivia|preguntas,respuestas,saber,conocimiento,puntos,quiz,cultura
`},
  {
    id: 'memes', nombre: 'Memes famosos', icono: '😂', cartas: `
Rickroll|Rick Astley,Never Gonna Give You Up,canción,engañar,link,ochentero
Doge|perro,Shiba,Inu,moneda,wow,amarillo
Cheems|perro,Shiba,hamburguesa,Doge,letra m,débil
This is fine|incendio,fuego,café,tranquilo,perro,todo bien
Novio distraído|mirar,otra,novia,celos,pareja,calle
Pepe the Frog=Pepe|rana,verde,triste,feels,sapo
Trollface|troll,cara,sonrisa,problem,dibujo,blanca
Forever Alone|solo,cara,llorar,soltero,dibujo,siempre
Nyan Cat|gato,arcoíris,pop tart,volar,espacio,canción
Grumpy Cat|gato,enojado,cara,gruñón,amargado,no
Gato gritándole a la mujer|mujer,gato,mesa,ensalada,gritar,enojada
Stonks|bolsa,acciones,hombre,flecha,dinero,inversión
Chad|hombre,mandíbula,alfa,virgen,rubio,perfecto
Ola k ase|caracol,preguntar,qué haces,ortografía,saludo,ola
Bad Luck Brian|mala suerte,colegio,foto,chaleco,frenillos,niño
Success Kid|bebé,puño,playa,éxito,arena,victoria
Coffin Dance|ataúd,bailar,Ghana,funeral,música,cargar
Homero en el arbusto|Simpson,arbusto,esconderse,retroceder,desaparecer,amarillo
Shrek "¿Qué haces en mi pantano?"|ogro,verde,pantano,Burro,gritar,película
Bob Esponja burlón|mayúsculas,minúsculas,gallina,burlarse,repetir,amarillo
Leonardo DiCaprio brindando|copa,brindis,Gatsby,actor,champaña,saludo
John Travolta confundido|Pulp Fiction,perdido,mirar,buscar,confundido,actor
Drake aprobando|rapero,no,sí,rechazar,naranja,canción
Spider-Man apuntándose|araña,señalar,iguales,tres,copia,Marvel
Mujer matemática|ecuaciones,confundida,pensar,números,cálculo,telenovela
Gigachad|hombre,mandíbula,blanco y negro,fuerte,Chad,musculoso
Sad Pablo Escobar|narco,triste,esperar,solo,Narcos,columpio
Disaster Girl|niña,incendio,casa,sonrisa,fuego,mirar
¿Qué dice el zorro?=What does the fox say|zorro,canción,sonido,noruego,ring ding,disfraz
Gangnam Style|PSY,caballo,bailar,coreano,K-pop,Oppa
Harlem Shake|bailar,casco,cambio,caos,video,beat
Ice Bucket Challenge|hielo,balde,agua,desafío,ELA,mojarse
Chocolate Rain|canción,lluvia,alejarse micrófono,YouTube,voz,Tay Zonday
"¡Esto es Esparta!"|300,patada,pozo,rey,griego,Leónidas
Ah shit, here we go again|GTA,CJ,San Andreas,otra vez,de nuevo,videojuego
Fue sin querer queriendo|Chavo,barril,Chespirito,llorar,querer,vecindad
Big Floppa|gato,orejas,caracal,grande,ruso,mirar
Skibidi Toilet|inodoro,cabeza,baño,canción,niños,cámara
Sigma|lobo,solitario,alfa,hombre,serio,mentalidad
Rizz|coquetear,carisma,ligar,conquistar,labia,gen Z
Ohio|estado,raro,extraño,solo en,Estados Unidos,lugar
Pikachu sorprendido|boca abierta,Pokémon,sorpresa,amarillo,cara,shock
No, este es Patricio|teléfono,Bob Esponja,estrella,Crustáceo,rosado,llamar
It's Morbin' Time|Morbius,vampiro,Marvel,Jared Leto,frase,película
Hide the Pain Harold=Harold|abuelo,sonrisa,dolor,fingir,canoso,foto
Change my mind|mesa,cartel,convénceme,taza,campus,discutir
Kermit tomando té|rana,té,Muppets,not my business,verde,taza
Megamente "¿Sin...?"|azul,cabeza,villano,preguntar,DreamWorks,sin
El Risitas|reír,español,cuñao,paella,carcajada,entrevista
Chill guy|perro,relajado,suéter,manos en los bolsillos,tranquilo,dibujo
Moai|cabeza,piedra,Isla de Pascua,emoji,serio,estatua
Tralalero Tralala|tiburón,zapatillas,italiano,brainrot,TikTok,inteligencia artificial
Bombardiro Crocodilo|cocodrilo,avión,italiano,brainrot,bombardero,TikTok
Capybara=Capibara|roedor,tranquilo,canción,ok I pull up,agua,naranja
`}
];
