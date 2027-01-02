# Offline OpenCities conversion for two Mexican towns

These drafts translate already published Atlas data into two independent place patches. Neither place has been claimed or sent to OpenCities. The [Atlas acceptance record](../../../review/occidente/live-20270102.json) covers the public Atlas viewer. It does not test the OpenCities site.

## Eligibility and scope

The [place form](https://github.com/william-wei-zhu/opencities/blob/fa94462cc238abb7ad1868af67e8ec33afb7f6b9/.github/ISSUE_TEMPLATE/place.yml) accepts real villages and cities without a minimum population. Both maps describe urban localities. Their 2020 census figures exclude the surrounding municipality.

On 2 January 2027 neither name was present in the pinned Mexico directories, the [654-place public index](https://opencities.dev/places/index.json) or the open issue and pull request searches. The 07:10 UTC index contained nine Mexican places and had SHA-256 `55daee1c697e67ef9e0dc140e8eed5e022a1869c5bc978df365a10adb0c3a822`. Search again for Teocaltiche, Nochistlán and Nochistlan before any activity. No reservation exists.

## Drafts for owner review

**Teocaltiche, Jalisco** · [Public Atlas](https://atlas.bns.studio/?lugar=teocaltiche) · `places/mx/teocaltiche/` · [2020 population of 24,580](https://iieg.jalisco.gob.mx/acervo/portal/cuadernillos/2026/91_teocaltiche_cuadernillo_municipal_2026.pdf#page=67) · locality `140910001`

Proposed title — Add Teocaltiche, Jalisco, Mexico

> Start at the octagonal kiosk in the Plaza Principal. Visit the Hospitalito compound, the twin towers of the Parroquia de los Dolores, the open ring at El Renacimiento and the Mercado Municipal. The kiosk has one mapped level. OpenCities estimates 4 m from that tag and the simplified pavilion reaches about 6 m. Neither height is surveyed. The ring follows the mapped pitch, which does not establish the exterior diameter. The market roof estimate uses a 2023 raster. The map omits the point-only Santuario study.

**Nochistlán de Mejía, Zacatecas** · [Public Atlas](https://atlas.bns.studio/?lugar=nochistlan) · `places/mx/nochistlan/` · [2020 population of 16,814](https://www.inegi.org.mx/contenido/productos/prod_serv/contenidos/espanol/bvinegi/productos/nueva_estruc/702825198053.pdf#page=43) · locality `320340001`

Proposed title — Add Nochistlán de Mejía, Zacatecas, Mexico

> Start at San Francisco de Asís, including its two rear annexes. Continue through Jardín Morelos, El Parián and San José to Los Arcos. The garden has a symbolic pavilion and the commercial block retains its simple mapped outline. Los Arcos interprets about 99 m of the longer aqueduct trace. Neither the arch count nor the architectural heights are surveyed. The map omits the point-only San Sebastián study.

## Reproduce the conversion

Use Node 24.24.0, Git and the checked-in lockfiles. The following is an offline conversion after installing dependencies. A sparse checkout with the packages, workspace manifests and Mexican place headers suffices. Git history in the Atlas checkout must include the two model credits pinned in [the receipt](validation.json).

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
oc="$PWD/work/oc-occidente"
git init -q "$oc"
git -C "$oc" remote add origin https://github.com/william-wei-zhu/opencities.git
git -C "$oc" config remote.origin.promisor true
git -C "$oc" config remote.origin.partialclonefilter blob:none
git -C "$oc" fetch --no-tags --depth=1 --filter=blob:none origin fa94462cc238abb7ad1868af67e8ec33afb7f6b9
git -C "$oc" sparse-checkout set --no-cone '/*' '!/*/' '/packages/opencities/' '/site/package.json' '/live/package.json' '/places/mx/*/place.json'
git -C "$oc" switch --detach fa94462cc238abb7ad1868af67e8ec33afb7f6b9
(cd "$oc" && npm ci --workspace=packages/opencities --include-workspace-root=false --ignore-scripts --no-audit --no-fund)
node contributions/occidente/opencities/export.mjs "$oc" --verify
python3 contributions/occidente/opencities/package.py
```

The builder, landmark packer, graphics estimator and `npm run check` come unchanged from the pinned checkout. Both plain and detailed inputs pass glTF validation. Patches go to `work/exports/opencities/`. The packager verifies their SHA-256 values, applies each one to an empty, temporary index, checks all paths and modes, and creates a deterministic local archive. Each patch includes the source notices, license terms and a local construction note. None of these operations writes to a remote.

The [validation record](validation.json) separates engine input counts from scene rows after replacing buildings. `counts.drawn` is the engine's base count before landmark placement. `sceneBuildings` excludes the separate sections and five custom models. The size metrics are the native estimated opening download and graphics allocation, not timings or device measurements. All ten named facts are the public tour destinations. The generated database contains no business listings. The converted road lines need not match the Atlas segment count.

The combined database uses ODbL 1.0. OpenStreetMap ways take precedence over anonymized Microsoft and Google Research detections. Open Buildings 2.5D Temporal V1 provided evidence for footprint selection. Contains modified Copernicus Sentinel data (2023). No ordinary roof estimate is promoted to a measured height. The original code and authored geometry use MIT. The [notices](../../../NOTICES.md) explain their separate scope. Only credited, independently drawn studies are included. No photos, copied surfaces, private studies or business interiors are supplied.

## Still required before a PR

1. Obtain scope for each external submission. Recheck folders, [open issues](https://github.com/william-wei-zhu/opencities/issues) and [open PRs](https://github.com/william-wei-zhu/opencities/pulls) against current main. Stop if occupied. If free, claim first via [Suggest or claim a place](https://github.com/william-wei-zhu/opencities/issues/new?template=place.yml). Use the place and state above, without the country, and select “I am building it now” only when starting. A claim without a PR can lapse in a week.
2. Use one fresh place branch per town. Follow current [builder instructions](https://github.com/william-wei-zhu/opencities/blob/main/AGENTS.md) and the [submission workflow](https://github.com/william-wei-zhu/opencities/blob/main/.agents/skills/submit-pr/SKILL.md). Refresh the source capture with `npm run new` as required. Reconcile the shape inputs, coverage and sources with that build. Do not overlay an old patch on a populated place folder. Retain all model credits and data notices.
3. The static checker reports 19 missing layers for each draft. They are listed in the receipt. Run the official layers, street and about workflows on approved free sources. Review street and entrance placement, shop evidence, terrain, roof heights, clipping and the five-stop tour in the native viewer on desktop and phone, by day and at night. Do not guess business names or call a paid provider.
4. After committing each candidate, run `npm run ready -- mx/teocaltiche` or `npm run ready -- mx/nochistlan` as applicable. Read every line of the corresponding `.cache/ready/mx-<slug>/names.txt`, remove private household details, commit any changes and repeat until ready. Use the newly generated `pull-request.md` with the matching issue and only accurate evidence. At this pin, place-only speed is a goal. Neither official readiness nor a native browser tour is claimed here.
