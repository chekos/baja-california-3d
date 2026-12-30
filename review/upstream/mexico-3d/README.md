# México 3D · cinco recorridos para el registro

**Falta un enlace público autorizado.** Las cinco fichas tienen `live_url` en `null` y se conservan fuera del registro. El [portal](https://coystan.github.io/mexico-3d/) exige acceso sin cuenta incluso para una versión beta. Esta rama documenta una propuesta. No publica el visor ni envía fichas.

El 30 de diciembre de 2026 revisamos los [24 proyectos en main](https://github.com/CoyStan/mexico-3d/tree/10317389e51ce548bdc5648c9814126e31ce130b/cities) y localizamos sus 24 identificadores en el portal. Los nueve PR abiertos tampoco incluían estos recorridos. Los [resultados](checks.json) distinguen las pruebas sobre el registro original de las pruebas de estas fichas. La [guía para contribuir](https://github.com/CoyStan/mexico-3d/blob/10317389e51ce548bdc5648c9814126e31ce130b/CONTRIBUTING.md) y la [plantilla del PR](https://github.com/CoyStan/mexico-3d/blob/10317389e51ce548bdc5648c9814126e31ce130b/.github/PULL_REQUEST_TEMPLATE.md) fijan el formato.

Cada propuesta apunta a [main en México 3D](https://github.com/CoyStan/mexico-3d/tree/main/cities). La ruta se indica respecto de `cities/`. Los nombres de rama son propuestas para un futuro fork. Los enlaces de comparación se activarán cuando existan esas ramas.

| Recorrido | Ficha propuesta | Rama prevista | Texto del PR |
| --- | --- | --- | --- |
| Tijuana | [baja-tijuana.json](baja-tijuana.draft.json) | `registro/baja-tijuana` | [Revisar](baja-tijuana.md) |
| Mexicali | [baja-mexicali.json](baja-mexicali.draft.json) | `registro/baja-mexicali` | [Revisar](baja-mexicali.md) |
| Ensenada | [baja-ensenada.json](baja-ensenada.draft.json) | `registro/baja-ensenada` | [Revisar](baja-ensenada.md) |
| Playas de Rosarito | [baja-playas-de-rosarito.json](baja-playas-de-rosarito.draft.json) | `registro/baja-playas-de-rosarito` | [Revisar](baja-playas-de-rosarito.md) |
| Valle de Guadalupe | [baja-valle-de-guadalupe.json](baja-valle-de-guadalupe.draft.json) | `registro/baja-valle-de-guadalupe` | [Revisar](baja-valle-de-guadalupe.md) |

## Qué representa cada cifra

[Esta versión del atlas](https://github.com/chekos/baja-california-3d/tree/e1d3b81b5b347595acfcbc90ef8973abde2decb1) reproduce los archivos web y la guía de fuentes. En Tijuana, las dos ventanas cartográficas no se superponen. Se suman 29,962 y 8,979 huellas, 8,798 y 788 tramos viales, ocho paradas urbanas y cinco costeras. La vista de El Toreo histórico comparte parada con el complejo actual. Para Mexicali, Ensenada y Playas de Rosarito se cuentan huellas de la capa base y segmentos viales dentro de cada recorte. Los centros se tomaron de los mapas locales y se cotejaron con sus límites en orden de longitud y latitud.

El [Valle de Guadalupe](https://github.com/chekos/baja-california-3d/blob/e1d3b81b5b347595acfcbc90ef8973abde2decb1/sources/valle-de-guadalupe/README.md) se presenta como atlas regional. Son cinco localidades de referencia y 505 polígonos de viñedo en OSM. No se ha contado el número de bodegas. La tabla del programa de 2018 permite dibujar un perímetro aproximado. La [ficha de Morelos](https://github.com/CoyStan/mexico-3d/blob/10317389e51ce548bdc5648c9814126e31ce130b/cities/morelos.json) ofrece un precedente regional. La aceptación corresponde al registro. En [OpenCities](https://github.com/william-wei-zhu/opencities/blob/8922693fa82557b454f6c1d50f6b383d320a60e4/packages/opencities/src/builder/places.mjs), la categoría regional por sí sola no reúne los criterios para registrar una ciudad.

Los [créditos de la versión](https://github.com/chekos/baja-california-3d/blob/e1d3b81b5b347595acfcbc90ef8973abde2decb1/NOTICES.md) y los manifiestos de cada zona distinguen el código MIT, los modelos originales y los datos bajo sus licencias correspondientes. OSM y las bases derivadas mantienen la ODbL 1.0. El relieve de Mapzen incluye créditos a INEGI, USGS y NOAA. Las cuatro fichas fuera de Tijuana incluyen las huellas de Microsoft y la investigación de Google de 2023 con su crédito a Copernicus Sentinel. El Valle incluye también la referencia de IMIP. No se incorporan modelos, imágenes, archivos de teselas ni claves al registro. Ninguna de las fichas certifica las alturas estimadas.

## Regenerar las fichas sin publicar

Usa Python 3.12 y Git desde la raíz de `atlas/mexico-3d-readiness`. El adaptador lee el commit del atlas por su identificador. Los archivos de esta rama conservan también las exportaciones originales para reproducir el trabajo anterior.

```sh
git fetch --no-tags --filter=blob:none origin e1d3b81b5b347595acfcbc90ef8973abde2decb1
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python pipeline/setup.py mx
.venv/bin/python tests/test_registry.py
for slug in tijuana mexicali ensenada playas-de-rosarito valle-de-guadalupe
do
  .venv/bin/python pipeline/registry.py "$slug" --release --show |
    diff - "review/upstream/mexico-3d/baja-$slug.draft.json" || exit 1
done
```

Cada ficha debe coincidir exactamente con su borrador y fallar el esquema solo en `live_url`. El programa revisa la versión del esquema y los identificadores del corte original. Revisa cualquier actualización de `main` antes del envío.

## Propuesta de publicación independiente

1. Pedir aprobación para un dominio público propio y verificar que el nombre, los registros DNS y las rutas estén disponibles. Conservar separados los demás entornos. Si el servicio requiere un cargo, parar antes de crear recursos.
2. En un directorio aparte, seguir la [receta de compilación](https://github.com/chekos/baja-california-3d/blob/e1d3b81b5b347595acfcbc90ef8973abde2decb1/review/tijuana-extension/BUILD.md). Para reproducir el mismo paquete desde el árbol final, fijar el commit `e1d3b81b5b347595acfcbc90ef8973abde2decb1`. Usar únicamente los 89 archivos verificados, con 12,948,371 bytes en total. El [manifiesto](https://github.com/chekos/baja-california-3d/blob/e1d3b81b5b347595acfcbc90ef8973abde2decb1/review/tijuana-extension/web.sha256) tiene SHA-256 `a4986a81f299244c4e53439be39f74ab1518729e555fc591fd911c1acd7d2705`. Servir los archivos binarios tal como se generaron. El visor los descomprime.
3. Para evaluar la opción estática de Cloudflare, usar el [CLI oficial](https://developers.cloudflare.com/changelog/product/cf/) en un proyecto nuevo y aislado. Comprobar con `cf deploy ./work/portfolio-site --dry-run --no-provision` después de preparar esa carpeta con la receta. Deshabilitar `workers.dev` y las URL de vista previa. Autorizar únicamente el dominio público acordado. La simulación no reemplaza la revisión de configuración y costos antes de publicar.
4. Después de una publicación aprobada, probar desde una sesión sin credenciales las cinco rutas en escritorio y teléfono, la salida a Playas, el mapa regional y `/?lugar=tijuana&motor=2d`. Comparar por SHA-256 las 89 respuestas con el manifiesto, comprobar fuentes y enlaces de cada ficha, títulos, identificación de alturas y navegación sin WebGL. Corregir antes de enviar si hay redirecciones a un inicio de sesión, recursos incompletos o créditos ocultos. Conservar el paquete verificado para poder revertir el cambio.
5. Revisar otra vez [las fichas](https://github.com/CoyStan/mexico-3d/tree/main/cities), [las propuestas abiertas](https://github.com/CoyStan/mexico-3d/issues) y [los PR](https://github.com/CoyStan/mexico-3d/pulls). Si el registro y el propietario aprueban el alcance, preparar una ficha por rama. El texto de cada propuesta deja las casillas pendientes de la comprobación real.

## Validar una ficha con un enlace autorizado

Solo después de lo anterior, definir `PUBLIC_ORIGIN` como el origen HTTPS acordado, sin barra final, y `MX_CHECKOUT` como una copia completa y limpia del registro actualizado en una rama dedicada. `--approved-url` comprueba la sintaxis. El acceso y la titularidad del dominio se verifican por separado. El ejemplo empieza por Tijuana.

```sh
set -eu
slug=tijuana
file="cities/baja-$slug.json"
test -n "${PUBLIC_ORIGIN:?}"
test -n "${MX_CHECKOUT:?}"
test ! -e "$MX_CHECKOUT/$file"
test -z "$(git -C "$MX_CHECKOUT" status --porcelain)"
.venv/bin/python pipeline/registry.py "$slug" --release --approved-url "$PUBLIC_ORIGIN/?lugar=$slug"
cp "work/exports/mexico-3d/$file" "$MX_CHECKOUT/$file"
(
  cd "$MX_CHECKOUT"
  python3 -m venv ../mx-registry-venv
  ../mx-registry-venv/bin/python -m pip install -r requirements.txt
  ../mx-registry-venv/bin/python scripts/validate_registry.py
  ../mx-registry-venv/bin/python starter/city_starter.py --name acapulco --bbox -99.96,16.78,-99.80,16.92 --dry-run
  npm --prefix web ci
  npm --prefix web run build
  git status --short
)
```

Antes de crear el PR, revisar que solo se agrega el JSON elegido. Sustituir el marcador en el texto por la URL comprobada, quitar la nota de borrador y marcar cada prueba tras realizarla. No usar estos borradores como fichas públicas.
