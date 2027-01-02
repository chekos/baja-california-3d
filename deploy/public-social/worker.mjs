// Public Atlas only. The static binding remains first for all assets.
// Regenerate the embedded catalog with node social/release.mjs --write.
const root = 'https://atlas.bns.studio/'
// BEGIN SOCIAL CATALOG
const rows = [
  ["","Baja California 3D · Atlas interactivo","Recorre Tijuana, Mexicali, Ensenada, Playas de Rosarito y Valle de Guadalupe en 3D: mapas de datos abiertos, maquetas originales y recorridos por sus lugares emblemáticos.","social/atlas-regional-diorama-v3.png","Ilustración de cinco maquetas de Tijuana, Mexicali, Ensenada, Playas de Rosarito y Valle de Guadalupe."],
  ["?lugar=tijuana","Tijuana | Baja California 3D","Nueve paradas entre La Revu, el Centro, la Zona Río y Agua Caliente. Cambia al mapa de Playas para caminar junto al Pacífico.","social/miniaturas/tijuana.ac0d5ff45fcfb2c0.jpg","Maquetas de Tijuana a distintas escalas. Se muestran La Bola del CECUT, Las Torres de Agua Caliente y Estadio Caliente."],
  ["?lugar=tijuana&parada=cecut","La Bola del CECUT · Tijuana | Baja California 3D","Explora en 3D La Bola del CECUT, sus fuentes y el Centro Cultural Tijuana en el atlas interactivo de Baja California.","social/atlas-cecut-diorama-v3.png","Ilustración del modelo tridimensional de La Bola del CECUT y su explanada en Tijuana."],
  ["?lugar=tijuana&parada=casa-de-la-cultura","Casa de la Cultura · Tijuana | Baja California 3D","En lo alto de Altamira, la antigua escuela Álvaro Obregón abrió en 1930. La escalinata lleva al pórtico de columnas claras que destaca sobre el ladrillo.","social/miniaturas/tijuana--casa-de-la-cultura.4256481c8bfd972d.jpg","Maqueta ilustrativa de Casa de la Cultura en Tijuana. La escalinata conduce a un pórtico blanco entre dos alas de ladrillo rojo."],
  ["?lugar=tijuana&parada=torre-agua-caliente","Torre de Agua Caliente · Tijuana | Baja California 3D","Bajo los balcones de la torre se abre un arco entre cuatro apoyos curvos. Esta réplica, inaugurada en 1988, alberga el Salón de la Fama del Deporte.","social/miniaturas/tijuana--torre-agua-caliente.f26fcc30c1749d84.jpg","Maqueta ilustrativa de Torre de Agua Caliente en Tijuana. Cuatro apoyos curvos sostienen la torre blanca con balcones y cubiertas rojas."],
  ["?lugar=tijuana&parada=las-torres","Las Torres de Agua Caliente · Tijuana | Baja California 3D","Dos torres con esquinas recortadas comparten una base sobre el bulevar Agua Caliente. Las fichas arquitectónicas publican 89.9 m para cada una.","social/miniaturas/tijuana--las-torres.688f84d5b1dd5d94.jpg","Maqueta ilustrativa de Las Torres de Agua Caliente en Tijuana. Dos torres de vidrio azul con esquinas recortadas comparten una base alargada."],
  ["?lugar=tijuana&parada=estadio-caliente","Estadio Caliente · Tijuana | Baja California 3D","La casa de los Xoloitzcuintles se reconoce desde arriba por el campo orientado casi de norte a sur y la tribuna que se prolonga detrás de la portería norte.","social/miniaturas/tijuana--estadio-caliente.8261714ca6709150.jpg","Maqueta ilustrativa de Estadio Caliente en Tijuana. Gradas rojas en forma de herradura rodean la cancha verde de fútbol."],
  ["?lugar=tijuana&parada=plaza-rio","Plaza Río · Tijuana | Baja California 3D","El centro comercial está abierto al cielo. Sus pasajes diagonales rodean una fuente y enlazan las tiendas con los estacionamientos. Hacia el noroeste se levanta el CECUT.","social/miniaturas/tijuana--plaza-rio.3a876a3f5f601a0b.jpg","Maqueta ilustrativa de Plaza Río en Tijuana. Varios bloques claros y pasajes diagonales forman un centro comercial abierto."],
  ["?lugar=tijuana&parada=mercado-hidalgo","Mercado Hidalgo · Tijuana | Baja California 3D","Cuatro naves de dos plantas se abren a un patio. Entre sus toldos de colores asoma la pequeña cúpula azul de la capilla de Guadalupe.","social/miniaturas/tijuana--mercado-hidalgo.c0bc53d2ece55022.jpg","Maqueta ilustrativa de Mercado Hidalgo en Tijuana. Los locales de colores rodean el patio y la pequeña capilla central."],
  ["?lugar=tijuana&parada=toreo","El Toreo · Tijuana | Baja California 3D","En este sector estuvo El Toreo, demolido en 2007. Hoy lo ocupan torres, un hotel y locales. La Plaza Monumental, junto al mar, es otra plaza.","social/miniaturas/tijuana--toreo.a1b5991d1eb1c525.jpg","Maqueta ilustrativa de El Toreo en Tijuana. Conjunto actual de torres y edificios comerciales sobre el antiguo predio del ruedo."],
  ["?lugar=tijuana&parada=toreo&vista=historia","El Toreo · 1957–2007 · Tijuana | Baja California 3D","Reconstrucción aproximada de la plaza metálica, demolida en 2007. El entorno es actual. La primera estructura, de madera, abrió en 1938.","social/miniaturas/tijuana--toreo-historico.13dd2fe179104d03.jpg","Reconstrucción ilustrativa de El Toreo · 1957–2007, Tijuana. La plaza fue demolida en 2007."],
  ["?lugar=tijuana&parada=avenida-revolucion","Avenida Revolución · Tijuana | Baja California 3D","Del Arco Monumental a El Foro, conoce La Revu en cinco vistas. El tramo incluye calles con tráfico.","social/miniaturas/tijuana--avenida-revolucion.61c5096937b29842.jpg","Maqueta ilustrativa de Avenida Revolución en Tijuana. El Arco Monumental enmarca la avenida a la altura de Calle Primera."],
  ["?lugar=tijuana&zona=playas","Playas de Tijuana | Baja California 3D","Del ruedo de la Monumental al acantilado del malecón. Sigue el sendero cartografiado junto al Pacífico.","social/miniaturas/tijuana-playas.760f6f0884781ac6.jpg","Maquetas de Playas de Tijuana a distintas escalas. Se muestran Malecón de Playas, Plaza Monumental y Parque México."],
  ["?lugar=tijuana&zona=playas&parada=monumental","Plaza Monumental · Playas de Tijuana | Baja California 3D","El gran anillo frente al mar queda junto a la frontera. Sus gradas se abren en dos niveles sobre una estructura de columnas. El antiguo Toreo de Agua Caliente estaba en otro punto de la ciudad.","social/miniaturas/tijuana-playas--monumental.9f256754e58bcf39.jpg","Maqueta ilustrativa de Plaza Monumental en Playas de Tijuana. Dos anillos de gradas blancas se elevan sobre una estructura abierta de columnas."],
  ["?lugar=tijuana&zona=playas&parada=malecon","Malecón de Playas · Playas de Tijuana | Baja California 3D","Aquí empieza la caminata virtual hacia el sur. El Pacífico queda al oeste, a tu derecha al avanzar. Las obras pueden cerrar tramos del malecón.","social/miniaturas/tijuana-playas--malecon.2b42259204fa55f3.jpg","Maqueta ilustrativa de Malecón de Playas en Playas de Tijuana. La pasarela junto al Pacífico y un detalle a mayor escala de la tarima, el barandal y la luminaria."],
  ["?lugar=tijuana&zona=playas&parada=mondragon","Pasaje Mondragón · Playas de Tijuana | Baja California 3D","Estas escaleras conectan la calle con la costa. La línea de la caminata sigue el sendero costero y deja la escalinata al lado. No supone que haya un acceso sin escalones.","social/miniaturas/tijuana-playas--mondragon.d26cd62ef8e2aecd.jpg","Maqueta ilustrativa de Pasaje Mondragón en Playas de Tijuana. La escalinata cruza la manzana y llega al paseo junto al mar."],
  ["?lugar=tijuana&zona=playas&parada=parque-mexico","Parque México · Playas de Tijuana | Baja California 3D","El parque ocupa una franja larga frente al océano. Se ve la profundidad de la manzana y cómo cambian de altura las calles al separarse de la costa.","social/miniaturas/tijuana-playas--parque-mexico.98f34c9126a0088e.jpg","Maqueta ilustrativa de Parque México en Playas de Tijuana. Una franja de árboles y senderos se extiende entre las manzanas de la costa."],
  ["?lugar=tijuana&zona=playas&parada=acantilado","Malecón sur · Playas de Tijuana | Baja California 3D","El Paseo Costero y el malecón comparten un punto junto al talud. La caminata continúa unos 320 metros por la línea del sur. La costa sigue más allá del tramo documentado.","social/miniaturas/tijuana-playas--acantilado.08d7982b5b1573cb.jpg","Maqueta ilustrativa de Malecón sur en Playas de Tijuana. La sección de costa muestra el sendero entre la playa y las casas sobre el talud."],
  ["?lugar=mexicali","Mexicali | Baja California 3D","El umbral de La Chinesca abre un recorrido por el Centro Histórico. Tres fachadas cuentan la historia de la capital antes de llegar a los arcos de la Plaza Calafia.","social/miniaturas/mexicali.4f723ca0513bef51.jpg","Maquetas de Mexicali a distintas escalas. Se muestran Rectoría de la UABC, Umbral de La Chinesca y Plaza Calafia."],
  ["?lugar=mexicali&parada=arco","Umbral de La Chinesca · Mexicali | Baja California 3D","Tres aleros rematan la entrada a La Chinesca. Bajo la celosía roja, la avenida Benito Juárez se interna en el barrio chino de Mexicali.","social/miniaturas/mexicali--arco.400fb03c1ed329ea.jpg","Maqueta ilustrativa de Umbral de La Chinesca en Mexicali. Dos columnas rojas sostienen tres aleros verdes y un rótulo de La Chinesca."],
  ["?lugar=mexicali&parada=catedral","Catedral de Guadalupe · Mexicali | Baja California 3D","La portada de cantera enmarca el reloj. A su derecha, los arcos abiertos del campanario dejan pasar la luz bajo la pequeña cúpula.","social/miniaturas/mexicali--catedral.49baeeed0ea2a50b.jpg","Maqueta ilustrativa de Catedral de Guadalupe en Mexicali. La portada central con reloj se alza junto a un campanario abierto de color rojizo."],
  ["?lugar=mexicali&parada=cuauhtemoc","Escuela Cuauhtémoc · Mexicali | Baja California 3D","La antigua escuela es hoy la Casa de Cultura. Los dos pisos de aulas se abren al patio y una galería con columnas dobles da sombra al acceso.","social/miniaturas/mexicali--cuauhtemoc.221cd422577aa119.jpg","Maqueta ilustrativa de Escuela Cuauhtémoc en Mexicali. Dos plantas de aulas con galerías claras rodean el patio de la antigua escuela."],
  ["?lugar=mexicali&parada=rectoria","Rectoría de la UABC · Mexicali | Baja California 3D","Antes de ser sede de Rectoría, este edificio alojó al gobierno del estado. Tres balcones curvos coronan los arcos de acceso frente al andador.","social/miniaturas/mexicali--rectoria.8490bed9cccab0bf.jpg","Maqueta ilustrativa de Rectoría de la UABC en Mexicali. Tres balcones curvos sobresalen sobre los arcos centrales de la fachada."],
  ["?lugar=mexicali&parada=calafia","Plaza Calafia · Mexicali | Baja California 3D","En el Centro Cívico, los arcos dejan a la vista la parte inferior de las gradas. El círculo de la arena mide unos 39 m de diámetro en el mapa.","social/miniaturas/mexicali--calafia.d7927276a5a63ebc.jpg","Maqueta ilustrativa de Plaza Calafia en Mexicali. Un anillo de gradas con cubierta clara y una hilera exterior de arcos."],
  ["?lugar=mexicali&parada=cocinero-chino","El Cocinero Chino · Mexicali | Baja California 3D","Junto al Umbral de La Chinesca, la escultura de Óscar Ortega Corral celebra la cocina china de Mexicali. El tazón marca su ubicación.","social/miniaturas/mexicali--cocinero-chino.a962d5795a512cf9.jpg","Maqueta del Umbral de La Chinesca en Mexicali. Un símbolo rojo con gorro y tazón marca el lugar de El Cocinero Chino, obra de Óscar Ortega Corral."],
  ["?lugar=ensenada","Ensenada | Baja California 3D","Dos museos abren la ruta junto al puerto. La explanada de Ventana al Mar, las pescaderías y la Antigua Aduana siguen la orilla hasta el casco histórico.","social/miniaturas/ensenada.fcbd4e292deb2538.jpg","Maquetas de Ensenada a distintas escalas. Se muestran Caracol Museo de Ciencias, Riviera de Ensenada y Antigua Aduana Marítima."],
  ["?lugar=ensenada&parada=riviera","Riviera de Ensenada · Ensenada | Baja California 3D","Desde el bulevar Costero se distinguen los techos de teja y la torre del antiguo hotel. El Salón Casino ocupa el cuerpo octagonal del Riviera de 1930.","social/miniaturas/ensenada--riviera.8ca8b804029f2ba2.jpg","Maqueta ilustrativa de Riviera de Ensenada en Ensenada. Una torre, un salón octagonal y varios patios entre techos de teja roja."],
  ["?lugar=ensenada&parada=caracol","Caracol Museo de Ciencias · Ensenada | Baja California 3D","Frente al puerto, el Caracol dedica sus salas al cielo, la tierra y el mar. Una escalera ancha sube al vestíbulo acristalado entre las dos alas.","social/miniaturas/ensenada--caracol.9537f17b94f09999.jpg","Maqueta ilustrativa de Caracol Museo de Ciencias en Ensenada. Dos alas de vidrio verde azulado flanquean la escalera del vestíbulo."],
  ["?lugar=ensenada&parada=asta","Asta de Ventana al Mar · Ensenada | Baja California 3D","El asta se alza entre la ciudad y el agua. Desde la explanada de Ventana al Mar se ven las dársenas, los muelles y los brazos del puerto.","social/miniaturas/ensenada--asta.c3fc2de44a6bf5ce.jpg","Maqueta ilustrativa de Asta de Ventana al Mar en Ensenada. El asta se eleva sobre una plaza circular y un parque junto al puerto."],
  ["?lugar=ensenada&parada=mercado","Mercado Negro · Ensenada | Baja California 3D","Frente al puerto, el Mercado Negro reúne pescaderías bajo un mismo techo. Entra al pasillo para ver los mostradores y las cajas junto al hielo.","social/miniaturas/ensenada--mercado.ab310237e0bead36.jpg","Maqueta ilustrativa de Mercado Negro en Ensenada. Un techo de dos aguas cubre la nave azul con una entrada en cada extremo."],
  ["?lugar=ensenada&parada=aduana","Antigua Aduana Marítima · Ensenada | Baja California 3D","Dos escaleras suben al pórtico de la antigua aduana. La casa de madera se armó en Ensenada en 1887. El frontón y los ventanales miran a Ryerson.","social/miniaturas/ensenada--aduana.d10a0c303ee7fd53.jpg","Maqueta ilustrativa de Antigua Aduana Marítima en Ensenada. Dos escaleras curvas se juntan ante el pórtico de la casa de madera."],
  ["?lugar=playas-de-rosarito","Playas de Rosarito | Baja California 3D","La playa del hotel histórico da paso a los talleres y puestos del centro. Al norte, el recorrido termina en los carriles del Centro Acuático de la Unidad Andrés Luna.","social/miniaturas/playas-de-rosarito.eacd41b777dbd546.jpg","Maquetas de Playas de Rosarito a distintas escalas. Se muestran Mercado de Artesanías, Hotel Rosarito y Palacio Municipal."],
  ["?lugar=playas-de-rosarito&parada=hotel","Hotel Rosarito · Playas de Rosarito | Baja California 3D","Sobre la arena se distinguen las torres Coronado y Pacífico. Entre ellas asoma el pabellón circular. El plano conserva el trazo histórico del muelle, con su tramo exterior dañado.","social/miniaturas/playas-de-rosarito--hotel.bcf569523e42aaf3.jpg","Maqueta ilustrativa de Hotel Rosarito en Playas de Rosarito. Dos torres, un pabellón y una alberca frente a la playa y el Pacífico."],
  ["?lugar=playas-de-rosarito&parada=mercado","Mercado de Artesanías · Playas de Rosarito | Baja California 3D","Del bulevar Benito Juárez salen los pasillos del mercado. Desde el acceso se ven sarapes, sombreros y piezas de barro a ambos lados del corredor.","social/miniaturas/playas-de-rosarito--mercado.ef2bd477c36f1094.jpg","Maqueta ilustrativa de Mercado de Artesanías en Playas de Rosarito. Hileras de puestos de colores y techos claros forman pasillos paralelos."],
  ["?lugar=playas-de-rosarito&parada=parque","Parque Abelardo L. Rodríguez · Playas de Rosarito | Baja California 3D","Rodea el Teatro del Pueblo y mira hacia el antiguo centro de cultura. Esta vista interpreta las huellas de 2018, anteriores a la remodelación.","social/miniaturas/playas-de-rosarito--parque.c3ea3f313c7d49ca.jpg","Maqueta ilustrativa de Parque Abelardo L. Rodríguez en Playas de Rosarito. El teatro y los edificios entre palmeras reflejan las huellas de 2018, anteriores a la remodelación."],
  ["?lugar=playas-de-rosarito&parada=palacio","Palacio Municipal · Playas de Rosarito | Baja California 3D","El frente de la Casa Municipal se reconoce por la serie de arcos rebajados, los marcos color vino y la espadaña que asoma sobre la plaza.","social/miniaturas/playas-de-rosarito--palacio.4f47d89c90295caf.jpg","Maqueta ilustrativa de Palacio Municipal en Playas de Rosarito. Arcos y marcos color vino sobre la fachada clara del edificio municipal."],
  ["?lugar=playas-de-rosarito&parada=acuatico","Centro Acuático Rosarito · Playas de Rosarito | Baja California 3D","Bajo la estructura de acero, los banderines cruzan los seis carriles de la alberca de 25 metros. A un lado queda el chapoteadero.","social/miniaturas/playas-de-rosarito--acuatico.6acf33f020780232.jpg","Maqueta ilustrativa de Centro Acuático Rosarito en Playas de Rosarito. Cubierta parcialmente abierta sobre los carriles azules y los banderines de la alberca."],
  ["?lugar=valle-de-guadalupe","Valle de Guadalupe | Baja California 3D","Un recorrido por dos museos, un parque ejidal y dos bodegas. Los viñedos se extienden desde San Antonio de las Minas hasta las laderas al este de Francisco Zarco.","social/miniaturas/valle-de-guadalupe.90eb126cc4b82fa0.jpg","Maquetas de Valle de Guadalupe a distintas escalas. Se muestran Viña de Liceaga, Museo de la Vid y el Vino y Bodega L.A. Cetto."],
  ["?lugar=valle-de-guadalupe&parada=museo","Museo de la Vid y el Vino · Valle de Guadalupe | Baja California 3D","Dos alas de piedra se abren en V hacia la explanada. Las escaleras enmarcan el acceso inferior. Hacia el valle, los balcones miran a los viñedos.","social/miniaturas/valle-de-guadalupe--museo.3803027290cc9da4.jpg","Maqueta ilustrativa de Museo de la Vid y el Vino en Valle de Guadalupe. Dos alas de piedra oscura forman una V alrededor de una escalinata."],
  ["?lugar=valle-de-guadalupe&parada=liceaga","Viña de Liceaga · Valle de Guadalupe | Baja California 3D","La nave larga cambia de dirección junto al jardín. Los arcos y los grandes ventanales dan paso a los encinos y las parcelas de San Antonio de las Minas.","social/miniaturas/valle-de-guadalupe--liceaga.cdeb7ce9be406c49.jpg","Maqueta ilustrativa de Viña de Liceaga en Valle de Guadalupe. La nave de techos rojos gira junto al jardín y la fila de arcos."],
  ["?lugar=valle-de-guadalupe&parada=porvenir","Parque Ejidal El Porvenir · Valle de Guadalupe | Baja California 3D","Seis andadores convergen en un circuito de unos 20 metros de diámetro. Aquí se convocó a más de veinte productores al tianguis rural de septiembre de 2023.","social/miniaturas/valle-de-guadalupe--porvenir.94204bed91e675ab.jpg","Maqueta ilustrativa de Parque Ejidal El Porvenir en Valle de Guadalupe. Seis senderos convergen en un pequeño circuito circular."],
  ["?lugar=valle-de-guadalupe&parada=ruso","Museo Comunitario Ruso · Valle de Guadalupe | Baja California 3D","Una vivienda de adobe encalado guarda la memoria de la comunidad rusa. El registro cultural fecha la casa en 1905 y la apertura del museo en agosto de 1991.","social/miniaturas/valle-de-guadalupe--ruso.84358538740ebc27.jpg","Maqueta ilustrativa de Museo Comunitario Ruso en Valle de Guadalupe. Una casa blanca de una planta con un pequeño pórtico y tejado a dos aguas."],
  ["?lugar=valle-de-guadalupe&parada=cetto","Bodega L.A. Cetto · Valle de Guadalupe | Baja California 3D","El viñedo se extiende al pie de los cerros. Junto a los depósitos de acero se distinguen dos grupos de naves de distinta altura, separados por un patio.","social/miniaturas/valle-de-guadalupe--cetto.869044e36e2ebea5.jpg","Maqueta ilustrativa de Bodega L.A. Cetto en Valle de Guadalupe. Naves, depósitos cilíndricos y un patio abierto frente a hileras de vides."],
  ["?lugar=teocaltiche","Teocaltiche · Jalisco | Atlas en relieve 3D","Un circuito entre el kiosco, la capilla del Hospitalito y las torres de los Dolores. Vuelve a la plaza por el Mercado Municipal y el andador 5 de Mayo.","social/miniaturas/teocaltiche.07a4421a656fcd18.jpg","Maquetas de Teocaltiche a distintas escalas. Se muestran Parroquia de los Dolores, Kiosco de la Plaza Principal y Plaza de Toros El Renacimiento."],
  ["?lugar=teocaltiche&parada=kiosco","Kiosco de la Plaza Principal · Teocaltiche | Atlas en relieve 3D","Los senderos de la plaza convergen en un kiosco octagonal. Entre sus columnas se alcanza a ver el Hospitalito, al otro lado de Francisco I. Madero.","social/miniaturas/teocaltiche--kiosco.cbe33181355ff007.jpg","Maqueta ilustrativa de Kiosco de la Plaza Principal en Teocaltiche. Un quiosco octogonal con barandales oscuros, cubierta roja y peldaños."],
  ["?lugar=teocaltiche&parada=hospitalito","Capilla del Hospitalito · Teocaltiche | Atlas en relieve 3D","La Casa de Cultura ocupa el antiguo Hospital de Indios. Busca la espadaña de tres vanos sobre la capilla y el patio detrás de la fachada.","social/miniaturas/teocaltiche--hospitalito.5e74e743dde6231e.jpg","Maqueta ilustrativa de Capilla del Hospitalito en Teocaltiche. Espadaña escalonada, muros de color marfil y patio de la Casa de Cultura."],
  ["?lugar=teocaltiche&parada=dolores","Parroquia de los Dolores · Teocaltiche | Atlas en relieve 3D","Las torres enmarcan el reloj. Al girar hacia el costado aparece la cúpula de gajos que corona el cruce entre la nave y los brazos del templo.","social/miniaturas/teocaltiche--dolores.b435e14757ef47cb.jpg","Maqueta ilustrativa de Parroquia de los Dolores en Teocaltiche. Dos torres enmarcan el reloj. Una cúpula roja cubre el crucero."],
  ["?lugar=teocaltiche&parada=santuario","Santuario de Jesús Nazareno · Teocaltiche | Atlas en relieve 3D","Un muro sostiene el atrio del Santuario de Nuestro Padre Jesús Nazareno. La cantera rosa dibuja el acceso y una sola torre se levanta a su derecha.","social/miniaturas/teocaltiche--santuario.25f2c2c8fcf7231a.jpg","Maqueta ilustrativa de Santuario de Jesús Nazareno en Teocaltiche. Un templo de una torre sobre un atrio elevado con escalinata."],
  ["?lugar=teocaltiche&parada=renacimiento","Plaza de Toros El Renacimiento · Teocaltiche | Atlas en relieve 3D","La forma circular rompe la cuadrícula del centro. Desde arriba se distinguen el ruedo de tierra, el tendido escalonado y la cubierta que sólo protege parte de las gradas.","social/miniaturas/teocaltiche--renacimiento.ad51c3dc3ddb380a.jpg","Maqueta ilustrativa de Plaza de Toros El Renacimiento en Teocaltiche. Gradas circulares en torno al ruedo y una cubierta roja sobre un sector."],
  ["?lugar=teocaltiche&parada=mercado","Mercado Municipal · Teocaltiche | Atlas en relieve 3D","El Mercado Municipal ocupa la esquina que enlaza la calle Hidalgo con el andador 5 de Mayo. Sigue el eje del andador hacia poniente para volver a la plaza.","social/miniaturas/teocaltiche--mercado.815658fdeda7339b.jpg","Maqueta ilustrativa de Mercado Municipal en Teocaltiche. Toldos en las fachadas de esquina y una cubierta dividida en franjas."],
  ["?lugar=nochistlan","Nochistlán de Mejía · Zacatecas | Atlas en relieve 3D","Del Portal Abasolo al acueducto por el Jardín Morelos, las arcadas de El Parián y los templos de San José y San Sebastián.","social/miniaturas/nochistlan.9ee82e38e6116a9b.jpg","Maquetas de Nochistlán de Mejía a distintas escalas. Se muestran San Francisco de Asís, Jardín Morelos y Acueducto Los Arcos."],
  ["?lugar=nochistlan&parada=san-francisco","San Francisco de Asís · Nochistlán de Mejía | Atlas en relieve 3D","De frente a San Francisco de Asís, el campanario queda a la izquierda. A la derecha, el reloj y los tres vanos de la espadaña dan a la fachada su silueta asimétrica.","social/miniaturas/nochistlan--san-francisco.9a801139103bd0b6.jpg","Maqueta ilustrativa de San Francisco de Asís en Nochistlán de Mejía. Un campanario a la izquierda y una espadaña con reloj a la derecha."],
  ["?lugar=nochistlan&parada=jardin","Jardín Morelos · Nochistlán de Mejía | Atlas en relieve 3D","Ocho andadores convergen en el kiosco de cantera rosa. La vista desde Independencia permite comparar la anchura del jardín con las calles que lo rodean.","social/miniaturas/nochistlan--jardin.942438d97eed972f.jpg","Maqueta ilustrativa de Jardín Morelos en Nochistlán de Mejía. Senderos radiales entre árboles con un quiosco de cantera al centro."],
  ["?lugar=nochistlan&parada=parian","El Parián · Nochistlán de Mejía | Atlas en relieve 3D","Entre Hidalgo y el Portal Abasolo se alarga El Parián. Sigue la arquería a ras de calle y busca los balcones de cantera sobre el corredor.","social/miniaturas/nochistlan--parian.6fcdbbdc462d9e85.jpg","Maqueta ilustrativa de El Parián en Nochistlán de Mejía. Una larga arquería de tonos cálidos bajo balcones de herrería oscura."],
  ["?lugar=nochistlan&parada=san-jose","Templo de San José · Nochistlán de Mejía | Atlas en relieve 3D","Dos torres de ladrillo rojo flanquean el paño blanco de San José. Mira el contraste entre los vanos apuntados y el frontón triangular sobre el acceso.","social/miniaturas/nochistlan--san-jose.fbef00d586889a5c.jpg","Maqueta ilustrativa de Templo de San José en Nochistlán de Mejía. Dos campanarios rojos con remates piramidales flanquean una portada blanca."],
  ["?lugar=nochistlan&parada=san-sebastian","Templo de San Sebastián · Nochistlán de Mejía | Atlas en relieve 3D","La capilla amarilla del barrio mira hacia el atrio. La crónica municipal fecha el fin de la obra en 1743 y sitúa la construcción de la torre en una etapa posterior.","social/miniaturas/nochistlan--san-sebastian.f72d415817f63da0.jpg","Maqueta ilustrativa de Templo de San Sebastián en Nochistlán de Mejía. Una torre con cúpula roja junto a la nave de fachada amarilla."],
  ["?lugar=nochistlan&parada=los-arcos","Acueducto Los Arcos · Nochistlán de Mejía | Atlas en relieve 3D","El acueducto llevó agua de la Mesa del Agua hasta las pilas del pueblo. La obra terminó en 1793. La Pila Azul y la Pila Colorada aún dan nombre a calles cercanas.","social/miniaturas/nochistlan--los-arcos.fb2dd48a12b94cd5.jpg","Maqueta ilustrativa de Acueducto Los Arcos en Nochistlán de Mejía. Un tramo del acueducto de piedra con pilares anchos y arcos de medio punto."]
]
// END SOCIAL CATALOG
const cards = new Map()
const implicitDistrict = new Map()
for (const [query, title, desc, image, alt] of rows) {
  const card = Object.freeze({url:root+query, title, desc, image:root+image, alt})
  cards.set(query, card)
  const p = new URLSearchParams(query)
  // The viewer also selects Playas from a district stop without an explicit zone.
  if (p.has('zona') && p.has('parada') && !p.has('vista')) {
    p.delete('zona')
    implicitDistrict.set('?'+p, card)
  }
}
const regional = cards.get('')
export function pickCard(url) {
  const p = new URL(url).searchParams
  for (const key of ['lugar','zona','parada','vista']) {
    if (p.getAll(key).length > 1) return regional
    if (key !== 'vista' && p.has(key) && !/^[a-z0-9-]{1,80}$/.test(p.get(key))) return regional
  }
  if (!p.has('lugar') && !p.has('zona') && !p.has('parada')) return regional
  const q = new URLSearchParams({lugar:p.get('lugar') ?? 'tijuana'})
  for (const key of ['zona','parada']) if (p.has(key)) q.set(key,p.get(key))
  const card = cards.get('?'+q) ?? implicitDistrict.get('?'+q)
  if (!card) return regional
  if (p.get('vista') === 'region') {
    // The original regional illustration covers Baja California only.
    const city=p.get('lugar')
    return city==='teocaltiche'||city==='nochistlan' ? cards.get('?lugar='+city) : regional
  }
  // Camera, renderer, tracking and version parameters never create new cards.
  const normalized = new URL(card.url).searchParams
  // The viewer explicitly returns from history to the current site in forced 2D.
  if (p.get('vista') === 'historia' && p.get('motor') !== '2d') {
    normalized.set('vista','historia')
    return cards.get('?'+normalized) ?? card
  }
  if (p.get('vista') === 'paseo' && normalized.get('zona') === 'playas') {
    normalized.set('parada','malecon')
    return cards.get('?'+normalized) ?? card
  }
  return card
}

