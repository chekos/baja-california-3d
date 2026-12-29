# Baja California 3D

Recorre Baja California con mapas de datos abiertos y maquetas originales. Compara las fachadas con sus referencias, gira alrededor de los modelos o explora el mapa por procedencia de las alturas.

[![Vista oblicua del conjunto del CECUT](review/tijuana/desktop-cecut.jpg)](review/tijuana/README.md)

## Recorridos

- [Tijuana](review/tijuana/README.md) · [Desde la plaza del CECUT](review/tijuana/phone-cecut-ground.jpg) · [Plano de alturas](review/tijuana/desktop-heights.jpg)
- [Mexicali](review/mexicali/README.md) · [Umbral de La Chinesca](review/mexicali/phone-arco-ground.jpg) · [Plaza Calafia](review/mexicali/desktop-calafia.jpg)
- [Ensenada](review/ensenada/README.md) · [Riviera](review/ensenada/phone-riviera-ground.jpg) · [Desde el malecón](review/ensenada/desktop-asta.jpg) · [Mercado Negro](review/ensenada/phone-mercado-ground.jpg)
- [Playas de Rosarito](review/playas-de-rosarito/README.md) · [Hotel](review/playas-de-rosarito/desktop-hotel.jpg) · [Mercado de Artesanías](review/playas-de-rosarito/phone-mercado-ground.jpg) · [Alberca](review/playas-de-rosarito/desktop-acuatico-ground.jpg)

Cada recorte cubre un sector de estudio. La ficha de datos muestra su extensión real, las fuentes y la densidad de cartografía. La secuencia de trabajo continúa en la región del Valle de Guadalupe.

## Abrir en local

Con Node 24, npm y Python 3, ejecuta en la raíz del repositorio

```sh
npm ci --ignore-scripts
npm test
npm run build
npm run preview
```

Abre [el atlas local](http://127.0.0.1:4173/?lugar=tijuana). La compilación usa los datos incluidos en esta rama. Las vistas no requieren claves, teselas externas ni una cuenta. Usa un navegador moderno con WebGL 2 para ver las maquetas. También hay un modo [solo mapa](http://127.0.0.1:4173/?lugar=tijuana&motor=2d).

Para crear un único archivo HTML con mapa, modelos, tipografía y avisos de licencia, ejecuta `npm run offline -- tijuana` después de compilar. Ábrelo desde `work/offline/` en un navegador que ejecute JavaScript local. Omite el identificador para incluir todos los recorridos. Las referencias externas se consultan en línea.

## Controles

| Acción | Pantalla o teclado |
| --- | --- |
| Elegir parada | Lista, marcador del mapa o teclas 1 a 5 |
| Girar | Arrastra la vista 3D o usa A y D con el visor enfocado |
| Desplazarse | Flechas, dos dedos o botón derecho en 3D |
| Acercar o alejar | Rueda, botones de zoom, teclas + y − |
| Restablecer la cámara | Botón de centrar o tecla 0 |
| Consultar altura y fuente | Selecciona una huella o un edificio de la capa base |
| Comparar con fotos | Botón Fuentes en cada parada |
| Consultar cobertura | Botón de datos o créditos del mapa |

## Reutilizar el proyecto

- [Datos, geometría, pruebas y exportaciones](docs/pipeline.md)
- [Fuentes y condiciones de uso](NOTICES.md). Los créditos también aparecen en la vista y en cada ficha.
- [Código y modelos originales](LICENSE) bajo MIT. La cartografía de OpenStreetMap y sus bases derivadas mantienen la ODbL 1.0.
- [Ejemplo de modelo con altura publicada](landmarks/baja-tijuana/las-torres). La mayoría de las dimensiones de las maquetas son aproximadas. Ninguna altura de la capa base se presenta como medición de campo.

Cada zona tiene un identificador estable, una definición en `places/`, datos de entrada acotados en `sources/` y un módulo de geometría en `models/`. El generador produce GLB en metros y mapas con coordenadas locales para juegos y visualizaciones independientes.

[OpenCities](https://github.com/william-wei-zhu/opencities) admite contribuciones de mapas de ciudades. [México 3D](https://github.com/CoyStan/mexico-3d) mantiene un registro de visores externos. Este proyecto prepara sus formatos por separado. Los parches y registros son borradores para revisión. No hay alojamiento de producción ni envíos automáticos a otros repositorios.
