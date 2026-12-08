/*
 * Banco de cartas de "Echa la Talla".
 *
 * Cada categoría tiene:
 *   preguntas:  una por línea. "____" (4 guiones bajos) marca cada espacio a rellenar.
 *               Puede tener 1 o 2 espacios. Si no tiene ninguno, la respuesta va después.
 *   respuestas: una por línea, en minúscula y sin punto final (se insertan en la frase).
 *   adulto: true → la categoría viene apagada por defecto y se marca como +18.
 *
 * El id de cada categoría debe ser único y no cambiar (se usa para no repetir preguntas).
 */
window.TALLA_CATEGORIAS = [
  {
    id: 'chilensis', nombre: 'Chilensis', icono: '🇨🇱',
    preguntas: `
Para el próximo 18, el Gobierno va a regalar ____ en cada fonda.
Lo que de verdad causó el último temblor fue ____.
¿Qué encontraron los arqueólogos debajo de la Plaza de Armas?
La nueva línea del Metro va a unir Puente Alto con ____.
Mi abuela dice que el secreto de su cazuela es ____.
____: lo único que funciona bien en Chile.
En la micro se subió un vendedor ofreciendo ____ a tres por mil.
Lo que más extraño de Chile cuando estoy en el extranjero es ____.
El nuevo completo de la Fuente: pan, vienesa y ____.
Este año la meta de la Teletón se cumplió gracias a ____.
La Roja no clasificó al Mundial por culpa de ____.
El Festival de Viña de este año lo cierra ____.
El Monstruo de la Quinta Vergara se comió a ____.
En el próximo plebiscito vamos a votar Apruebo o Rechazo a ____.
Lo que nadie te cuenta de vivir en Santiago: ____.
En el sur llueve tanto que la gente se consuela con ____.
Los moáis en realidad los pusieron para esconder ____.
Ese olor raro en el Metro a las 8 de la mañana es ____.
El nuevo emprendimiento de mi tío: vender ____ por Marketplace.
Lo que encontré en la feria por una luca: ____.
La pichanga del domingo terminó a combos por ____.
En Chile no hay terremoto que pueda con ____.
En la once de la familia nunca falta ____.
La nueva atracción de Fantasilandia: la montaña rusa de ____.
Los pacos me pararon en la carretera y me encontraron ____.
____ es más chileno que el mote con huesillo.
Mi nueva marca de pisco se llama "Pisco ____".
Un huaso, un cuico y ____ entran a un bar.
La nueva cueca urbana se baila con ____ en vez de pañuelo.
Para pasar agosto, mi abuela recomienda ____.
¿Qué hay en la bolsa misteriosa que dejó el vecino en la puerta?
En la Vega venden ____ y nadie pregunta de dónde salió.
El auto de mi viejo funciona a base de ____.
La gran diferencia entre Viña y Valparaíso: ____.
En el Cyber Day compré ____ y me arrepiento.
Chile ganó la Copa América gracias a ____ y ____.
____ con ____: la combinación más chilena que existe.
El menú de hoy en el casino: ____ con puré.
El edificio más alto de Chile ahora se llama "Torre ____".
¿Qué tiene escondido La Moneda en el sótano?
Fui a la playa en enero y lo único que encontré fue ____.
Lo que de verdad hay en el fondo del Mapocho: ____.
En el Persa compré ____ a lucas.
El nuevo feriado nacional celebra ____.
En el bus a Valpo me tocó sentarme al lado de ____.
Hoy en el matinal: "Cómo sobrevivir a ____".
El remedio chileno infalible para la caña: ____.
La micro de las 7 de la mañana huele a ____.
La empanada de pino de mi tía trae ____ en vez de aceituna.
Nuevo eslogan turístico de Chile: "Ven a conocer ____".
El chileno promedio, cuando tiembla, primero salva ____.
Lo que se vende más que el pan en el kiosko de la esquina: ____.
El nuevo parque nacional protege a ____ en peligro de extinción.
El huaso de la medialuna se cayó del caballo por mirar ____.
Mi abuelo dice que en su tiempo todo se arreglaba con ____.
Las noticias de las 9: "Encuentran ____ en la Costanera".
La nueva cadena de comida rápida chilena solo vende ____.
En el terremoto del 2010, mi tío rescató primero ____.
Mi sueldo alcanza para el arriendo, la Bip y ____.
En el sur de Chile, en vez de Viejito Pascuero, llega ____.
"Estamos bien en el refugio los 33"... y también ____.
La nueva colusión: los supermercados se pusieron de acuerdo para subirle el precio a ____.
En el apagón nacional, mi familia sobrevivió gracias a ____.
Con el retiro del 10% me compré ____.
El palo de Pinilla en el Mundial en realidad fue culpa de ____.
El nuevo personaje de 31 Minutos es ____.
El chupacabras de Calama en realidad era ____.
En la franja del No, entre el arcoíris y los bailes, salía ____.
El Chino Ríos llegó a ser número 1 del mundo gracias a ____.
Este año la Teletón cierra con Don Francisco cantando junto a ____.
Lo que de verdad encontraron los mineros en la mina San José: ____.
En la nevazón de Santiago, los santiaguinos hicieron un mono de nieve con forma de ____.
Sábados Gigantes vuelve con un nuevo segmento: "El Chacal de ____".
En el cacerolazo, mi vecina en vez de una olla golpeaba ____.
El 27F lo único que se salvó en mi casa fue ____.
La Copa América del 2015 la celebré con ____ y ____.
`,
    respuestas: `
un completo italiano con harta palta
la tía del furgón escolar
un quiltro con chaleco
un terremoto grado 8,8
una piscola tibia
el olor a sopaipilla en invierno
una cazuela recalentada
la abuela con la chala en la mano
el viejo del saco
el tío que se cura en todos los asados
un huaso con terno
los cabros chicos del pasaje
el Metro en hora punta
un carabinero en moto
la cola del banco
el señor de los helados en la playa
un mote con huesillo sin huesillo
un choripán dudoso de la fonda
la cueca brava
el vendedor de chocolates de la micro
una luca arrugada
un pan amasado con mantequilla
el pebre de la abuela
la marraqueta del día anterior
las sopaipillas pasadas
el Monstruo de la Quinta Vergara
un temblor a las 4 de la mañana
la tía que pregunta "¿y la pareja pa' cuándo?"
la Teletón
la Roja perdiendo por penales
otro plebiscito más
un flaite con mochila y jockey
un cuico de Chicureo
un ciclista enojado en la ciclovía
el olor a pescado de la caleta
la micro que no para
el pase escolar vencido
un jugo en sobre de piña
un Super 8 derretido
el Kino acumulado
la fila del Registro Civil
el Persa Bío Bío
la Vega Central
el caserito que grita "¡a luca, a luca!"
un caballo de fonda
un trompo de madera
el tío del Uber que habla de política
el gásfiter que nunca llegó
un maestro chasquilla
la guerra del pisco con Perú
los pingüinos de Humboldt
el smog de Santiago en invierno
la estufa a leña del vecino
la lluvia en Valdivia
un huevo frito arriba de todo
un lomo a lo pobre
una paila marina para la caña
un pastel de choclo con azúcar
los porotos con riendas
una humita con tomate
un terremoto de la Piojera
el borgoña de la abuela
la cola de mono de Navidad
el pan de pascua seco
el Viejito Pascuero transpirando a 35 grados
la previa en la plaza
un cabro con la camiseta de la U
un colocolino llorando
el clásico universitario
la Yayita
un chalet en Algarrobo
un depto en Viña con vista a otro edificio
el arriendo en Santiago
el sueldo mínimo
las AFP
la Isapre
el CAE
la cuenta RUT
la Bip sin saldo
un viaje a Mendoza a comprar ropa
los argentinos en Reñaca
un bus a Puerto Montt de 14 horas
una micro amarilla de los noventa
un Fiat 147 del abuelo
el Estadio Nacional lleno
el desierto florido
una llama que escupe
un moái mirando feo
los ovnis de San Clemente
la Ruta 5 con taco
un peaje de tres lucas
un bono que nunca llegó
el 18 chico
una ramada en Parque O'Higgins
un volantín cortado
el hilo curado
las guatitas a la jardinera
el ulpo
la leche con plátano
el té con marraqueta
una agüita de hierba
la palta a 6 lucas el kilo
un perro callejero que te sigue a la casa
el Dr. Simi bailando
un descuento en la farmacia
el matinal
la cuñada que copuchea todo
un paco de civil
la PDI
el Transantiago del 2007
un alfajor de Chiloé
los curantos de Chiloé
un carabinero con caña
la Pincoya
el Trauco
la Calchona
un chancho en piedra
una cuchara de palo
el puente Cau Cau
la cordillera en un día sin smog
un tsunami en la Laguna de Curauma
las Torres del Paine
un turista gringo en chalas
una chupalla
las espuelas del huaso
el rodeo
un brindis con chicha
un cabro con ojotas en julio
un "cachai" cada dos palabras
el Negro Matapacos
un ascensor de Valparaíso que da miedo
el último completo del Dominó
la mamá que guarda bolsas dentro de otras bolsas
la tía del almacén que fía
la libreta del fiado
la cuenta de la luz de agosto
el pasaje La Florida–Maipú en hora punta
un temporal de viento norte
el olor a cloro de la piscina municipal
la playa de Cartagena en febrero
un pescado frito en Quintay
una empanada de mariscos
la piscola en vaso plástico
un charquicán con huevo
un mote con huesillo en Navidad
el queso de cabeza
la prieta de la abuela
la empanada frita con queso
el rescate de los 33
la cápsula Fénix 2
un papelito que dice "estamos bien en el refugio los 33"
el 27F
la colusión del papel confort
la colusión de los pollos
el apagón nacional
el retiro del 10%
el palo de Pinilla
la Copa América del 2015
el penal de Alexis en la final
el Chino Ríos número 1 del mundo
el chupacabras de Calama
la franja del No
el arcoíris de "Chile, la alegría ya viene"
Tulio Triviño
Calcetín con Rombos Man
Don Francisco cantando en la Teletón
el Chacal de la Trompeta
un cacerolazo a las 10 de la noche
la nevazón en Santiago
el Ferrari de Vidal chocado
la visita del Papa en el 87
Yingo
Rojo, el programa de talentos
el Mundial del 62
los bonos de la pandemia
la cuarentena con permiso en Comisaría Virtual
el Transantiago el primer día
la pifia de la Quinta Vergara
`
  },
  {
    id: 'carrete', nombre: 'Carrete y Pololeo', icono: '🍻',
    preguntas: `
Mi primera cita terminó en la urgencia por culpa de ____.
El secreto para conquistar a mi polola: ____.
Lo que nunca hay que llevar a una previa: ____.
Mi ex me dejó por ____.
El nuevo trago de moda: piscola con ____.
¿Qué tenía el ponche de la fiesta?
Me desperté al otro día del carrete al lado de ____.
Lo último que me acuerdo del carrete es ____.
Tinder ahora te deja filtrar por ____.
Mi bio de Tinder: "Me gusta viajar, el sushi y ____".
La canción que suena a las 5 de la mañana en todos los carretes es sobre ____.
El regalo perfecto para el 14 de febrero: ____.
Le pedí matrimonio con ____ en vez de un anillo.
En el matrimonio de mi prima, el baile del billete terminó con ____.
La mejor excusa para irse temprano del carrete: ____.
Lo que encontraron en el baño de la disco: ____.
Mi suegra me odia porque llegué al almuerzo con ____.
El guardia no me dejó entrar a la disco por ____.
"Hola, tanto tiempo, ¿cómo estai? Te escribía por ____".
Mi pololo se cree "hombre de alto valor" porque tiene ____.
La previa estaba buena hasta que llegó ____.
¿Qué vendía el tío afuera de la disco a las 6 de la mañana?
Para la caña, nada mejor que ____.
La despedida de soltera empezó con ____ y terminó con ____.
Le di like por error a una foto de hace 5 años de ____.
Mi crush me dejó en visto por mandarle ____.
En el karaoke me atreví a cantar una canción sobre ____.
En el Año Nuevo en Valpo, entre los fuegos artificiales, vi ____.
Mi carta de amor empezaba con "Mi amor, eres como ____".
"No eres tú, soy yo... y también ____".
El amigo que siempre lleva ____ al asado.
El asado se arruinó por ____.
La pareja del año: ____ y ____.
Le conté a mi polola sobre ____ y me dejó de hablar.
En el speed dating, mi único tema de conversación fue ____.
Lo que me tocó en el amigo secreto: ____.
Mi primer beso sabía a ____.
¿Por qué llegaron los pacos a la fiesta?
Mi plan perfecto para el sábado: ____, una serie y dormir.
La mejor frase para pinchar en el carrete: "¿Te gusta ____?"
Código de vestimenta del matrimonio: ____.
Lo que tomaba mi papá cuando era joven: ____.
"Weón, no te creo que te agarraste a ____".
____: la razón número uno de los divorcios en Chile.
La mejor forma de ganarse a la familia de la polola es ____.
En mi cumpleaños número 30, mis amigos me regalaron ____.
El que se cura primero en el carrete siempre termina abrazando ____.
Mi pololo me dijo "tenemos que hablar" y me mostró ____.
En la primera cita pedí ____ y no hubo segunda cita.
El carrete en la casa de mi amigo terminó con ____ en la piscina.
Mi celular a las 4 AM: 17 llamadas perdidas de ____.
Lo que mi grupo de amigos llama "una previa tranquila": ____.
Mi ex ahora está pololeando con ____.
Lo que hay que tener para ser el alma de la fiesta: ____.
Mi primo trajo a su nueva polola al cumpleaños de la abuela: ____.
`,
    respuestas: `
una piscola con Coca Zero "para cuidarse"
un bidón de cerveza tibia
el amigo que se cura con dos cervezas
la ex que aparece en todos los carretes
un mensaje a las 3 AM que dice "¿despierta?"
un pololo tóxico que pide la ubicación en tiempo real
una polola celosa
la suegra metiche
un anillo del Persa
un ramo de rosas de la bencinera
un hot dog de la bencinera a las 5 AM
la caña del domingo
un shot de tequila de dudosa procedencia
el reggaetón del 2008
un karaoke con el micrófono roto
la fila del baño de la disco
el primo que baila cumbia como poseído
el tío que arma el trencito en el matrimonio
la tía que llora en todos los matrimonios
una torta de mil hojas
el vestido de novia arrendado
una despedida de soltero en Mendoza
un match de Tinder que resultó ser tu primo
un ghosting de 6 meses
un audio de WhatsApp de 7 minutos
un "jajaja" sin ganas
el visto azul
el amor de mi vida, que conocí en la micro
un pololeo a distancia con alguien de Arica
la crisis de los 30
un ex que ahora vende criptomonedas
un ramo de completos
una serenata con mariachis desafinados
un tatuaje con el nombre de la ex
el vino en caja
el ponche misterioso de la fiesta
el amigo que siempre llega tarde
el que se adueña de la música en el carrete
un beso con sabor a choripán
el maquillaje corrido a las 6 AM
los tacos en la mano a la salida de la disco
el Uber dinámico a 30 lucas
la previa en el auto
el guardia de la disco
un pisco de 40 grados
una caña de tres días
un anillo de compromiso escondido en el pan
una pedida de mano en el estadio
el amigo que se pone a llorar curado
el amigo que se pone a pelear curado
el que dice "una y nos vamos"
un "te amo" demasiado pronto
el amante de la vecina
una relación abierta
la invitación "a ver una película"
un abrazo de 40 minutos
un poema de Neruda copiado
mi pololo celoso de un gato
la foto de perfil con filtro de perrito
el pololo nuevo de la mamá
una cita doble con los papás
el anillo de compromiso de la abuela
la playlist de cortavenas
el que pone salsa en el peor momento
un vaso con colilla de cigarro
el hielo que se acabó a las 11
la botella de pisco que nadie trajo
una piscola de 70/30
un "volvamos" a las 4 AM
la polola de mi mejor amigo
un sahumerio para atraer el amor
la vecina que llama a los pacos por la música
la música a todo chancho
una pelea de pareja en pleno cumpleaños
una propuesta indecente en el ascensor
un pololeo de 9 años sin casarse
la luna de miel en Pichidangui
el matrimonio por el civil en chalas
el baile del billete
el asado que nunca prendió
el carbón mojado
el tío que se adueña de la parrilla
las longanizas quemadas
la ensalada a la chilena con mucha cebolla
una conversación profunda en el baño de la fiesta
el amigo que se queda dormido en la tina
la mamá que te espera despierta
un "mamá, me quedo donde un amigo"
una canción de los noventa a todo volumen
un perreo intenso
un lento a la salida
un trío con dos personas que no se conocían
el pinche del verano
el pinche del Año Nuevo
la cuenta dividida exactamente al peso
el que no pone ni una luca para el copete
un cocktail con sombrillita
un shot de Araucano
un vaso de agua entre trago y trago
la tía que pregunta "¿y tú cuándo?"
un mensaje borracho al ex
el arrepentimiento del día siguiente
el "solo amigos"
la friendzone
un colado en el matrimonio
la piscina inflable en la previa
`
  },
  {
    id: 'casa', nombre: 'Familia, Pega y Colegio', icono: '🏠',
    preguntas: `
El jefe nos citó a una reunión urgente para hablar de ____.
Mi mamá encontró ____ en mi pieza.
La nueva política de la empresa prohíbe ____.
En la reunión de apoderados la profesora se quejó de ____.
Mi currículum dice que soy experto en ____.
Lo que aprendí en 5 años de universidad: ____.
El grupo de WhatsApp de la familia hoy compartió una cadena sobre ____.
Mi papá dice que en su época no existía ____.
La tarea de mi hijo para mañana: una maqueta de ____.
El almuerzo del domingo donde la abuela terminó en pelea por ____.
Me pillaron en la pega viendo ____.
Mi jefe me pidió quedarme hasta tarde para ____.
El bono de fin de año fue ____.
La razón por la que me echaron de la pega: ____.
En la PAES salió una pregunta sobre ____.
Mi suegro tiene un negocio de ____.
Navidad en mi familia: ____, pelea y pan de pascua.
El tío de la familia que siempre habla de ____.
La mejor excusa para no ir a trabajar: ____.
El profe de educación física nos hizo dar 10 vueltas por culpa de ____.
En la entrevista de trabajo me preguntaron por mi experiencia en ____.
Mi abuela cree que el wifi trae ____.
Mi hermano chico le contó a la profesora que en la casa tenemos ____.
La herencia del abuelo: ____.
Mi trabajo soñado: probador profesional de ____.
"Mamá, ¿qué hay de comer?" "____".
El conserje del edificio lo sabe todo sobre ____.
La junta de vecinos se reunió de urgencia para discutir ____.
Mi mamá me amenaza con ____ si no ordeno la pieza.
Esta reunión pudo haber sido un correo sobre ____.
En la fiesta de fin de año de la empresa, el gerente bailó con ____.
Lo que mi papá esconde en el garaje: ____.
El nuevo ramo obligatorio del colegio: Introducción a ____.
Lo que me dejó mi ex compañero de depto: ____.
Mi mamá les cuenta a todas sus amigas sobre ____.
En la gira de estudios, el profe jefe terminó con ____.
El primer día en la pega nueva llevé ____ para hacer amigos.
Mi psicóloga dice que todos mis problemas vienen de ____.
¿Qué hay en el táper misterioso del refri de la oficina?
Mi LinkedIn: "Apasionado por ____ y ____".
El acto del Día de la Madre fue un baile con ____.
Lo que jamás se dice en la mesa: ____.
La Navidad se arruinó cuando la abuela abrió ____.
Mi papá arregla todo con ____.
Mi trabajo de medio tiempo: vender ____ en el Metro.
El vecino de arriba hace ruido toda la noche con ____.
Mi mamá me llamó por mi nombre completo porque encontró ____.
La profesora me anotó en la libreta por ____.
En el paseo de curso, la mamá del Benja trajo ____.
El nuevo beneficio de la empresa: ____ los viernes.
Mi tía me regaló para mi cumpleaños ____, como todos los años.
Así me imagino la jubilación: yo, una AFP y ____.
Mi hermana mayor me chantajea con ____.
Lo que nunca aprendí en el colegio pero me hubiera servido: ____.
En la oficina, alguien se robó ____ del refri y hay una investigación.
`,
    respuestas: `
un Excel con macros
la reunión de las 8:30
el jefe que responde correos a las 11 de la noche
"cámara apagada" en el Zoom
el cumpleaños de la oficina con queque seco
la tía del aseo que sabe todos los cahuines
el grupo de WhatsApp de apoderados
la profesora jefe
un 1,0 en matemáticas
la cimarra
la maqueta del sistema solar con plumavit
la libreta de comunicaciones
el inspector del colegio
el tío del kiosko del colegio
el buzo del colegio
la abuela que reparte plata en sobres
el tío que discute de política en el almuerzo
la prima perfecta que estudió medicina
el hermano que todavía vive con los papás a los 40
el perro de la familia que come en la mesa
la chancla voladora de la mamá
el cinturón del papá
el "porque yo lo digo"
el control remoto envuelto en plástico
los muebles forrados en plástico
la estufa a parafina
el calefont que no prende
la cuenta de la luz
el wifi del vecino
la contraseña "123456"
el papá roncando en el sillón
el táper de la mamá que nunca volvió
la bolsa con bolsas
la herencia en disputa
un pituto en el Estado
el sueldo que llega el 30 y se va el 1
una boleta de honorarios
el SII
el finiquito
una licencia médica sospechosa
el home office en pijama
el gerente que dice "somos una familia"
el pendrive con la tesis
una tesis de 300 páginas
el profe de filosofía que fuma en el patio
el amigo secreto de la oficina
el teletrabajo con guagua llorando
la colación con huevo duro
un Milo con grumos
el Excel que se cerró sin guardar
la impresora que nunca funciona
el jefe que te dice "campeón"
un correo que empieza con "según lo conversado"
el "saludos cordiales" pasivo-agresivo
el compañero que nunca hizo nada en el trabajo grupal
la mamá que te defiende de todo
la mamá que te hace pasar vergüenza frente a la polola
las cadenas de oración del grupo familiar
la abuela que manda stickers de rosas
el abuelo y su historia del servicio militar
el vecino que corta el pasto a las 8 AM un domingo
el conserje copuchento
un depto de 30 metros cuadrados
el arriendo que subió otra vez
el gato que bota todo de la mesa
la terapia una vez por semana
la angustia del domingo en la noche
un lunes
el feriado que cae día sábado
las vacaciones en Pichilemu con toda la familia en una carpa
la camioneta del tío
la piscina Pelopincho
el álbum de fotos de cuando era guagua
las fotos de la primera comunión
el tío que siempre pide plata prestada
la abuela que te encuentra flaco
la abuela que te encuentra gordo
un sobre de la Polla
la AFP
la jubilación de 200 lucas
el reloj control
la hora de colación de 30 minutos
el café de máquina
la planilla de turnos
el gerente nuevo de 24 años
un coaching motivacional
un team building en Cajón del Maipo
la evaluación de desempeño
un "tenemos que conversar" del jefe
la renuncia escrita en una servilleta
el uniforme de la pega
la tarjeta de presentación con faltas de ortografía
el compañero que calienta pescado en el microondas
el microondas de la oficina
la fila del microondas
la reunión de apoderados
el profe que pasa materia el último día
el punto extra por traer papel higiénico
una anotación negativa
la prueba sorpresa
el torpedo escrito en la mano
el diploma de la enseñanza media
el cartón de la universidad
un magíster que no sirvió de nada
la práctica profesional sin sueldo
el cuñado que "es emprendedor"
un multinivel de suplementos
las ollas que vende la tía por catálogo
la tía que vende por catálogo
el Tupperware de la abuela con porotos de 2019
el refri lleno de envases de helado con comida
la fruta pudriéndose en el frutero
el perro que se comió la tarea
la teleserie de las 8
el papá con calcetines y sandalias
el abuelo que se queda dormido en todas las fiestas
`
  },
  {
    id: 'internet', nombre: 'Internet, Anime y Juegos', icono: '🎮',
    preguntas: `
Mi personaje de anime favorito tiene un poder especial: ____.
El próximo arco de mi anime favorito se trata de ____.
El nuevo DLC del juego agrega ____ por 30 dólares.
Me banearon del servidor por ____.
Lo más visto en TikTok esta semana: ____.
Mi transformación definitiva desbloquea ____.
El jefe final del videojuego resultó ser ____.
El influencer pidió disculpas por ____.
¿Qué me llevaría a un isekai?
Me reencarné en otro mundo como ____.
La nueva moda en Instagram: sacarse fotos con ____.
Mi historial de búsqueda está lleno de ____.
El nuevo monstruo legendario de la saga es ____ tipo fuego.
Mi abuela descubrió ____ en Facebook.
La inteligencia artificial se rebeló por culpa de ____.
El streamer gritó en vivo porque le apareció ____.
Mi contraseña es ____ seguido de 123.
La nueva actualización de WhatsApp permite mandar ____.
Mis amigos dejaron de jugar conmigo porque siempre elijo ____.
Regla de internet: si existe, hay un fanfic de ____.
El ataque más poderoso de mi personaje: "¡Puño de ____!"
En el online me insultó un niño de 9 años por ____.
Gasté todo mi sueldo en el gacha para conseguir ____.
El protagonista del shonen se hace más fuerte gracias al poder de ____.
El nuevo anime de temporada: "Me enamoré de ____ y ahora soy el rey demonio".
Lo que de verdad trae la caja de botín: ____.
La nueva app de citas para gamers te empareja según ____.
En el speedrun encontraron un bug que te permite ____.
Lo que publica el tío en Facebook a las 3 AM: ____.
Mi primer video viral: yo bailando con ____.
El final de la serie fue tan malo que los fans juntaron firmas para ____.
El multimillonario compró la red social solo para ____.
En la convención de anime me disfracé de ____.
El nuevo emoji que nadie pidió: ____.
Le pregunté a la IA cómo conquistar a mi crush y me dijo: "____".
Mi canal de YouTube es solo de ____ y tiene 3 suscriptores.
Mi waifu me dejó por ____.
La técnica secreta que me enseñó mi sensei: ____.
El nuevo battle royale: 100 personas, una isla y ____.
Los NPC del pueblo solo hablan de ____.
Perdí la pelea contra un rival que solo usaba ____.
La mejor build del juego: full ____.
El modo extremo del juego te obliga a ____.
Los términos y condiciones que nadie leyó incluían ____.
El villano tenía razón: ____.
Mi personaje favorito murió en el capítulo 1000 por culpa de ____.
El nuevo juego de terror más aterrador trata sobre ____.
Mi grupo de Discord se llama "Los amantes de ____".
El trailer del juego prometía dragones, pero el juego solo tiene ____.
Cuando se cae el wifi, la familia se acuerda de ____.
Mi mamá cree que los videojuegos causan ____.
El opening del anime es un temazo sobre ____ y ____.
La nueva skin legendaria convierte a tu personaje en ____.
Mi crush me descubrió jugando ____ a las 4 de la mañana.
La mejor parte del anime es cuando el protagonista grita "____".
`,
    respuestas: `
un camión que te manda a otro mundo
el poder de la amistad
un monólogo de tres capítulos antes del ataque
un flashback en medio de la pelea final
una transformación que dura 5 episodios
40 capítulos de relleno
una tsundere que dice que no le gustas
una waifu de cartón tamaño real
una almohada con la cara de un personaje de anime
el gacha que nunca te da el personaje
una caja de botín con skins repetidas
el niño de 9 años que insulta por el chat de voz
un lag de 300 de ping
el wifi que se cae en la pelea final
un jefe final con tres fases
un tutorial de 2 horas
un NPC que te pide matar 10 ratas
una misión de escolta
una espada legendaria que resultó ser un palo
la ballena que gastó 2 millones en el gacha
el streamer que grita por todo
un video reaccionando a otro video de reacción
un TikTok de 8 segundos
un influencer pidiendo disculpas con música triste
el algoritmo
las cookies que acepté sin leer
un CAPTCHA imposible de pasar
un meme de 2012
un gato tocando el teclado
un hilo de Twitter de 47 partes
un comentario que dice "primero"
la sección de comentarios de YouTube
un trol de internet
un Discord con 4 personas y 300 bots
un fanfic demasiado detallado
un cosplay hecho de cartón
un ninja que corre con los brazos para atrás
un ataque que hay que gritar para que funcione
siete esferas mágicas que conceden deseos
un rival que se vuelve tu amigo
un villano con un pasado muy triste
el protagonista que nunca se da cuenta de que le gusta a todas
un pirata de goma
un cuaderno que mata gente
un titán desnudo gigante
un perrito con motosierra
la IA que tomó conciencia
un robot aspiradora con depresión
un NFT de un mono feo
una criptomoneda con cara de perro
el wifi de la plaza
un cargador que se rompe a los dos meses
la batería al 1%
el celular cayéndome en la cara mientras veo TikTok acostado
la actualización obligatoria de Windows
la pantalla azul de la muerte
un Ctrl+Z en la vida real
un punto de guardado
reaparecer en el último checkpoint
una vida extra
"una partida más" a las 3 de la mañana
audífonos con el micrófono roto
un mouse gamer con luces RGB
una silla gamer
un teclado mecánico a las 2 AM
un joystick con drift
la consola del primo que nunca te prestaba
un Tamagotchi muerto
un monstruito brillante de los que salen 1 en 4.000
un huevo que nunca eclosiona
un pase de batalla
una skin de 20 dólares
un emote de baile
el ping de 999
el chat de Twitch lleno de emotes
un donativo con mensaje leído por voz robótica
un baile viral de TikTok
la red social del tío
el algoritmo de las recomendaciones a las 4 AM
el modo incógnito
el historial que olvidé borrar
un hacker de 14 años
un virus que venía con el juego pirata
un juego pirata de 2009
la tarjeta de crédito de mi mamá
un unboxing de 3 horas
un ASMR comiendo pepinillos
el narrador épico de los trailers
un isekai con harén
un gato que habla
una mascota mágica que te obliga a pelear
la chica mágica con transformación de 2 minutos
un robot gigante piloteado por un adolescente traumado
el padre ausente que construyó el robot gigante
el torneo de artes marciales
el rival con el pelo de punta
el sensei pervertido
un ramen gigante
la escena de la playa del capítulo 7
el capítulo de recapitulación
la temporada 2 que nunca llegó
el manga que lleva 25 años y no termina
el final que nadie entendió
un spoiler en los comentarios
un "este no es el final" después de los créditos
los créditos de 15 minutos
el speedrunner que conoce todos los bugs
una partida guardada borrada por el hermano chico
el control desconectado para el hermano chico
la Play que se calentó como estufa
un juego de terror jugado con todas las luces prendidas
una red social nueva que dura 3 semanas
el grupo de WhatsApp con 1.024 mensajes sin leer
los stickers de la abuela
un sticker de un perro llorando
un video de gatitos a las 3 AM
el videollamada con la cámara desde abajo
un filtro de belleza mal puesto
los audios en velocidad 2x
`
  },
  {
    id: 'sinfiltro', nombre: 'Sin Filtro', icono: '🔥', adulto: true,
    preguntas: `
Lo que encontré en el historial de mi papá: ____.
Mi fantasía secreta involucra ____.
El nuevo juguete de la sex shop: ____.
Lo que pasó en el motel de la carretera: ____.
El mejor afrodisíaco chileno: ____.
¿Qué tenía el tío en la maleta cuando lo pararon en el aeropuerto?
Lo que se escuchaba desde la pieza de mis papás: ____.
Mi primera vez fue en ____.
Mi doctor me dijo que tengo que dejar de hacer ____.
Me dio diarrea en el peor momento posible: durante ____.
Lo que de verdad pasó en la gira de estudios: ____.
Lo que hago cuando nadie me ve: ____.
Mi película porno se llamaría "____ y ____".
Mi apodo en la cama es "____".
La verdadera razón por la que se rompió el condón: ____.
Se acabó el papel higiénico, así que usé ____.
Nuestra palabra de seguridad es "____".
Mi suegra me pilló con ____.
El OnlyFans de mi profe de matemáticas es solo de ____.
El kit de supervivencia del carrete: condones, Alka-Seltzer y ____.
Me calenté en el peor momento posible: durante ____.
Lo peor que puedes gritar en pleno acto: "¡____!"
Lo que mi ex le cuenta a todo el mundo de mí: ____.
En mi testamento pedí que me entierren con ____.
En mi funeral quiero que suene una canción sobre ____.
El peor regalo para un baby shower: ____.
¿Qué hay en el cajón del velador de la abuela?
Me tiré un peo tan fuerte que despertó a ____.
La foto que mandé al grupo equivocado: ____.
El tatuaje en la nalga dice "____".
Nadie en el asado sabe que la carne en realidad es ____.
Me llevaron detenido por ____ en la vía pública.
La caña fue tan brígida que vomité ____.
Mi crush me pidió un pack y le mandé ____.
Lo más asqueroso que he hecho por plata: ____.
La posición sexual más chilena se llama ____.
En el Kamasutra chileno, la página 69 muestra ____.
El vecino tiene un sótano lleno de ____.
Lo último que voy a ver antes de morir: ____.
Dios creó el mundo en 6 días y el séptimo inventó ____.
El diablo me ofreció ____ a cambio de mi alma.
Lo que el pololo de mi hermana dejó tapando el baño: ____.
¿Por qué el perro del vecino me mira raro?
Mi primera borrachera terminó con ____.
La pastillita azul no me hizo efecto, pero ____ sí.
El nuevo sabor de lubricante: ____.
Mi mamá me pilló en la pieza con ____.
Lo que le encontraron al tío en el examen de próstata: ____.
____: lo que no se le muestra a la suegra.
Mi gemido sexy suena igual que ____.
Lo que llevaba el stripper de la despedida de soltera: ____.
En el café con piernas me atendió ____.
El nuevo trago de la disco: "Orgasmo de ____".
El mejor remedio para la calentura: ____.
Fui al baño de la bencinera y encontré ____.
Mi vida sexual en una palabra: ____.
Lo que se me escapó en la clase de yoga: ____.
El nuevo servicio del motel: ____ incluido en la tarifa.
La razón de mi divorcio: ____ y ____.
En la confesión le conté al cura sobre ____ y se desmayó.
La ONEMI mandó una alerta de tsunami, pero solo decía "____".
El reportaje del matinal: "Los últimos minutos de ____".
`,
    respuestas: `
un consolador con forma de empanada
un vibrador que se quedó prendido en la cartera
un peo silencioso pero mortal
la diarrea del día después del completo
un condón vencido
la píldora del día después
un trío con los vecinos
el tío del asado sin polera
un pelo púbico en el jabón
la mancha misteriosa en el sillón
el OnlyFans de la tía
un pack con flash
el pack que mandé al grupo de la familia
las nalgas sudadas en el asiento de la micro
unas esposas de peluche
un látigo de cuero
una muñeca inflable con nombre y apellido
el motel de la carretera
un jacuzzi con espejos en el techo
lubricante sabor mote con huesillo
el Kamasutra de bolsillo
un 69 mal hecho
la abuela recién depilada
mis pelos en el desagüe
papel de diario como papel higiénico
la caca del perro en la alfombra
un vómito en el Uber
una caña con diarrea
una ladilla
una infección urinaria
el doctor con los dedos fríos
el examen de próstata
la vasectomía
el swinger de la junta de vecinos
la amante del jefe
el hijo no reconocido
un test de embarazo positivo
gemidos falsos
el "¿ya terminaste?"
dos minutos y medio de pasión
la eyaculación precoz
el porno con argumento
el historial de incógnito
la paja de los lunes
un pezón peludo
una depilación brasileña
cera hirviendo en la entrepierna
los pelos de la espalda del tío
un peo en el ascensor
el olor a pata en invierno
un ataúd con portavasos
un funeral con barra libre
las cenizas de la abuela usadas como cenicero
la muerte
Satanás haciendo twerking
un exorcismo con reggaetón
la falopa del baño de la disco
un pito en la once familiar
un mal viaje en el festival
la caña moral
el sexo de reconciliación
el sexo en el auto con el freno de mano en la espalda
un polvo en la playa con arena en todos lados
el calcetín tieso debajo de la cama
los gemidos de los vecinos
la cama que rechina
el condón de la billetera que está ahí desde 2015
sexting con faltas de ortografía
un fetiche con pies
un fetiche con disfraces de dinosaurio
el BDSM con cucharones de palo
la palabra de seguridad "palta"
un beso negro
una lluvia dorada
la regla en la piscina
los calzones de la abuela tendidos al sol
una tanga hilo dental
calzoncillos con hoyo
la entrepierna sudada
el aliento de la mañana
un eructo con sabor a cebolla
un moco pegado debajo del banco
el baño químico del festival
el baño de la bencinera
la guata cervecera
el sobrino que es igualito al vecino
la herencia del abuelo gastada en el cabaret
un café con piernas
el viejo verde del café con piernas
una pichula de chocolate de despedida de soltera
el poto en la ventana del bus
una cacha en el baño de la disco
un condoro sexual
un curado meando en la calle
la piscina con pipí de cabros chicos
el velorio con karaoke
una herencia puras deudas
una crisis existencial a las 4 AM
el fin del mundo
un pinchazo de bótox mal hecho
pechugas de silicona de oferta
un aumento de pene por internet
la bomba de vacío para el pene
una erección de 4 horas
el viagra del abuelo
el abuelo al que le funcionó el viagra
los gritos de la vecina los sábados en la noche
el atraque en el ascensor
un desnudo en la Plaza de Armas
la talla con doble sentido del tío
un pack de pies vendido por internet
el swinger del condominio
un juego de roles de paco y ladrón
el disfraz de enfermera sexy
el disfraz de huaso sexy
una tula de goma
el peor polvo de mi vida
una noche de pasión con el ex
el sexo de cumpleaños
un "¿te molesta si grabo?"
la cámara del motel
la colonoscopía
un supositorio
el termómetro rectal
un pedo vaginal en el momento más romántico
la toalla higiénica pegada en la espalda
un tampón en la sopa
un preservativo usado en la playa
la mano en el bolsillo del pantalón de buzo
un catre de bronce
la teleserie erótica de la madrugada
el canal codificado de los noventa
el avión de Felipe Camiroaga
la alerta de tsunami que nunca llegó
la ONEMI avisando tarde
el cadáver que flotaba en el Mapocho
el velorio de un animador de matinal
un minero que se quedó en la mina por gusto
el temblor que me pilló en la ducha
el ataúd del 27F que salió flotando
`
  }
];
