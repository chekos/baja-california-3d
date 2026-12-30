# México 3D · documentos de envío

[Atlas público](https://atlas.bns.studio/) · [Fuentes](../../NOTICES.md) · [Paquete verificado](https://github.com/chekos/baja-california-3d/tree/f2620cd5189da524624921d2cb2e9b28295bb675/portfolio) · [Prueba de publicación](https://github.com/chekos/baja-california-3d/tree/dd179f1721ef699bebbcbf44600d1d502528006e/review/public-portfolio-20261230)

Cada propuesta añade solo un archivo a `cities/` en [CoyStan/mexico-3d](https://github.com/CoyStan/mexico-3d/tree/main/cities). El identificador del Valle corresponde a la región del atlas y sigue el precedente regional de [Morelos](https://github.com/CoyStan/mexico-3d/blob/10317389e51ce548bdc5648c9814126e31ce130b/cities/morelos.json). La portada opcional requiere WebP de 1200 × 490 y menos de 150 KB. Estos cinco cambios solo contienen JSON.

| Proyecto | Ficha | Texto del PR |
| --- | --- | --- |
| [Tijuana](https://atlas.bns.studio/?lugar=tijuana) | [baja-tijuana.json](cities/baja-tijuana.json) | [Propuesta](pr/baja-tijuana.md) |
| [Mexicali](https://atlas.bns.studio/?lugar=mexicali) | [baja-mexicali.json](cities/baja-mexicali.json) | [Propuesta](pr/baja-mexicali.md) |
| [Ensenada](https://atlas.bns.studio/?lugar=ensenada) | [baja-ensenada.json](cities/baja-ensenada.json) | [Propuesta](pr/baja-ensenada.md) |
| [Playas de Rosarito](https://atlas.bns.studio/?lugar=playas-de-rosarito) | [baja-playas-de-rosarito.json](cities/baja-playas-de-rosarito.json) | [Propuesta](pr/baja-playas-de-rosarito.md) |
| [Valle de Guadalupe](https://atlas.bns.studio/?lugar=valle-de-guadalupe) | [baja-valle-de-guadalupe.json](cities/baja-valle-de-guadalupe.json) | [Propuesta](pr/baja-valle-de-guadalupe.md) |

## Revisión independiente

Revisar el [corte de referencia](review.json), volver a comprobar PR e identificadores y confirmar los informes antes de enviar. Marcar cada casilla solo después de validarla. Estas instrucciones usan Node 22.14 o superior, Git y Python 3.12. En un checkout nuevo, desde la raíz, ejecutar

```sh
python3 -m venv .venv
.venv/bin/python -m pip install jsonschema==4.25.1 playwright==1.62.0 pillow==13.0.0
.venv/bin/python portfolio/checks/registry.py --origin https://atlas.bns.studio
.venv/bin/python -m playwright install chromium
.venv/bin/python portfolio/checks/browser.py
```

Para usar un Chrome ya instalado, omitir la instalación del navegador y especificar la ruta ejecutable en `ATLAS_BROWSER`. Para WebKit, instalarlo con Playwright y usar `ATLAS_ENGINE=webkit`. Las capturas y los informes quedan en `work/delivery/`. Revisar los resultados antes de adjuntarlos. Las pruebas usan DNS del sistema y TLS normal, sin sesión autenticada ni claves.

El generador vuelve a leer las cinco fichas originales del commit de revisión, sustituye únicamente `live_url` y compara cada archivo byte por byte. Añade cada candidato a una copia completa e independiente del portal con el mismo archivo de dependencias. Ejecuta el validador oficial y `npm --prefix web run build` y comprueba que la versión compilada contiene la dirección de la ficha. No abre solicitudes de integración.
