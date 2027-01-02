# Teocaltiche y Nochistlán de Mejía · prueba en Metal

El 2 de enero de 2027, entre las 05:16:22 y las 05:17:28 UTC, el recorrido local terminó con código 0 en 65,3 s. La versión de la aplicación es `30a61888d25bf379e129554fe201e4ad587ceaef`. El árbol probado fue `b0669f75e2ecb3e112a3febc46ed8f470fc0607b` en `d52903aa6010974eb3d8818b107a6300c8760512`. Se ejecutó `node pipeline/occidente_gpu.mjs`, sin modo de ensayo, con el mismo script de `993326f83b977fc79db4c0993a3880145fa74b88`. No se modificó el visor.

[Resultados completos](metal.json) · SHA-256 `72f7cc1a8c051d568908f039c0238da886b06b0046680ab6449fa2d9e3faa0b4`.

| Localidad | Vista | Listo (ms) | Primer detalle (ms) | Tarea más larga (ms) | Peor transición (ms) | Máx. triángulos |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Teocaltiche | 1280 × 800 | 1012,7 | 1199,6 | 795 | 736,1 | 110 011 |
| Nochistlán de Mejía | 1280 × 800 | 288,5 | 362,7 | 123 | 1234,2 | 122 693 |
| Teocaltiche | 390 × 844 táctil | 250,8 | 307,8 | 93 | 755,9 | 108 048 |
| Nochistlán de Mejía | 390 × 844 táctil | 226,5 | 293,4 | 68 | 1250,1 | 118 228 |

Chrome 159.0.8154.113 con ANGLE sobre Metal de Apple M1 Pro. El perfil táctil se emuló en la misma máquina con DPR 3 y límite de renderizado de 1,7. Cada perfil completó seis paradas, doce encuadres WebGL distintos, la ruta de calle y el mapa regional. En los cuatro perfiles se registraron cero pérdidas de contexto y cero llamadas de dibujo durante cinco segundos en reposo. Durante las transiciones el intervalo de animación tuvo p95 de 16,7 ms y máximo de 16,8 ms. La primera carga sí tuvo una tarea de 795 ms. Los intervalos de animación no estiman el tiempo de arranque. Una ejecución por perfil en bucle local no mide red móvil, autonomía o rendimiento en un teléfono físico.

## Control de los bytes utilizados

La construcción de macOS se detuvo antes del primer arranque del navegador por discrepancias de hashes. En un directorio temporal separado se normalizó el identificador de sistema de gzip de 19 a 3 únicamente cuando el SHA-256 del resultado coincidía con el fijado. Esta fue la única diferencia de 99 archivos. Para `data/tijuana-playas/monumental/lod1.glb.bin`, cuya geometría compilada también difería, se recuperó el archivo ya publicado con SHA-256 `b8b1bbf1a9c3b670938f548f765c96bf93cad19ac92579c88781c4c43b4d5d9e`. Se usaron las fichas de recursos de Git y prefijos de las huellas de los mapas fijados al reconstruir el catálogo. Las 24 geometrías de los dos pueblos coincidieron al descomprimir desde el primer intento.

Se ejecutó `node social/release.mjs --stage work/linux-byte-match` con el comprobador original. Antes de abrir Chrome se confirmaron de nuevo los 194 archivos del [manifiesto](../../social/review/web.sha256) (27 774 474 bytes), los 92 GLB sin comprimir, el Worker y el script de prueba. El informe registra los hashes del manifiesto, del Worker y del script. La prueba corresponde al paquete fijado y no acredita reproducibilidad directa del proceso de construcción entre sistemas operativos.
