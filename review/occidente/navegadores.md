# Comprobar las dos ciudades en navegadores

La [versión de la aplicación](https://github.com/chekos/baja-california-3d/tree/30a61888d25bf379e129554fe201e4ad587ceaef) incluye los 194 archivos cuyo [inventario](../../social/review/web.sha256) tiene SHA-256 `bb89c612dc9555668d6a5b3d72109040ef46892c39b6304764016071839db2c2`. El módulo del Worker tiene SHA-256 `70473d309118dd1eb97d73b19312b8dc250d74e4382c0ae5f5568c9e17c6257c`. La prueba verifica los hashes antes de abrir la escena y sirve la versión preparada en la interfaz local.

## Con aceleración en macOS

Usa una copia limpia de esta revisión con historial hasta el commit anterior del visor. Usa Node 24, npm, Python 3.9 o posterior y una instalación existente de Google Chrome. Si Chrome está en una ruta distinta de la predeterminada, expórtala como `ATLAS_CHROMIUM`. Ejecuta una sola prueba a la vez.

```sh
python3 -B pipeline/occidente_slot.py
```

El [control de tiempo](../../pipeline/occidente_slot.py) comprueba el espacio libre, instala dependencias en la copia de trabajo sin ejecutar scripts de paquetes, compila, crea el paquete de revisión y lanza una instancia de Chrome con perfil temporal. Se reservan hasta 410 s desde el inicio de este comando y hasta 300 s para la prueba del navegador. Utiliza una copia aparte, sin compilaciones anteriores. Un directorio con resultados previos detiene el proceso.

El [recorrido automático](../../pipeline/occidente_gpu.mjs) exige un renderizador Metal real. Se detiene si detecta rasterización por software. Guarda sólo el resumen numérico en `work/slot/hardware.json`. No se inicia sesión ni se contacta con el dominio público. La aplicación carga recursos locales y el navegador de prueba rechaza solicitudes externas.

- La prueba abre los dos destinos a 1,280 × 800 con densidad 1 y a 390 × 844 con densidad 3 y entradas táctiles. La segunda configuración emula un teléfono en el navegador de escritorio.
- Para cada destino y perfil se comprueba que las doce vistas tengan geometría y detalle, que sean distintas y que muestren más de ocho grupos de color. Las muestras de píxeles se analizan en memoria y se descartan. La verificación de diversidad detecta cuadros vacíos o repetidos. La apreciación de semejanza sigue siendo visual.
- Después se comprueban las seis posiciones del deslizador, el cambio de sentido, la vista plana y la carga del relieve en las dos regiones. El extremo de la ruta abierta mira de vuelta hacia el pueblo.
- `firstSubmittedMs` y `readyMs` son marcas internas desde el inicio de la navegación. `firstDetailObservedMs` corresponde al primer detalle observado una vez detenida la cámara. Los tiempos de transición incluyen la acción y el movimiento de cámara deliberado. Los intervalos entre cuadros se muestrean sólo durante las transiciones.
- `initialBodyBytes` suma los cuerpos codificados que comunica Navigation y Resource Timing al iniciar la pausa de cinco segundos. No incluye cabeceras ni compresión adicional de una CDN. `idleGLDraws` cuenta las llamadas de dibujo WebGL2 durante esa pausa. La memoria del montón es una estimación del navegador. La de geometría cuenta búferes de la escena, sin pretender medir toda la RAM del proceso.

## Ensayo de software y segundo motor

En una copia limpia, `python3 -B pipeline/occidente_slot.py --rehearse` selecciona SwiftShader con movimiento reducido y guarda los números en `work/slot/software.json`. Necesita un ejecutable Chromium definido en `ATLAS_CHROMIUM`. Un ensayo de software no satisface la prueba de aceleración.

Para comprobar el paquete preparado con Playwright 1.62.0 y su WebKit instalado, ejecuta `python3 -B pipeline/occidente_webkit.py`. El motor WPE en Linux puede enmascarar el fabricante. Esa cadena no demuestra uso de hardware Apple. Las pruebas de Chromium con el lector de metadatos y los dos perfiles se ejecutan con `python3 -B social/check-browser.py`.

El simulador local lee cada cabecera hasta los dos puntos que separan nombre y valor. La política `img-src` permite que el visor decodifique tanto datos como imágenes temporales en memoria. Las pruebas de ambas regiones esperan al mapa decodificado y al perfil de elevación. La apertura del diálogo por sí sola no verifica el relieve.

## Prueba en la nube del 2 de enero de 2027

Una ejecución de Chromium 158.0.8127.0 con SwiftShader y movimiento reducido tardó 76.9 s para los cuatro perfiles en conjunto. El visor mantuvo doce imágenes distintas por destino y perfil, sin pérdidas de contexto. Playwright Core 1.61.1, Node 24.24.0. SHA-256 del programa de medición `97629898b1517f75cbe177f3f8446e8051d50359836b48e3687f9463dfc7f858`.

| Lugar | Ventana | Cuerpos iniciales | Densidad de dibujo | Llamadas iniciales / máximo | Triángulos máximos | Llamadas durante 5 s en reposo |
| --- | --- | ---: | ---: | --- | ---: | ---: |
| Teocaltiche | 1280 × 800 | 1,489,057 B | 1.0 | 63 / 73 | 110,011 | 0 |
| Nochistlán | 1280 × 800 | 1,632,100 B | 1.0 | 69 / 82 | 122,693 | 0 |
| Teocaltiche | 390 × 844 | 1,489,057 B | 1.7 | 61 / 78 | 108,048 | 0 |
| Nochistlán | 390 × 844 | 1,632,100 B | 1.7 | 67 / 79 | 118,228 | 0 |

Las llamadas iniciales y máximas se leen del último cuadro de cada vista detenida. Las pruebas de clics y movimiento usan perfiles separados. Los máximos pueden variar ligeramente según las proporciones del área visible.

WebKit 26.5 en Linux, con Playwright 1.62, completó las cuatro combinaciones de ciudad y tamaño de la tabla. En cada una se comprobaron las seis paradas en dos ángulos, las fuentes, los controles de distancia y el teclado, la recarga del recorrido, la selección por mapa, el cambio entre regiones y los seis enlaces directos en 2D. Cero errores de página o solicitudes externas. La prueba consulta el estado de la aplicación desde la herramienta del navegador sin modificar el permiso de ejecución de scripts.

En un primer ensayo, el servidor local cortó la política de imágenes después de `data`. El encabezado original permitía URLs temporales y seguía intacto. Se corrigió el lector local, se exigió la coincidencia del valor completo y se verificó el perfil visible después de recargar el mapa. Otra comprobación presumía un cambio de sentido siempre hacia atrás. Ahora exige invertirlo a partir del sentido real de cada extremo.

Estas medidas describen el paquete de prueba en la nube. No miden el rendimiento de Safari en iPhone ni de una conexión celular.

## Integridad del paquete

El escritor local de Cloudflare Build Output verificó los 194 recursos, las cabeceras y el módulo del Worker con la configuración pública existente. El comando construye un directorio de salida local. No publica recursos.

```sh
npm install --prefix work/revu/tools --ignore-scripts --no-audit --no-fund --save-exact @cloudflare/build-output-utils@1.0.5
node social/prebuilt.mjs
```

El SHA-256 de la configuración es `6a61a95f917ae157ae5fd58f82d5c92175f91ba0f739924fa81ada21df0626ff` y el del archivo de cabeceras es `e63d4384a325860b89271d5700f69cdacf43d520e5c64c22879292d1d2fa745c`. El sitio sólo reserva las dos entradas HTML para el controlador de tarjetas. Las imágenes, las mallas y los datos se sirven como archivos estáticos.

## Continuidad y archivo local

La [prueba adicional](../../pipeline/occidente_continuity.mjs) parte del catálogo ya compilado. Al ejecutar `node pipeline/occidente_continuity.mjs`, los cinco registros de Baja California, incluido el capítulo de Playas, reconstruyen los 99,069 bytes del catálogo previo. SHA-256 `9c20ada720c90f58c29094817f8b10d886df15001bc2c463cf4485eeaad43640`. Se verificó contra la respuesta anónima del 2 de enero y contra el [inventario de la versión anterior](../../social/review/previous-42.sha256).

Las 42 entradas antiguas conservan la consulta canónica, el título, la descripción, la ruta de la imagen, el texto alternativo y el hash de cada imagen. El resumen de la tabla original de metadatos es `ed0ac471a2c71f8ad4de4b6ffe28fa015c60e59cd4b2ed5d79e7d06c657cb5e5`. El [informe de la revisión local](verification.json) incluye la nueva prueba de decodificación de ambos relieves una vez recargada la página.

La exportación estándar de dos destinos sigue el procedimiento de la [guía local](README.md#comprobación-local). Repite el último comando con `--webkit` para usar WebKit. El interruptor de desconexión de WPE rechaza incluso un archivo local vacío. Para esta prueba se bloquean las solicitudes de red y sólo se admiten archivos locales, datos y objetos en memoria. En Chromium se activa además la desconexión del navegador.

La copia de lectura de dos localidades quitó las etiquetas de publicación web del encabezado y dejó el estilo y el cuerpo del archivo sin cambios. Se abrió directamente desde disco con Chromium 158 y WebKit 26.5 en ventana de escritorio y de teléfono. En ambas configuraciones se recorrieron las doce paradas, sus vistas a pie de calle, los dos recorridos, el mapa regional y dos enlaces en 2D sin peticiones externas. El mismo control en el archivo de siete destinos verificó que se puede salir de Tijuana, abrir Playas y entrar en ambas localidades de occidente.