const escape = value => value.replaceAll('&','&amp;').replaceAll('"','&quot;')
  .replaceAll('<','&lt;').replaceAll('>','&gt;')

export function htmlFor(html,url) {
  const c = pickCard(url)
  const end = html.indexOf('</head>')
  if (c === regional || end < 0) return html
  const fields = new Map([
    ['description',c.desc], ['og:url',c.url],
    ['og:image:type',c.image.endsWith('.png') ? 'image/png' : 'image/jpeg']
  ])
  for (const prefix of ['og:', 'twitter:']) {
    fields.set(prefix+'title',c.title)
    fields.set(prefix+'description',c.desc)
    fields.set(prefix+'image',c.image)
    fields.set(prefix+'image:alt',c.alt)
  }
  const schema = JSON.stringify({
    '@context':'https://schema.org', '@type':'WebPage', name:c.title, url:c.url,
    description:c.desc, inLanguage:'es-MX', image:c.image,
    isPartOf:{'@type':'WebSite',name:'Atlas en relieve 3D',url:root}
  }).replaceAll('<','\\u003c').replaceAll('>','\\u003e').replaceAll('&','\\u0026')
  const head = html.slice(0,end)
    .replace(/<title>[^<]*<\/title>/,()=>'<title>'+escape(c.title)+'</title>')
    .replace(/<link rel="canonical" href="[^"]*">/,()=>'<link rel="canonical" href="'+escape(c.url)+'">')
    .replace(/(<meta (?:property|name)="([^"]+)" content=")[^"]*">/g,
      (tag,start,key)=>fields.has(key) ? start+escape(fields.get(key))+'">' : tag)
    .replace(/<script type="application\/ld\+json">[^<]*<\/script>/,
      ()=>'<script type="application/ld+json">'+schema+'</script>')
  return head+html.slice(end)
}

export default {
  async fetch(request,env) {
    const url = new URL(request.url)
    if (!['/','/index.html'].includes(url.pathname) || !['GET','HEAD'].includes(request.method)) {
      return env.ASSETS.fetch(request)
    }
    const response = await env.ASSETS.fetch(new Request(new URL('/',url),{method:'GET'}))
    if (!response.ok) return response
    const headers = new Headers(response.headers)
    for (const name of ['content-length','content-encoding','etag','last-modified']) headers.delete(name)
    headers.set('cache-control','no-store')
    const body = htmlFor(await response.text(),url)
    return new Response(request.method==='HEAD'?null:body,{status:response.status,headers})
  }
}
