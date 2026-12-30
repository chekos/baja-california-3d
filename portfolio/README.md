# Baja California 3D · distribución web

[Fuente del atlas](https://github.com/chekos/baja-california-3d/tree/e1d3b81b5b347595acfcbc90ef8973abde2decb1) · [Manifiesto](../review/tijuana-extension/web.sha256) · [Comprobaciones](receipt.json) · [Atribución](../NOTICES.md)

Publicar exclusivamente el contenido de `site/` como archivos estáticos. Incluye cinco recorridos y una ventana adicional para Playas de Tijuana. Los 89 archivos ocupan 12,948,371 bytes. Sirve cada archivo `.bin` sin modificar el contenido ni aplicar una cabecera fija de compresión. El visor descomprime los mapas y modelos. La entrada predeterminada abre Tijuana y `/?lugar=tijuana&motor=2d` permite recorrer el mapa sin WebGL.

La versión se identifica por el árbol Git de `site/`, `51f019bd318f0d2982c809e39b9f62820b69aa97`. El SHA-256 del manifiesto es `a4986a81f299244c4e53439be39f74ab1518729e555fc591fd911c1acd7d2705`. Este paquete no certifica un dominio ni una publicación en línea.

## Verificar la copia

Desde la raíz de la rama `atlas/public-site-20261230`, con Python 3.12 y Git, ejecuta

```sh
git rev-parse HEAD:site
python3 -B portfolio/verify.py | diff - portfolio/receipt.json
(cd site && shasum -a 256 -c ../review/tijuana-extension/web.sha256)
```

## Reproducir desde los datos públicos

En un directorio nuevo con Node 24, npm, Git y Python 3.12, ejecuta

```sh
git clone --single-branch --branch atlas/tijuana-cuatro https://github.com/chekos/baja-california-3d.git atlas-source
cd atlas-source
git switch --detach e1d3b81b5b347595acfcbc90ef8973abde2decb1
npm ci --ignore-scripts
npm run build
python3 pipeline/verified_site.py dist work/browser --compare review/tijuana-extension/web.sha256
(cd work/browser && shasum -a 256 -c ../../review/tijuana-extension/web.sha256)
```

Una comparación recursiva entre `work/browser/` y `site/` debe dar cero diferencias. Se incluyen las licencias de fuentes tipográficas, software, modelos y datos en [THIRD_PARTY.txt](../site/THIRD_PARTY.txt), [NOTICES.md](../site/NOTICES.md) y los archivos `data/*/receipt.json`. Las referencias relativas de NOTICES.md se resuelven en el repositorio fuente.

El [código del recorrido móvil](../pipeline/extension_smoke.py) registra cualquier petición a otro origen como error. [WebKit](../review/tijuana-extension/webkit.json) y [Chromium](../review/tijuana-extension/chromium.json) recorrieron 19 vistas cada uno y verificaron 89 respuestas locales con este mismo manifiesto. El inventario de dominios en el recibo incluye enlaces de consulta, créditos y espacios de nombres. Estas pruebas no abrieron las páginas externas. El navegador solicita los mapas, las maquetas y las fuentes tipográficas al mismo sitio.

Las dimensiones estimadas son interpretaciones. La vista histórica de El Toreo se activa a petición y el perímetro regional del Valle se interpreta a partir del instrumento de 2018.
