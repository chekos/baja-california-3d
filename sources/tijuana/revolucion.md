# Avenida Revolución · Zona Centro, Tijuana

El tramo va de la Calle Primera a Miguel Hidalgo, frente a la manzana de El Foro. Mide unos **925 m** en la proyección del atlas. Sigue ocho vías de la misma avenida, en orden norte–sur, por la calzada occidental donde se divide. En cada cruce se conserva el nodo compartido con la calle transversal. Sólo [w361686015](https://www.openstreetmap.org/way/361686015) figura como peatonal en esta selección, desde Salvador Díaz Mirón hasta Hermenegildo Galeana (unos 358 m). Es una lectura del mapa en la fecha del extracto. Las condiciones de paso pueden cambiar.

## Cómo replicar el recorte

```sh
python3 pipeline/revolucion.py .cache/baja.osm.pbf
sha256sum sources/tijuana/revolucion.geojson
```

La receta comprueba el SHA-256 de [la fuente](../../pipeline/versions.json), une por identidad de nodo, recorta los extremos y descarta los campos de contacto. Los 25 controles conservan ID, versión, coordenadas WGS84 y atributos pertinentes. El resultado debe dar `fc9dc8f8071ffc9c1a1e33195a8dc01a108856c6b7ebc38a3c4dd87ea0f9e803`. Datos derivados de © [colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL 1.0, extracto de OpenStreetMap France del 23 de diciembre de 2026. Las líneas, plantas y puntos mantienen esta atribución independientemente del código MIT.

## Evidencia por sitio

* **Arco Monumental**. [El Cabildo](<https://www.tijuana.gob.mx/dependencias/Cabildo/pdf/actas/ACTA-78.pdf#page=35>) sitúa el Reloj del Arco en Primera y Revolución. [n4414025210](https://www.openstreetmap.org/node/4414025210) está unos 3 m al sur del cruce. [Carlos Francisco Parra](<https://www.nomadicborder.com/la-historia-detraacutes-del-hito-el-arco-y-reloj-monumental-de-tijuana.html>) y [San Diego Red](<https://www.sandiegored.com/noticia/reloj-monumental-de-tijuana-historia-y-legado-del-icono-urbano-que-transformo-la-avenida-revolucion/>) describen el monumento. Los 60 m de altura y 33.5 m de longitud son cifras publicadas en fuentes secundarias. La separación entre apoyos, la curva, las uniones, la pantalla y los cables se interpretan con fines ilustrativos.
* **Pasaje Rodríguez**. [Visit La Revu](<https://visitlarevu.com/experiencias/Pasajes/37/Pasaje-Rodriguez>) y [Design Week](<https://2021.sddesignweek.org/es/2021/programs/design-article/salvando-a-los-pasajes-historia-tijuanense/>) ubican y describen el acceso entre Tercera y Cuarta. El ramal [w545606516](https://www.openstreetmap.org/way/545606516) comparte un nodo con la avenida y sale hacia el oeste. El umbral se sitúa a lo largo de ese ramal. Las plantas [sur](https://www.openstreetmap.org/way/707049853) y [norte](https://www.openstreetmap.org/way/971768373) delimitan la embocadura. Las extrusiones de 5.4 y 5.8 m son ilustrativas. No se dispone de un levantamiento de la puerta ni de los locales.
* **Caesar’s**. El [hotel](<https://hotelcaesars.com.mx/contactenos/>) indica 1079 y esquina con Quinta. El [restaurante](<https://tijuanacaesars.com/contacto/>) indica 8190. Se usan [la planta del hotel](https://www.openstreetmap.org/way/707049891) y [el punto del restaurante](https://www.openstreetmap.org/node/5011197699) junto a la fachada este, sin geocodificar esos números. El dato de altura 9.4 m procede de una etiqueta OSM sin verificación topográfica. [Historia del restaurante](<https://tijuanacaesars.com/historia/>).
* **El Foro · antiguo Palacio Jai Alai**. El [Sistema de Información Cultural](<https://sic.gob.mx/ficha.php?disciplina=&table=auditorio&table_id=1026>) y [w475597256](https://www.openstreetmap.org/way/475597256) coinciden en Revolución 1500. [El recinto](<https://www.elforojaialai.com/>) describe su origen como frontón. El frente mira al oeste, hacia [el jardín](https://www.openstreetmap.org/way/545327488) y [el monumento](https://www.openstreetmap.org/node/9546320105). Las elevaciones y los detalles de fachada son aproximaciones.

## Referencias visuales consultadas el 30 de diciembre de 2026

* WendyAvilesR, [Arcos de Tijuana 04](<https://commons.wikimedia.org/wiki/File:Arcos_de_Tijuana_04.jpg>) y [05](<https://commons.wikimedia.org/wiki/File:Arcos_de_Tijuana_05.jpg>), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Perfil y arriostramiento.
* Orlando Reynoso Orozco, [Fachada del hotel Caesar’s](<https://commons.wikimedia.org/wiki/File:Fachada_del_hotel_Caesar%E2%80%99s_Hotel_en_Tijuana.jpg>), [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Pares de ventanas, marquesina y pretil.
* Chiko elektriko, [Jai Alai Tijuana](<https://commons.wikimedia.org/wiki/File:Jai_Alai_Tijuana.jpg>), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Acceso triple, pilastras y vanos con arco.

Las referencias permiten reconocer relaciones y rasgos generales. El atlas no redistribuye fotos, marcas, anuncios, interiores ni texturas de terceros.

El tratamiento del pavimento, las luminarias, los maceteros, la rotulación y las subdivisiones de fachada son recursos de la maqueta. No se han inventariado carriles, acabados ni mobiliario. El eje y los árboles del mapa conservan sus posiciones cartográficas.
