# Apertura del atlas en un teléfono emulado

Al abrir la copia local con los cinco recorridos, el punto rojo del mapa pequeño ya sigue la ubicación de cada parada. En siete puntos cercanos al borde, el recorte anterior desplazaba el punto hacia el centro sin mover el fondo. Ahora el mapa y el punto se desplazan juntos. El mapa pequeño conserva caminos, costa, áreas verdes, cuerpos de agua y relieve regional. Las huellas y los árboles aparecen en el mapa 2D completo, que el visor prepara al abrirlo.

## Tiempos de apertura

Comparamos la [primera colección](https://github.com/chekos/baja-california-3d/tree/0cd8301983380bdc3af1bb14b3cc451f9b761e17) con el ajuste del visor. Los datos, las cámaras y los modelos son los mismos. Cada par de columnas muestra la mediana anterior y la nueva en milisegundos. Una cifra menor indica menos tiempo.

| Zona | Primer dibujo | Geometría base | Tarea más larga | Vista estable |
| --- | ---: | ---: | ---: | ---: |
| Tijuana | 3 625 → 3 600,5 | 5 161,5 → 5 406,5 | 1 531,5 → 892,5 | 6 716 → 5 723 |
| Mexicali | 3 201 → 3 261 | 4 178,5 → 4 218,5 | 1 359 → 961,5 | 5 558 → 4 534 |
| Ensenada | 2 822 → 2 754,5 | 3 499,5 → 3 379 | 834 → 762,5 | 4 170 → 3 508,5 |
| Playas de Rosarito | 2 476 → 2 372 | 2 854,5 → 2 702 | 482,5 → 444,5 | 3 337,5 → 2 814,5 |
| Valle de Guadalupe | 2 511 → 2 404 | 2 792,5 → 2 661 | 874,5 → 698,5 | 3 122,5 → 2 745 |

La vista quedó estable antes en los veinte pares de aperturas. En Tijuana y Mexicali, la preparación de la geometría base tardó más en la mediana. La tarea más larga sigue por encima de 400 ms en las cinco zonas. Estos resultados justifican seguir midiendo pausas en equipos reales.

**Cómo leer las columnas**

- El primer dibujo mide el primer envío de la escena a WebGL.
- La geometría base incluye la creación de las mallas del área. El mapa pequeño puede terminar después.
- La tarea más larga es el máximo de las tareas prolongadas del hilo principal que comenzaron antes o durante la preparación de la base. Una tarea puede terminar después de esa marca.
- La vista estable exige la primera parada cargada con detalle, la cámara en reposo y dos cuadros de animación adicionales. Incluye la espera de Playwright hasta realizar la lectura.

## Condiciones y controles

El [registro de las 40 aperturas](startup.json) incluye las dos huellas SHA-256. El navegador fue Chromium 158 con SwiftShader, sin red, movimiento reducido y CPU ralentizada cuatro veces. La ventana mide 390 × 844 píxeles CSS con densidad 2. Tras dos aperturas de calentamiento en Tijuana, hicimos cuatro rondas, con un contexto nuevo para cada archivo y orden alternado por zona y ronda. El navegador y las cachés del sistema se compartieron. Los resultados miden archivos locales en esa máquina. No se midió una descarga móvil ni un teléfono físico. El calentamiento de la segunda versión también comprobó el lector alternativo para navegadores sin `Uint8Array.fromBase64`.

El nuevo trazado agrupa los contornos lejanos de edificios con altura. La [comparación de 80 capas](render-check.json) recorre los dos tamaños de vista general con y sin clasificación, dos mapas planos y dos acercamientos por parada. Los canales alfa coinciden en todos los píxeles. Los 50 acercamientos y los 10 mapas planos coinciden también en color. En Tijuana y Mexicali cambian algunos bordes suavizados de las vistas generales, con una diferencia máxima de 8 sobre 255 por canal. Las demás zonas coinciden en cada píxel.

Para repetir la comparación, sigue las [instrucciones de prueba](../../docs/collection.md). El [informe de la colección](README.md) contiene pruebas de la versión servida por HTTP local en condiciones diferentes.
