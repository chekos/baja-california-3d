# Apertura del atlas en un teléfono emulado

Al abrir la copia local con los cinco recorridos, el punto rojo del mapa pequeño ya sigue la ubicación de cada parada. En siete puntos cercanos al borde, el recorte anterior desplazaba el punto hacia el centro sin mover el fondo. Ahora el mapa y el punto se desplazan juntos. El mapa pequeño conserva caminos, costa, áreas verdes, cuerpos de agua y relieve regional. Las huellas y los árboles aparecen en el mapa 2D completo, que el visor prepara al abrirlo.

## Tiempos de apertura

Comparamos el código del visor de la [primera colección](https://github.com/chekos/baja-california-3d/tree/0cd8301983380bdc3af1bb14b3cc451f9b761e17) con el visor actual. Ambos abren el mismo atlas con las correcciones del estadio y la torre de Tijuana. Los datos, las cámaras y los modelos son idénticos. El [primer ensayo](https://github.com/chekos/baja-california-3d/blob/d55aa73980a63a74f7347a78230139eec2918f4c/review/collection/startup.md) conserva las mediciones anteriores a estas correcciones. Cada par de columnas muestra la mediana anterior y la nueva en milisegundos. Una cifra menor indica menos tiempo.

| Zona | Primer dibujo | Geometría base | Tarea más larga | Vista estable |
| --- | ---: | ---: | ---: | ---: |
| Tijuana | 3 442 → 3 241,5 | 4 796 → 4 645 | 1 600,5 → 766,5 | 6 498,5 → 5 059 |
| Mexicali | 3 110 → 2 865 | 4 067,5 → 3 740 | 1 103 → 853 | 5 247,5 → 3 958 |
| Ensenada | 2 616,5 → 2 571,5 | 3 186,5 → 3 153 | 729 → 676,5 | 3 903 → 3 292,5 |
| Playas de Rosarito | 2 449 → 2 363,5 | 2 738,5 → 2 672 | 468,5 → 410,5 | 3 203,5 → 2 788,5 |
| Valle de Guadalupe | 2 505,5 → 2 362 | 2 748 → 2 644,5 | 688,5 → 566 | 3 091 → 2 721,5 |

El visor actual alcanzó la vista estable antes en 19 de los 20 pares. La excepción fue la segunda ronda del Valle de Guadalupe, que pasó de 2 804 a 2 862 ms. El primer dibujo mejoró en 17 pares, la geometría base en 14 y la tarea más larga en 19. La mediana de la tarea más larga sigue por encima de 400 ms en las cinco zonas. Conviene medir esas pausas en equipos reales.

**Cómo leer las columnas**

- El primer dibujo mide el primer envío de la escena a WebGL.
- La geometría base incluye la creación de las mallas del área. El mapa pequeño puede terminar después.
- La tarea más larga es el máximo de las tareas prolongadas del hilo principal que comenzaron antes o durante la preparación de la base. Una tarea puede terminar después de esa marca.
- La vista estable exige la primera parada cargada con detalle, la cámara en reposo y dos cuadros de animación adicionales. Incluye la espera de Playwright hasta realizar la lectura.

## Condiciones y controles

El [registro de las 40 aperturas](startup.json) identifica con SHA-256 los dos archivos, el original que se usó como referencia y el código de cada visor. Se verificó que todos los bytes fuera del código del visor fueran idénticos. El navegador fue Chromium 158 con SwiftShader, sin red, movimiento reducido y CPU ralentizada cuatro veces. La ventana mide 390 × 844 píxeles CSS con densidad 2. Tras dos aperturas de calentamiento en Tijuana, hicimos cuatro rondas, con un contexto nuevo para cada archivo y orden alternado por zona y ronda. El navegador y las cachés del sistema se compartieron. Los resultados miden archivos locales en esa máquina. No se midió una descarga móvil ni un teléfono físico. El calentamiento de la segunda versión también comprobó el lector alternativo para navegadores sin `Uint8Array.fromBase64`.

El nuevo trazado agrupa los contornos lejanos de edificios con altura. La [comparación de 80 capas](render-check.json) recorre los dos tamaños de vista general con y sin clasificación, dos mapas planos y dos acercamientos por parada. Los canales alfa coinciden en todos los píxeles. Los 50 acercamientos y los 10 mapas planos coinciden también en color. En Tijuana y Mexicali cambian algunos bordes suavizados de las vistas generales, con una diferencia máxima de 8 sobre 255 por canal. Las demás zonas coinciden en cada píxel.

Para repetir la comparación, sigue las [instrucciones de prueba](../../docs/collection.md). El [informe de la colección](README.md) contiene pruebas de la versión servida por HTTP local en condiciones diferentes.
