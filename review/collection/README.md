# Cinco recorridos por el norte de Baja California

[Guía visual para teléfono · PDF de 4 MB](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/collection/guia-visual.pdf) · [Paradas en GeoJSON](paradas.geojson) · [Abrir el visor en local](../../README.md#abrir-en-local)

[![Mapa del norte con las cinco zonas y un perfil de elevación](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/collection/desktop-region.jpg)](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/collection/phone-region.jpg)

## De la frontera a los valles

1. **[Tijuana](../tijuana/README.md)**. Compara [la vista desde la plaza](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/tijuana/phone-cecut-ground.jpg) con [la vista elevada](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/tijuana/desktop-cecut.jpg) para ubicar la escalinata, las fuentes, el Domo IMAX y El Cubo.
2. **[Mexicali](../mexicali/README.md)**. Busca los aleros del [Umbral de La Chinesca](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/mexicali/phone-arco-ground.jpg). El mapa de relieve muestra la llanura y el trazo de los canales.
3. **[Ensenada](../ensenada/README.md)**. Desde [Ventana al Mar](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/ensenada/desktop-asta.jpg), ubica el puerto con respecto a la ciudad.
4. **[Playas de Rosarito](../playas-de-rosarito/README.md)**. La franja urbana sigue la costa. Las [notas del hotel y el parque](../playas-de-rosarito/README.md#recorrido) explican las fechas de referencia y los cambios pendientes de confirmar.
5. **[Valle de Guadalupe](../valle-de-guadalupe/README.md)**. Elige un viñedo en el mapa para abrir su ficha de OSM. Compara los [poblados](../valle-de-guadalupe/region.svg) con la interpretación del [sector de 2018](../../sources/valle-de-guadalupe/README.md).

En el visor, elige **Mapa regional** y desplaza el control de latitud para trazar un corte de oeste a este. Los huecos separan zonas sin muestra. Los puntos rojos abren cada recorrido. Consulta la [malla del norte](../../sources/norte/README.md) para interpretar la cobertura de 204 × 128 km.

## Datos y escala

Las cinco ventanas reúnen 25 modelos originales, cada uno con dos niveles de detalle. La capa base incluye 100 030 huellas, 21 159 tramos viales y 3 203 árboles cartografiados. Las zonas de estudio cubren solo una parte del estado.

| Zona | Lado de la ventana | Huellas | Sin altura | Mapa y cinco siluetas | Con el primer modelo detallado |
| --- | ---: | ---: | ---: | ---: | ---: |
| Tijuana | 6.4 km | 29 988 | 1 350 | 1.86 MB | 2.09 MB |
| Mexicali | 6.2 km | 26 391 | 11 644 | 1.35 MB | 1.63 MB |
| Ensenada | 6.8 km | 26 518 | 13 127 | 1.27 MB | 1.40 MB |
| Playas de Rosarito | 6.9 km | 11 472 | 6 488 | 0.68 MB | 0.91 MB |
| Valle de Guadalupe | 29.6 km | 5 661 | 2 100 | 0.73 MB | 0.80 MB |

De las 100 030 huellas, 526 tienen una etiqueta de altura en OSM, 611 una estimación por pisos, 27 933 un valor de la importación municipal de Tijuana y 36 251 una estimación del modelo de Google Research de 2023. Las 34 709 restantes se conservan planas. En las maquetas, las únicas alturas publicadas que hemos validado corresponden a [Las Torres](../tijuana/README.md#4-las-torres-de-agua-caliente) y al [asta de Ventana al Mar](../ensenada/README.md#3-asta-de-ventana-al-mar).

Para trabajar con los datos, sigue la [guía de capas SIG y modelos](../../docs/exchange.md). El [inventario](exchange.json) permite revisar cobertura, fuentes y cambios de geometría. La [verificación con GDAL](gis.json) compara los archivos de salida con los datos de entrada.

## Pruebas del visor

Una apertura en frío por zona y tamaño con Chromium 158, SwiftShader, servidor local, sin limitación artificial de red ni CPU y escala de píxel 1. El tamaño inicial incluye los cuerpos de las respuestas que recibió el navegador. El archivo sin conexión incluye las cinco zonas y ocupa 14 677 340 bytes.

**Teléfono emulado de 390 × 844**

| Zona | MB iniciales | Dibujo ms | Escena ms | Tarea ms | Triángulos | Llamadas | JS MB | Geometría MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Tijuana | 2.98 | 601 | 883 | 154 | 237 822 | 71 | 60.93 | 41.49 |
| Mexicali | 2.52 | 497 | 649 | 205 | 182 827 | 40 | 37.54 | 22.51 |
| Ensenada | 2.29 | 454 | 575 | 194 | 142 629 | 61 | 30.78 | 15.87 |
| Playas de Rosarito | 1.81 | 328 | 369 | 130 | 154 138 | 46 | 22.98 | 11.19 |
| Valle de Guadalupe | 1.69 | 352 | 428 | 165 | 387 848 | 47 | 26.53 | 14.83 |

**Escritorio de 1360 × 860**

| Zona | MB iniciales | Dibujo ms | Escena ms | Tarea ms | Triángulos | Llamadas | JS MB | Geometría MB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Tijuana | 2.98 | 1378 | 2885 | 601 | 248 910 | 73 | 60.91 | 41.49 |
| Mexicali | 2.52 | 985 | 2262 | 481 | 187 302 | 46 | 37.53 | 22.51 |
| Ensenada | 2.29 | 734 | 858 | 393 | 148 540 | 63 | 30.76 | 15.87 |
| Playas de Rosarito | 1.81 | 702 | 782 | 328 | 154 138 | 46 | 23.06 | 11.19 |
| Valle de Guadalupe | 1.69 | 1130 | 4168 | 761 | 387 848 | 42 | 26.49 | 14.83 |

El primer dibujo mide el envío a WebGL. La columna de escena mide la preparación de la geometría base. La tarea indica el periodo más largo de trabajo continuo del hilo principal durante la apertura. Las demás columnas muestran máximos de las cinco paradas. La memoria de JavaScript se leyó tras solicitar recolección de basura y puede incluir los búferes de geometría. Evita sumarlas. Faltan las texturas, la memoria del controlador y el resto del proceso.

En la prueba de teléfono, la tarea más larga superó 200 ms en Mexicali. En computadora lo hizo en las cinco zonas. Conviene repetir estas mediciones con aceleración gráfica. Las cifras locales no predicen el rendimiento de un teléfono físico ni el tiempo de descarga por red celular.

- [Pruebas de los cinco recorridos](browser.json) con WebGL, mapa 2D, navegación por teclado y las 25 paradas animadas sin red. Axe comprobó recorrido, alturas y créditos con reglas automáticas WCAG 2.1 A y AA. Falta una evaluación manual con tecnología de asistencia.
- [Las 25 maquetas en planta](../alignment/README.md) y [dos correcciones en Tijuana](https://github.com/chekos/baja-california-3d/blob/3a3b5fefaec5d1a84111ee36f262c023cfc80afc/review/alignment/tijuana-ajustes.svg).
- [Apertura del archivo sin conexión](startup.md) con cuatro pares de pruebas por zona, CPU ralentizada, dos densidades de textura y controles de posición del mapa pequeño.
- [Controles de teclado y pérdida de WebGL](resilience.json) con el mapa 2D activo después de perder el contexto 3D.
- [Cien toques de prueba](layouts.json) sobre los 25 marcadores en cuatro tamaños, incluidos orientación horizontal y 320 × 568.
- [Perfil de elevación](profile.json) y [guía visual](guide.json) con los identificadores de las capturas, los 30 destinos cartográficos y las sumas de verificación.
- [Reproducir las pruebas](../../docs/collection.md) y [consultar las ramas de trabajo](checkpoints.json).

## Contribuciones en preparación

[OpenCities](../../contributions/opencities/README.md) tiene cuatro propuestas locales con controles independientes. La [prueba de rendimiento](native.md) muestra los límites todavía pendientes. La región del Valle de Guadalupe no se presentó como ciudad. En [México 3D](../../contributions/mexico-3d) falta una URL de destino autorizada para los cinco registros. Ninguna propuesta se ha enviado.

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · ODbL 1.0. Relieve de Mapzen, INEGI, USGS y NOAA. Datos complementarios de Microsoft y Google Research. Contains modified Copernicus Sentinel data (2023). [Fuentes y licencias](../../NOTICES.md).
