# Norte de Baja California

![Las cinco ventanas de estudio, el relieve y la frontera](norte.svg)

La ventana de 204 × 128 km permite comparar los cuatro recortes urbanos con el estudio regional del Valle de Guadalupe. Los puntos rojos indican los centros de los recortes. El trazo oscuro muestra su extensión, con el ajuste a la frontera en Tijuana y Mexicali. La línea discontinua sigue el límite internacional en el extracto estatal. La zona rayada queda fuera del análisis. Los poblados señalados con puntos verde oscuro sirven como referencias de ubicación.

El mapa muestra carreteras y ríos seleccionados según la cobertura de OpenStreetMap. Se omiten tramos cortos a esta escala. La posición de los ríos incluye cauces estacionales. El color y el sombreado representan el relieve. El archivo [norte.bin](norte.bin) contiene la malla consultable. No se ha interpretado el tono de las sombras como altura.

## Lectura de datos

- El [manifiesto](manifest.json) fija los insumos, el orden de los píxeles, las dimensiones, las huellas digitales y el valor de ausencia de datos. Se usa gzip con enteros con signo de 16 bits en orden de menor a mayor significación.
- Se registra una elevación en metros enteros por centro de celda, con referencia a EGM96. El intervalo nominal es de 250 m en una proyección local equirectangular con latitud de referencia de 32.19° N. La primera fila queda al norte. Las alturas proceden de interpolación bilineal de seis teselas Skadi. El perfil es una muestra a escala regional y puede omitir detalles del terreno.
- El valor −32768 marca el Pacífico y el margen fuera de cobertura. Las islas que alcanzan el centro de una celda conservan sus valores. Las altitudes negativas en tierra son válidas.
- Se conserva la malla de muestras sin iluminación. La representación en SVG aplica un sombreado de referencia desde el noroeste y simplifica las líneas. Para volver a comprobarla, ejecuta `.venv/bin/python pipeline/north.py` con los archivos fuente que figuran en [versions.json](../../pipeline/versions.json). La descarga original de OSM cambia con el tiempo. La compilación habitual solo usa los archivos de esta carpeta.

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · ODbL 1.0. Mapzen Terrain Tiles, INEGI Relieve continental 2016, USGS y NOAA. [Fuentes y condiciones de uso](../../NOTICES.md).
