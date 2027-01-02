# Fichas de México 3D para revisión

Son dos propuestas independientes para [CoyStan/mexico-3d](https://github.com/CoyStan/mexico-3d). Cada entrega contiene solo el JSON indicado, sin imágenes, modelos, teselas ni cambios al portal. No se han presentado. El visor está [verificado en producción](../../../review/occidente/live-20270102.json). La revisión de mapas y de incidencias y PR abiertos del 2 de enero de 2027 no encontró fichas ni solicitudes de estos lugares. Antes de presentar, volver a consultar el registro y las solicitudes por nombre, con y sin tilde.

## Teocaltiche

**Título** · Agregar Teocaltiche, Jalisco al registro de México 3D

[Recorre Teocaltiche](https://atlas.bns.studio/?lugar=teocaltiche) desde el kiosco de la Plaza Principal hasta el Hospitalito, la parroquia de los Dolores y el Mercado Municipal. El circuito virtual de 1,145 m tiene seis paradas con vista de calle y un plano 2D alternativo.

Propongo únicamente [`cities/teocaltiche.json`](cities/teocaltiche.json). El recorte urbano de la localidad 140910001 reúne 6,560 huellas en la capa base. Las alturas de los modelos son aproximadas. El validador y la compilación del portal pasaron con esta ficha. La prueba móvil simulada registró 1.49 MB y 29 llamadas de dibujo por cuadro. [Datos y créditos](https://github.com/chekos/baja-california-3d/blob/f56ba076ec3048fcef114be0bc7c26afe74f7652/NOTICES.md).

## Nochistlán de Mejía

**Título** · Agregar Nochistlán de Mejía, Zacatecas al registro de México 3D

[Recorre Nochistlán de Mejía](https://atlas.bns.studio/?lugar=nochistlan) desde San Francisco de Asís, por el Jardín Morelos y El Parián, hasta el acueducto Los Arcos. El recorrido virtual de 1,973 m incluye seis paradas, vistas a nivel de calle y un plano 2D alternativo.

Propongo únicamente [`cities/nochistlan.json`](cities/nochistlan.json). El recorte urbano de la localidad 320340001 reúne 6,214 huellas en la capa base. Las alturas de los modelos son aproximadas. El validador y la compilación del portal pasaron con esta ficha. La prueba móvil simulada registró 1.63 MB y 33 llamadas de dibujo por cuadro. [Datos y créditos](https://github.com/chekos/baja-california-3d/blob/f56ba076ec3048fcef114be0bc7c26afe74f7652/NOTICES.md).

## Verificación local

[Resultados y huellas SHA-256](validation.json). Usar Python con las dependencias de México 3D y una copia limpia, aislada y sin procesos activos del [portal evaluado](https://github.com/CoyStan/mexico-3d/tree/e4108938534f51cee0783648890a84cae385a1ec). Instalar sus dependencias con `npm --prefix web ci`. El script comprueba el inventario, genera cada propuesta en memoria, compara los bytes y prueba la base, cada ficha por separado y la pareja. Solo escribe archivos nuevos en el checkout de prueba y elimina únicamente los que acaba de crear si no han cambiado.

```sh
python3 contributions/occidente/mexico-3d/prepare.py --test /ruta/al/portal
```

Para medir de nuevo, ejecutar desde esa copia los dos comandos opcionales de México 3D. En un equipo con GPU se puede omitir la opción para renderizado por software. Los resultados de la prueba en la nube corresponden a Chromium con SwiftShader. Queda pendiente contrastar con un celular físico. El medidor sugirió revisar la compresión de JavaScript y del catálogo.

```sh
node scripts/check_city.mjs --json --unsafe-gpu 'https://atlas.bns.studio/?lugar=teocaltiche'
node scripts/check_city.mjs --json --unsafe-gpu 'https://atlas.bns.studio/?lugar=nochistlan'
```
