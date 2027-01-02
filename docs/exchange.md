# Capas para SIG y juegos

Las [25 paradas en GeoJSON](../review/collection/paradas.geojson) se pueden abrir directamente en QGIS. El campo `uid` une la ficha con el modelo. La primera parada es `tijuana/cecut`. Cada centro es un anclaje de la maqueta y puede diferir del centroide de la huella.

## Crear las capas

Instala las [dependencias del proyecto](pipeline.md#reproduce) y ejecuta en la raíz

```sh
npm run data
.venv/bin/python pipeline/exchange.py
```

El resultado en `work/geojson/` incluye diez colecciones RFC 7946, las 50 mallas GLB, fuentes, licencias y el registro de reparaciones. Se genera con los datos versionados. Cada archivo de `data/<zona>/` se coteja con el recibo de la zona. Los modelos se resuelven desde la raíz de esa carpeta de intercambio siguiendo los campos `lod0` y `lod1` de cada parada. Las coordenadas de los puntos se dan en orden longitud, latitud (WGS84), sin componente vertical.

Para generar un GeoPackage con índices espaciales y cinco GeoTIFF, utiliza Python con NumPy y los módulos `osgeo` de GDAL. La prueba registrada usó GDAL 3.10.3. Este paso es opcional.

```sh
/usr/bin/python3 tests/exchange_gdal.py
/usr/bin/python3 pipeline/gis.py
```

Abre `work/geojson/baja-california-3d.gpkg` y el archivo `.tif` de la zona. Para recorrer Tijuana, filtra las capas con `"area_id" = 'tijuana'` y encuadra la capa `ventanas`. Usa `paradas` encima de `huellas` y `vialidades`. Para una visualización de alturas, distingue las categorías de `height_method`. Conserva los valores nulos al calcular promedios.

| Capa | Contenido | Alcance |
| --- | --- | --- |
| paradas | 25 puntos | Orden local, distrito, modelo y referencia. Solo dos alturas publicadas. |
| ventanas | 5 polígonos | Recortes del atlas. Tijuana y Mexicali siguen la frontera al norte. Las ventanas costeras incluyen mar. |
| huellas | 100 030 huellas de la capa base | Excluye las sustituidas por maquetas. Los edificios sin dato de altura conservan `null`. |
| vialidades | 21 159 tramos | `osm_id` identifica la vía y `part` el fragmento dentro de la ventana. Doce vías se dividieron en dos. |
| arboles | 3 203 nodos | Solo los árboles individuales cartografiados que usa el visor. |
| cauces | 195 vías | Ríos, arroyos, canales y drenajes. El campo `intermittent` conserva la etiqueta original si existe. |
| parcelas | 525 polígonos | 505 viñedos y 17 huertas en el Valle. Otras tres huertas en Ensenada. |
| mar | 3 superficies | Máscaras costeras recortadas para Ensenada y Playas de Rosarito. |
| sector-2018 | 1 polígono | Interpretación de la [tabla de 2018](../sources/valle-de-guadalupe/README.md). Carece de validez jurídica. |
| localidades | 6 puntos | Cinco poblados dentro del sector y San José de la Zorra como contexto. |

Las áreas son ventanas de estudio. Algunos edificios, parcelas y cauces se conservan completos y rebasan el borde. Recorta al perímetro elegido antes de sumar superficies y usa una proyección métrica apropiada. La capa de parcelas recoge los usos de suelo indicados en OSM. No representa propiedad, producción de vino ni límites catastrales.

## Revisar un resultado

Consulta de ejemplo en el administrador de bases de datos de QGIS o en SQLite

```sql
SELECT area_id, count(*) AS huellas, count(height_m) AS con_altura,
       sum(geometry_repaired) AS reparadas
FROM huellas
GROUP BY area_id
```

En Tijuana hay 29 988 huellas, 28 638 con algún valor de altura y 102 con geometría reparada. En Ensenada se reparó una. La columna `height_method` distingue los valores de OSM (`tag`), la importación municipal por niveles de Tijuana (`municipal`), el cálculo a partir de pisos (`levels`), la estimación de 2023 (`ml`) y los faltantes (`unknown`). Ningún dato de la capa base se certifica como medición. Las dos alturas publicadas se encuentran en `paradas.published_m` con su propio enlace `height_source`.

Las 103 reparaciones se aplican únicamente a la exportación. GEOS separa caras de los anillos autointersecados en la malla de medio metro. El archivo `repairs.json` conserva el identificador, las coordenadas originales, el motivo, el número de caras y los restos de dimensión inferior en 57 casos. No se inventan polígonos de reemplazo. Si desaparece toda la superficie, el proceso se detiene. En GeoJSON quedan 99 991 polígonos y 39 multipolígonos. El GeoPackage almacena todos en una columna MultiPolygon y conserva cada identificador.

Los GeoTIFF usan el relieve original remuestreado del atlas en metros, con la primera fila al norte, un margen del 5 % y los extremos en los centros de píxel. La superficie costera del visor se ajusta al nivel del mar. Los GeoTIFF conservan las muestras previas a ese ajuste, incluso valores negativos. No son cartas de navegación ni batimetría. La malla de cada GLB tiene el eje Y hacia arriba y la base a cero. En el visor, X apunta al este y Z al sur. Al montar una escena propia, coloca cada anclaje sobre su terreno y aplica solo una de las dos mallas de detalle.

## Verificación y créditos

- El [inventario de intercambio](../review/collection/exchange.json) incluye las sumas SHA-256, las extensiones reales y los recuentos. El [control con GDAL](../review/collection/gis.json) registra 125 152 entidades y 368 467 muestras.
- La verificación vuelve a leer geometrías, atributos, alturas, puntos de anclaje, mallas y todas las celdas. Compara el contenido y las posiciones de los píxeles. Los metadatos de fecha internos de un contenedor pueden variar.
- Para actualizar los recibos después de revisar un cambio de datos, añade `--record` a cada comando de exportación en el mismo orden. Ejecuta `npm test`, `.venv/bin/python -m unittest discover tests` y las pruebas de GDAL antes de integrar el cambio.
- Al redistribuir, conserva [los avisos](../NOTICES.md), los recibos y [la licencia de Microsoft](../licenses/CDLA-Permissive-2.0.txt). La base combinada se comparte bajo ODbL 1.0. Los modelos originales y el código llevan [licencia MIT](../LICENSE). Las referencias visuales siguen en sus sitios de origen.
