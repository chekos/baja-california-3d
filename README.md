# Baja California 3D

Recorre Baja California con mapas de datos abiertos y maquetas originales. Compara las fachadas con sus referencias, gira alrededor de los modelos o explora el mapa por procedencia de las alturas.

[**Nuevas vistas de Tijuana**](review/tijuana-extension/README.md) · [Caminar por el malecón](review/tijuana-extension/phone-walk-mid.jpg) · [El Toreo en dos épocas](review/tijuana-extension/README.md#el-toreo-y-la-monumental)

[Guía original para teléfono · 32 páginas](review/collection/guia-visual.pdf) · [Las 25 paradas originales en GeoJSON](review/collection/paradas.geojson) · [Maquetas y huellas en planta](review/alignment/README.md) · [Datos y pruebas](review/collection/README.md)

[![Vista oblicua del conjunto del CECUT](review/tijuana/desktop-cecut.jpg)](review/tijuana/README.md)

## Recorridos

- [Tijuana](review/tijuana/README.md) · [Desde la plaza del CECUT](review/tijuana/phone-cecut-ground.jpg) · [Plano de alturas](review/tijuana/desktop-heights.jpg)
- [Mexicali](review/mexicali/README.md) · [Umbral de La Chinesca](review/mexicali/phone-arco-ground.jpg) · [Plaza Calafia](review/mexicali/desktop-calafia.jpg)
- [Ensenada](review/ensenada/README.md) · [Riviera](review/ensenada/phone-riviera-ground.jpg) · [Desde el malecón](review/ensenada/desktop-asta.jpg) · [Mercado Negro](review/ensenada/phone-mercado-ground.jpg)
- [Playas de Rosarito](review/playas-de-rosarito/README.md) · [Hotel](review/playas-de-rosarito/desktop-hotel.jpg) · [Mercado de Artesanías](review/playas-de-rosarito/phone-mercado-ground.jpg) · [Alberca](review/playas-de-rosarito/desktop-acuatico-ground.jpg)
- [Valle de Guadalupe](review/valle-de-guadalupe/README.md) · [Entrada del museo](review/valle-de-guadalupe/phone-museo-ground.jpg) · [Viñedos y poblados](review/valle-de-guadalupe/region.svg) · [Perímetro de 2018](sources/valle-de-guadalupe/README.md)

Tijuana tiene nueve paradas entre el Centro, la Zona Río y Agua Caliente. Su vista de Playas ofrece otras cinco y un paseo de 1,186 m. Las otras cuatro zonas mantienen sus cinco paradas originales. Cada ficha indica el alcance del mapa, las fuentes y las limitaciones de las maquetas.

[**Recorrer Avenida Revolución**](https://atlas.bns.studio/?lugar=tijuana&parada=avenida-revolucion) · [Mapa en 2D](https://atlas.bns.studio/?lugar=tijuana&parada=avenida-revolucion&motor=2d) · [Eje y fuentes](sources/tijuana/revolucion.md)

En la parada 9, recorre La Revu desde el Arco Monumental hasta la manzana de El Foro. Elige uno de cinco puntos, mira las fachadas a pie de calle o sigue el eje de 925 m. Los trazos verdes discontinuos señalan los 358 m que OpenStreetMap identifica como peatonales. Comprueba las condiciones en sitio antes de caminar.

## Leer el paisaje

Abre **Mapa regional** para comparar el relieve de la frontera, la costa y el Valle de Guadalupe. Desplaza el control de latitud para cambiar el perfil de elevación. Los cinco puntos rojos llevan a los recorridos.

[![Mapa regional con perfil de elevación](review/collection/desktop-region.jpg)](review/collection/phone-region.jpg)

El [informe comparativo](review/collection/README.md) explica qué cubre cada recorte y cómo interpretar las alturas. La [guía para SIG y juegos](docs/exchange.md) muestra cómo generar las diez capas, los modelos GLB y los cinco GeoTIFF con los mismos datos que usa el visor.

## Abrir en local

Con Node 24, npm y Python 3, ejecuta en la raíz del repositorio

```sh
npm ci --ignore-scripts
npm test
npm run build
npm run preview
```

Abre [el atlas local](http://127.0.0.1:4173/?lugar=tijuana). La compilación usa los datos incluidos en esta rama. Las vistas no requieren claves, teselas externas ni una cuenta. Usa un navegador moderno con WebGL 2 para ver las maquetas. También hay un modo [solo mapa](http://127.0.0.1:4173/?lugar=tijuana&motor=2d).

Después de compilar, ejecuta `npm run offline` para guardar los cinco recorridos en un solo archivo HTML de unos 17.22 MB. Para guardar únicamente Tijuana, usa `npm run offline -- tijuana`. Abre el archivo en `work/offline/` con un navegador que ejecute JavaScript local. Las referencias externas se consultan en línea.

En teléfono, la [guía visual de 4 MB](review/collection/guia-visual.pdf) permite navegar por las 25 paradas originales sin ejecutar código. Descárgala y toca los puntos del mapa o los nombres. Los enlaces a las fuentes permiten comparar cada maqueta con sus referencias.

## Controles

| Acción | Pantalla o teclado |
| --- | --- |
| Ver el relieve del norte | Mapa regional en la lista de lugares o botón Baja California 3D |
| Cambiar el perfil de elevación | Control de latitud o toque en el mapa regional |
| Elegir parada | Lista, marcador del mapa o teclas 1 a 5, hasta 9 en Tijuana |
| Explorar La Revu | Elige un punto o toca una etiqueta en el plano. Pulsa **Recorrer 925 m** para avanzar con el deslizador o en saltos de 25 m |
| Cambiar de época | En El Toreo, pulsa Ver El Toreo 1957–2007 o Volver al conjunto actual |
| Ir a Playas | Elige Playas de Tijuana o abre el recorrido y toca Ir al malecón de Playas |
| Seguir el paseo virtual | Caminar, control de distancia o ↑ y ↓ con la escena enfocada. Mayús cambia el paso a 25 m |
| Girar | Arrastra la vista 3D o usa A y D con el visor enfocado |
| Desplazarse | Flechas, dos dedos o botón derecho en 3D |
| Acercar o alejar | Rueda, botones de zoom, teclas + y − |
| Restablecer la cámara | Botón de centrar o tecla 0 |
| Consultar altura y fuente | Selecciona una huella o un edificio de la capa base |
| Consultar un viñedo o una huerta | Selecciona una parcela en el mapa del Valle de Guadalupe |
| Comparar con fotos | Botón Fuentes en cada parada |
| Consultar cobertura | Botón de datos o créditos del mapa |

## Reutilizar el proyecto

[Estado de los cuatro parches y pruebas](https://github.com/chekos/baja-california-3d/tree/e4b6c0eab4f25e8c8608bc1c13ac9b9bcd94b3b5/review/upstream). La propuesta independiente de [Tijuana #1411](https://github.com/william-wei-zhu/opencities/issues/1411) reconoce el registro previo [#1291](https://github.com/william-wei-zhu/opencities/issues/1291). Los cuatro mapas siguen pendientes de una prueba oficial de velocidad y del recorrido a pie completo en OpenCities.

- [Mapa regional, guía y pruebas del conjunto](docs/collection.md)
- [Datos, geometría, pruebas y exportaciones](docs/pipeline.md)
- [Fuentes y condiciones de uso](NOTICES.md). Los créditos también aparecen en la vista y en cada ficha.
- [Código y modelos originales](LICENSE) bajo MIT. La cartografía de OpenStreetMap y sus bases derivadas mantienen la ODbL 1.0.
- [Ejemplo de modelo con altura publicada](landmarks/baja-tijuana/las-torres). La mayoría de las dimensiones de las maquetas son aproximadas. Ninguna altura de la capa base se presenta como medición de campo.

Cada zona tiene un identificador estable, una definición en `places/`, datos de entrada acotados en `sources/` y un módulo de geometría en `models/`. El generador produce GLB en metros y mapas con coordenadas locales para juegos y visualizaciones independientes.

[OpenCities](https://github.com/william-wei-zhu/opencities) admite contribuciones de mapas de ciudades. [México 3D](https://github.com/CoyStan/mexico-3d) mantiene un registro de visores externos. Este proyecto prepara sus formatos por separado. Los parches y registros son borradores para revisión. No hay alojamiento de producción ni envíos automáticos a otros repositorios.
