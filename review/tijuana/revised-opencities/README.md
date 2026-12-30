# Tijuana en OpenCities · revisión de geometría

[Descargar el parche](../../../contributions/opencities/tijuana-refinements.patch.gz) · [Ver los cambios y sus huellas SHA-256](../../../contributions/opencities/tijuana-refinements.patch.gz.json) · [Comparar con el visor del atlas](../README.md)

**En espera.** Otro colaborador abrió [la solicitud #1291](https://github.com/william-wei-zhu/opencities/issues/1291) para Tijuana. Esta revisión se mantiene en el repositorio independiente. Si se integra su ciudad, conviene comparar los modelos y acordar mejoras puntuales después de revisar el resultado con el responsable del atlas.

## Qué cambió

En la [comparación con las huellas originales](../../alignment/tijuana-ajustes.svg) se aprecia el ajuste de los cuatro apoyos curvos de la Torre de Agua Caliente y de tres edificios laterales del estadio. El modelo también sigue la curva de la grada este. La revisión conserva los 22 archivos de la ciudad y cambia el contenido de 12. Cuatro de ellos contienen geometría de detalle, en dos niveles por monumento. Los demás actualizan metadatos, referencias y datos de la escena.

Las cinco fichas enlazan al [código de los modelos](https://github.com/chekos/baja-california-3d/blob/5e82310c990ddfd53638c0f4e93708fc92f4a16e/models/tijuana.mjs) que usa la [revisión del atlas](https://github.com/chekos/baja-california-3d/tree/1b7cf19a7caaabf9c0b4712fd3b295e173f21d89). El exportador verifica siete archivos de entrada. Las alturas de los modelos son aproximadas, salvo los 89.9 m publicados por CTBUH para [una torre](https://www.skyscrapercenter.com/building/grand-hotel-tijuana/49076) y [la otra](https://www.skyscrapercenter.com/building/torres-de-aguacaliente/49075). La fuente de OSM conserva sus etiquetas de 110 m.

## Recorrido en el motor de OpenCities

Las [cinco vistas](engine.json) se capturaron con Chromium y SwiftShader a 780 × 540 px. El motor cargó los cinco archivos de detalle. En el CECUT, el centro del volumen envolvente se separa 37.99 m del ancla de La Bola porque el museo se extiende hacia el este. La [planta del conjunto](../../alignment/cecut.svg) permite comprobarlo.

![La Bola al frente de los volúmenes del museo, con El Cubo a la derecha y el río al fondo](opencities-cecut.jpg)

[2 · Casa de la Cultura](opencities-casa-de-la-cultura.jpg)

![Torre de Agua Caliente con apoyos curvos, balcones y cubiertas de teja](opencities-torre-agua-caliente.jpg)

[4 · Las Torres de Agua Caliente](opencities-las-torres.jpg)

![Estadio Caliente con las tribunas, el costado este curvo y los edificios exteriores](opencities-estadio-caliente.jpg)

Mapa de [OpenCities](https://opencities.dev), © [colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright). Datos bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Relieve de Mapzen Terrain Tiles vía AWS, fuente INEGI, Relieve continental, 2016. [Créditos del motor y texturas de ambientCG bajo CC0](https://github.com/william-wei-zhu/opencities/blob/1fa64e24ff311b095699b372ec57b5050f212b74/ATTRIBUTION.md) · [Licencias del atlas](../../../NOTICES.md).

## Límites de la prueba

- El [constructor](opencities.json) retuvo 29 870 edificios y 2 938 árboles cartografiados. Sus reglas también añaden árboles y estiman plantas. Calculó 1 259 540 bytes de apertura y 56 565 722 bytes de geometría.
- Las [tres mediciones locales de SIZES](repeat.json) usaron Chromium con renderizado por software, 390 × 844 px, DPR 2 y CPU ralentizada 4 veces. En 3 de 3 el visor abrió dentro del objetivo de 2 000 ms. En 1 de 3 la pausa máxima quedó dentro del límite de 200 ms. La [primera muestra](speed.json) registró 0.96 MB de datos para abrir, 60 MB de geometría, 0.82 millones de triángulos y 29 llamadas de dibujo. El constructor y el navegador miden etapas y recursos distintos.

| Ejecución | Primera vista | Carga completa | Mayor pausa | Memoria de página |
| --- | ---: | ---: | ---: | ---: |
| 1 | 1 260 ms | 3 908 ms | 197 ms | 56 MB |
| 2 | 1 872 ms | 5 778 ms | 373 ms | 33 MB |
| 3 | 1 482 ms | 5 083 ms | 209 ms | 24 MB |

- Una prueba preliminar con la misma geometría, referencias anteriores y otros procesos activos llegó a 7 995 ms de pausa. La variación y los [ensayos anteriores](../../collection/native.md) justifican repetir las pruebas en teléfonos reales. Las mediciones de esta página son del motor externo. El [arranque del visor propio](../../collection/startup.md) se mide por separado.
- Los [cuatro parches](patches.json) se aplicaron juntos sobre [la segunda revisión](https://github.com/william-wei-zhu/opencities/tree/d01d83dd73e8633dc8fde42636179773376f1bde). Coincidieron las 88 rutas. Cada ciudad pasó las comprobaciones de lugar y de solapamiento. Se conservaron los otros tres parches originales.
- Sigue pendiente la validación completa de `npm run ready`. El [ensayo anterior en Linux](../compatibility.md) agotó el tiempo previsto y la copia parcial carecía de recursos de prueba. No se incluyen avatares alojados por terceros. Tampoco se validó la insignia del sitio.

[Cómo reproducir el parche y las pruebas](../../../contributions/opencities/README.md#revised-tijuana-candidate)
