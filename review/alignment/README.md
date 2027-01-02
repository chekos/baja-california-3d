# Las 25 maquetas en planta

Compara el volumen que gira en el visor con los contornos usados para situarlo. La cruz marca el punto donde se fija la maqueta al terreno. Abre cada lámina para ver las cinco paradas en el orden del recorrido.

[Tijuana](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/alignment/tijuana.svg) · [Mexicali](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/alignment/mexicali.svg) · [Ensenada](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/alignment/ensenada.svg) · [Playas de Rosarito](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/alignment/playas-de-rosarito.svg) · [Valle de Guadalupe](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/alignment/valle-de-guadalupe.svg)

## El CECUT desde la plaza y desde arriba

[Vista desde los escalones](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/tijuana/phone-cecut-ground.jpg) · [Vista oblicua del conjunto](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/tijuana/desktop-cecut.jpg) · [Fuentes y referencias](../tijuana/README.md)

[![Planta del CECUT con la fuente al oeste del Domo, la sala al norte, el Museo de las Californias al este y El Cubo al sur](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/alignment/cecut.svg)](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/alignment/cecut.svg)

La posición de los edificios se contrastó con el [plano del CECUT](https://www.cecut.gob.mx/pdf/cartelera/febrero_2025.pdf#page=3) y la [memoria de instalaciones](https://www.cecut.gob.mx/oit/pdf/rendicioncuentas_etapa1.pdf#page=75). La lámina usa las superficies de la maqueta y los datos de OpenStreetMap. Los documentos del CECUT solo se consultaron como referencia.

| Elemento de la maqueta | Referencia cartográfica | Separación de los centros de área | Área común sobre la unión |
| --- | --- | ---: | ---: |
| Superficie del Domo | [Cine](https://www.openstreetmap.org/way/32455876) | 0.13 m | 68 % |
| Dos vasos de la fuente | [Sur](https://www.openstreetmap.org/way/546464907) y [norte](https://www.openstreetmap.org/way/546464908) | 0.90 m | 84 % |
| Volumen rojo de El Cubo | [Museo](https://www.openstreetmap.org/way/685729073) | 0.20 m | 97 % |

El área común se divide entre el área cubierta por cualquiera de las dos figuras. El Domo muestra por qué conviene ver los dos datos. El centro coincide casi por completo aunque la esfera de 36 m cabe dentro de una huella de unos 44 m. El borde del edificio puede medir algo distinto de la esfera. Las cifras describen el ajuste al mismo mapa usado para construir la maqueta. No miden precisión topográfica ni confirman alturas.

## Cómo leer los demás planos

- Las tres tintas muestran la maqueta completa, las superficies situadas a partir de 2 m y las que alcanzan al menos el 65 % de la altura de cada modelo. Se incluyen cubiertas, escaleras, vegetación y demás elementos visibles desde arriba.
- Los trazos rojos marcan la referencia principal, edificios y vasos de agua. Las líneas azules discontinuas corresponden a caminos, canchas y otros elementos del entorno. Cada lámina tiene una escala por parada.
- Hay 16 referencias principales de edificio, siete de recinto y dos puntos. En el asta de Ventana al Mar y el Museo Comunitario Ruso solo se puede contrastar la ubicación. Los recintos pueden contener espacios abiertos y varias construcciones.
- Las Torres de Agua Caliente comparten un anclaje en la base, a 31.19 m del contorno de la primera torre. En el Caracol, el centro del rectángulo que contiene la planta queda 0.43 m fuera del polígono en uno de sus entrantes.
- La [primera comparación](https://github.com/chekos/baja-california-3d/blob/d381232c59105216f6b6f1d0dbf2ab1afb4fcf5d/review/alignment/tijuana.svg) mostró un desfase de unos 18 m en los edificios al poniente del Estadio Caliente. Ahora las tres cubiertas laterales siguen sus propias huellas. Cada apoyo de la Torre de Agua Caliente alcanza el centro de su extremo en el mapa. Los perfiles y las alturas siguen siendo aproximaciones.

## Dos ajustes en Tijuana

[![La posición anterior y la nueva de los cuatro apoyos de la torre y de tres cubiertas del estadio](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/alignment/tijuana-ajustes.svg)](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/alignment/tijuana-ajustes.svg)

Antes del ajuste, el centro del extremo de cada apoyo se desviaba entre 0.59 y 3.79 m de su referencia en el mapa. En el estadio, las cubiertas al poniente se desviaban 18.21 y 17.81 m. La cubierta del este se desviaba 2.16 m y sus extremos eran rectos. El error venía de usar el centro de la cancha para colocar edificios medidos desde otro origen.

El [control de ambos niveles de detalle](ajustes.json) mide esas piezas después de leer los ocho GLB, cuatro anteriores y cuatro nuevos. La diferencia restante entre centros es de hasta 0.002 m por redondeo. Es una prueba de la conversión de coordenadas. Las tres cubiertas siguen las mismas huellas de entrada y no hay una medición de campo independiente. El verde claro y el beige del estadio corresponden a la cancha y el recinto de OSM como referencia.

Para repetir la comparación, prepara el [corte anterior](https://github.com/chekos/baja-california-3d/tree/d381232c59105216f6b6f1d0dbf2ab1afb4fcf5d) en otra carpeta, ejecuta allí `npm ci --ignore-scripts` y `npm run build`, y vuelve a esta versión. Con sus modelos ya generados, ejecuta `python3 pipeline/fit_tijuana.py ruta/al/corte/anterior`. Los dos archivos resultantes quedan en `work/alignment/`.

## Datos y reproducción

El [informe](report.json) vincula cada modelo detallado con su SHA-256, el número de triángulos, las referencias utilizadas y la escala. Los [72 objetos en GeoJSON](../../sources/landmark-controls.geojson) son del mismo corte de OSM que los cinco mapas. Se conservan 52 polígonos, 18 líneas y dos puntos. Los bordes de dos cauces y de una parcela de viñedo quedan fuera de las ventanas de detalle. Cada lista `visible` enumera las referencias cuyo trazo entra en el plano.

Tras instalar Node y las [dependencias de Python](../../requirements.txt), ejecuta desde la raíz

```sh
npm ci --ignore-scripts
npm run build
python3 pipeline/alignment.py
python3 -m unittest discover tests
npm test
```

La salida queda en `work/alignment/`. El parámetro `--record` actualiza las seis láminas y el informe en esta carpeta. El proceso lee el GLB de cada parada, comprueba su huella digital y recorta los triángulos a cada altura antes de proyectarlos. En el sistema local del visor, X crece hacia el este y Z hacia el sur. Se usa la latitud central de la zona para escalar las longitudes. Cada unión de polígonos se calcula en una cuadrícula de 1 mm para cerrar juntas numéricas. Los cálculos preceden a la simplificación del dibujo.

Para repetir la extracción del GeoJSON con el PBF de estado original, ejecuta `python3 pipeline/controls.py --pbf ruta/al/archivo.osm.pbf`. El programa exige el [resumen SHA-256 del corte de origen](../../pipeline/versions.json) y escribe en `work/controls/`. El proveedor actualiza su descarga. Se puede reproducir el dibujo sin descargar el PBF gracias al GeoJSON guardado.

Datos cartográficos © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), extracto de [OpenStreetMap France](https://download.openstreetmap.fr/extracts/north-america/mexico/). Código y maquetas originales de chekos bajo [MIT](../../LICENSE). Consulta los [avisos de atribución](../../NOTICES.md) y las fichas de cada lugar.
