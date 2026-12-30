# Review of the three place revisions

30 December 2026. The [source and original branch ledger](intake.json) records the submitted heads. [Candidate checks](candidate-checks.json) and [engine checks](engine-checks.json) are for the independent branches in [chekos/opencities](https://github.com/chekos/opencities). They do not change the published atlas. The performance and browser reports have a different purpose. A geometric test cannot confirm a completed tour.

## Decisions and source provenance

[The Tijuana review](https://github.com/william-wei-zhu/opencities/pull/1504#issuecomment-8225263236) asks for simple sections on recent buildings. The reviewer sets the evidence threshold for retaining older detail at a documented designer death before 1952. I could not substantiate that condition for the older candidates. I therefore kept the shapes plain. This is a project-specific submission decision. The [maintainer's note](https://github.com/william-wei-zhu/opencities/pull/1484#issuecomment-8225720731) permits MIT models informed by CC BY-SA reference photos when no photo or texture is embedded. It leaves the architectural and shop requirements in effect. No general legal conclusion is implied.

### Tijuana

- The [CECUT manual](https://www.cecut.gob.mx/oit/pdf/manual_organizacion_.pdf) describes the spherical cinema. One dome stands over the mapped site. Its diameter, color and elevations are illustrative. The main hall now excludes Museo de las Californias and El Cubo. The first revision overlapped the two interior outlines by 6,386.54 m². The fixed version has zero overlapping area in the stored outlines.
- The [local CECUT directory](https://www.cecut.gob.mx/sis/culturales/cultura.php) names Guerrero Preciado for Casa de la Cultura. The former school uses one footprint. The separate 1988 Torre de Agua Caliente uses one base and a shaft.
- The [Grand Hotel](https://www.skyscrapercenter.com/building/grand-hotel-tijuana/49076) and [Torres de Aguacaliente](https://www.skyscrapercenter.com/building/torres-de-aguacaliente/49075) profiles both give an architectural height of 89.9 m. Both raw OSM tags remain 110 m in the [OSM selection](osm/tijuana.json). The two display sections rise from the mapped 20 m podium to 89.9 m above grade. The engine reports ground at 29.7 m, the podium top at 49.7 m and both roofs at 119.6 m in local terrain coordinates.
- Estadio Caliente is a leisure polygon. Four low-detail native part rows share its OSM ID and one group. The pitch remains open with a small display margin. The height is an estimate. No sign, roof truss or sponsor is depicted.
- All 29,840 dense rows match in order. The submission retained 13,275 of these. Reinstating 16,565 and revealing 12 additional building outlines formerly hidden by models produces 29,852 unedited rows. There are 18 original part groups plus one stadium group. After applying the building overrides the count remains **29,871 distinct structures**. The 513 recorded, 28,069 floor-based and 1,289 other estimated heights add to that total. A recorded value can itself be an estimate.
- The overlap with [claim 1291](https://github.com/william-wei-zhu/opencities/issues/1291) remains a maintainer decision. These changes make no further claim.

### Mexicali

[Review](https://github.com/william-wei-zhu/opencities/pull/1484#issuecomment-8225263718) · [OSM selection](osm/mexicali.json)

- The initial gray La Chinesca span was hard to recognize in the official opening image. The revision uses four simple sections. Red supports, a dark top and a raised middle follow [ProtoplasmaKid's 13 March 2026 view](https://commons.wikimedia.org/wiki/File:Arco_chino_en_La_Chinesca,_Mexicali.jpg), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The 960 px reference had SHA-256 `93f3a3a57f8d133c048301232607cfae3d06d875d79fb2fd16521565a6a2eb19`. No image, texture, ornament, lettering or linework was imported. The mapped extent comes from OSM. Dimensions and colors are estimates. The estimated 6.5 m opening was tested at 61 positions on each of three crossing lines, using the actual upstream collision code. All were clear for a 1.8 m person. Both piers and the overhead beam each registered contacts in the controls.
- The first single-gable study extended the roof over the entire cathedral block. The revised Catedral de Guadalupe has one mapped low envelope, a plain upper nave and a single northern bell tower. [ProtoplasmaKid's 15 March 2026 view](https://commons.wikimedia.org/wiki/File:Catedral_de_Mexicali_01.jpg), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), supports the broad silhouette and ochre tone. The 960 px reference had SHA-256 `b7192b46d70d0519c0e988aafd7308c53dbcc50b4dea0ddf697a4c1956dcf38d`. No photograph or texture is included. Relative placement and heights are estimates. No clock, arch, trim or iconography is modeled.
- Escuela Cuauhtémoc has a tagged 7 m height and two storeys. Those are OSM values. The [UABC account](https://gaceta.uabc.mx/notas/cultura/develan-placa-conmemorativa-por-los-100-anos-del-edificio-de-rectoria-de-la-uabc) credits José Solórzano. The Rectoría uses one generic block.
- The Plaza Calafia ring follows the same leisure-area method as Estadio Caliente. Four parts form one additional estimated venue, clear of the pitch. The city has **26,325** drawn structures.

### Playas de Rosarito

[First review](https://github.com/william-wei-zhu/opencities/pull/1494#issuecomment-8224118997) · [Further review](https://github.com/william-wei-zhu/opencities/pull/1494#issuecomment-8225264129) · [OSM selection](osm/playas-de-rosarito.json)

- The [hotel history](https://www.rosaritobeachhotel.com/es/historia) and [inventory](https://www.rosaritobeachhotel.com/rooms-suites) do not justify assigning a particular room listing to an individual outline. Four plain extrusions follow the entrance and three building ways. Only `w563942707` carries ten mapped levels. The first selection boxes started at zero. The replacement hotel box fits the entrance wing at 11.5–21.5 m, and the park selector starts at 8.5 m over the engine datum. The park uses mapped paths and buildings. Recent construction may differ.
- Palacio Municipal and Centro Acuático each have one plain section. Glazing, trim, trusses, tile, lettering and other details inferred from picture descriptions have been removed.
- The original [Mercado de Artesanías](https://github.com/chekos/baja-california-3d/blob/3b47d6b9585772e1a0bbe9cb7c372253eeac8386/models/playas-de-rosarito.mjs#L162-L241) remains as a schematic illustration. Its market area and seven intersecting footways were checked against OSM. The MIT source notice stays with the drawing. The three market files match the submitted bytes. Generic booths do not stand for named shops. The city has **11,477** drawn structures.

## Data and attribution

[OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0, supplied the map data through [OpenStreetMap France](https://download.openstreetmap.fr/extracts/north-america/mexico/). The [selected ways](osm/) are ODbL data. The digest in [intake.json](intake.json) pins the 23 December extract. The latest-file URL rotates. Both official data commands ran on that same extract. The public operating details may change and should be checked in the field.

| Place | Street records | With hours | About records | With addresses | With hours |
|---|---:|---:|---:|---:|---:|
| Tijuana | 848 | 125 | 94 | 82 | 21 |
| Mexicali | 377 | 32 | 42 | 34 | 12 |
| Playas de Rosarito | 144 | 33 | 25 | 6 | 21 |

The [fresh command results and retained records](street-audit.json) use OpenCities [0e042441](https://github.com/william-wei-zhu/opencities/tree/0e0424416ae8077020dbd130110bf3b151e54ea8). Mexicali's rectangular search returned 17 records lying 54.3–267.3 m outside the mapped area on the Calexico side. The same coverage geometry used for streets and buildings excludes those centers. One Rosarito label advertised an unrelated service. It was omitted. Rebuilding with the new upstream privacy filter also removed a phone-like value in an address. All retained records match the fresh command output byte for byte. The Rosarito candidate starts directly from the submitted PR with this filter in effect.

The upstream review queue was read individually. No label identifying a household was found. Cropping removed 17 of the initial 1,012 flagged names. [Queue counts and digests](name-review.json) confirm that the final 995 entries add no unreviewed names. This is a review of the supplied labels, not a guarantee of real-world identity. The local queue stays out of the evidence packet.

Every shop ID is unique within its place and every About key resolves to a structure. Tijuana's street file changed only in its buried building IDs, from two to four, after restoring the complete layer. [Earlier street checkpoints](street-checkpoints.json) preserve that distinction. The street files can include OSM business links. Checked for URL user information and direct contact fields. The official About files provide addresses, entries and hours. They add no official record links. Wikidata is CC0. No personal enrichment or paid lookup is used.

Map data and the procedural model have separate terms. The viewer's source disclosures credit Mapzen Terrain Tiles via AWS, INEGI Relieve continental 2016, USGS 3DEP, GMTED2010, SRTM and NOAA ETOPO1. Microsoft Global ML Building Footprints supplements Mexicali and Rosarito. The corresponding CDLA-Permissive 2.0 notices, tile URLs and source checks stay with their place files. Attributed map images are review captures of the OpenCities renderer. No avatar media is redistributed.

## Ensenada audit only

[PR 1493](https://github.com/william-wei-zhu/opencities/pull/1493) · [automated review](https://github.com/william-wei-zhu/opencities/pull/1493#issuecomment-8222286209) · [file and HTTP results](ensenada-audit.json)

The submitted 22-file place has **no signs.json**. Its five named records match the five stops. The road file contains mapped street information. There is no explicit scene collection for people or signs. These structural checks do not certify every visible detail. The Caracol model has 1,947 vertices, 3,340 triangles and nine plain color batches. Its documented stair flights, metal screens, glazing and roof levels warrant review under the same simple-shape guidance. A material count cannot decide architectural rights. A human decision is still pending.

- [Loguer](https://www.loguer.com/projects/caracol-museo-de-ciencias-y-acuario/) responded and describes both exhibition and architectural project work. The [cultural directory](https://sic.cultura.gob.mx/ficha.php?table=museo&table_id=620) and [facilities account](https://discoverbaja.com/2017/02/01/ensenadas-caracol-science-museum/) opened. They do not establish exact roof levels. The Sonora study timed out. The state report returned an initial PDF range only. No page-specific claim was verified from that response.
- The [federal decree](https://dof.gob.mx/nota_detalle.php?codigo=5177030&fecha=04/02/2011) describes three nested arches and octagonal and hexagonal volumes at Riviera. The INBA PDF returned HTTP 403.
- The [port authority](https://es.puertoensenada.com.mx/malecon-y-ventana-al-mar) gives the mast as **105 m**. The map tag discussed in the submission is 100 m. The [Antigua Aduana listing](https://sic.gob.mx/ficha.php?table=museo&table_id=1281) responded.

No Ensenada files changed. These checks do not constitute a rights clearance or a completed visitor tour.
