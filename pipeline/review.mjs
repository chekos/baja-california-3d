/** Generate a phone-friendly review from the tested screenshots and receipts. */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { digest, root, save, sortedAreas } from './data.mjs'

const mb = n => (n / 1e6).toFixed(2)
const num = n => n.toLocaleString('en-US')
const link = (title,url) => '['+title+']('+url.replaceAll('(', '%28').replaceAll(')', '%29')+')'
const picture = (title,path) => '!' + link(title,path)
const row = (...values) => '| ' + values.join(' | ') + ' |'
function sourceTitle(address, i) {
  const u = new URL(address)
  if (u.hostname === 'commons.wikimedia.org') return 'Foto de referencia ' + (i+1)
  if (u.hostname === 'www.cecut.gob.mx') return u.hash==='#page=3' ? 'Plano del conjunto' : 'Memoria de instalaciones'
  return u.hostname.replace(/^www\./, '') + ' · ' + (i+1)
}
const id=process.argv[2]
const area=sortedAreas().find(a=>a.id===id)
assert.ok(area, 'Supply an atlas area ID')
const folder=join(root,'review',id)
const read=name=>JSON.parse(readFileSync(join(folder,name+'.json')))
const q=read('browser'),r=read('assets'),s=r.stats
const hasOC=existsSync(join(folder,'opencities.json'))
for(const profile of [q.phone,q.desktop]) {
  assert.deepEqual(profile.stops.map(s=>s.stop),area.stops.map(s=>s.id))
  for(const [file,sha] of Object.entries(profile.captures))
    assert.equal(digest(readFileSync(join(folder,file))),sha)
}
assert.equal(q.resourceSha256['data/'+id+'/receipt.json'],digest(readFileSync(join(folder,'assets.json'))))
const out=['# '+area.name+' · Baja California 3D','',area.description,'',area.scope,'',
  picture(area.context.alt,'region.svg'),'',
  link('Mapa con paradas','desktop-map.jpg')+' · '+link('Relieve y edificios','desktop-overview.jpg')+' · '+
  link('Origen de las alturas','desktop-heights.jpg')+' · '+link('Mapa en teléfono','phone-map.jpg'),'',
  '## Recorrido','',
  'Cada imagen se capturó en el visor. Los enlaces de referencia abren las fuentes y sus créditos. '+
  'La maqueta usa geometría y materiales propios. Las fotografías se consultaron por separado.','']
if(area.kind==='region'&&s.landscape) {
  const l=s.landscape
  out.splice(out.indexOf('## Recorrido'),0,'## Paisaje y alcance','',
    link('Cómo se eligió el perímetro de 2018','../../sources/'+id+'/README.md')+' · '+
    link('Perímetro y localidades en GeoJSON','../../sources/'+id+'/sector.geojson'),'',
    num(l.vineyards)+' polígonos de viñedo, '+num(l.orchards)+' de huerta y '+l.streams+
    ' tramos de arroyo intermitente. Los polígonos indican el uso de suelo que registró OSM. '+
    'El rayado es simbólico. Las coordenadas de las localidades no indican sus límites o derechos territoriales.','',
    link('Consulta de un viñedo en teléfono','phone-parcel.jpg')+' · '+
    link('En escritorio','desktop-parcel.jpg')+' · '+
    link('Comprobación de las alturas modeladas','../../sources/'+id+'/mass-check.json'),'')
}
for(const [i,stop] of area.stops.entries()) {
  const images=[['', 'Vista oblicua']]
  if(stop.ground)images.push(['-ground',stop.groundLabel??'Desde la plaza'])
  out.push('### '+(i+1)+'. '+stop.name,'',stop.text,'',
    stop.evidence??(stop.measuredHeight?'Altura publicada de '+stop.measuredHeight+' m.':
      'La altura y los detalles de la maqueta son aproximaciones visuales.'),'')
  for(const [k,title] of images) {
    out.push(picture(stop.name+' · '+title,'desktop-'+stop.id+k+'.jpg'),'',
      link(title+' en teléfono','phone-'+stop.id+k+'.jpg'),'')
  }
  out.push(stop.credit,'',
    [link('Ancla cartográfica','https://www.openstreetmap.org/'+(stop.osm.startsWith('n')?'node':'way')+'/'+stop.osm.slice(1)),
      ...stop.sources.map((u,i)=>link(sourceTitle(u,i),u))].join(' · '),'')
}
out.push('## Datos y rendimiento','',
  num(s.footprints)+' huellas en la capa base, '+num(s.roads)+' tramos de calle o camino y '+
  num(s.mappedTrees)+' árboles cartografiados. Relieve entre '+s.relief.min+' y '+s.relief.max+
  ' m en la malla con margen de interpolación. Las copas de los árboles son símbolos.'+
  (area.coast?' Los valores submarinos de la malla no indican profundidad. El agua se muestra a nivel cero según la costa cartografiada.':''),'',
  row('Fuente de la altura','Huellas'),row('---','---:'))
for(const [k,v] of Object.entries(s.heights)) if(v) out.push(row({
  tag:'Etiqueta height en OSM, que también puede ser una estimación',
  levels:'Pisos × 3.2 m',municipal:'Importación municipal con altura igual a pisos × 3.5 m',
  ml:'Predicción automática',unknown:'Sin altura, solo en planta'
}[k],num(v)))
out.push('','La descarga inicial de datos incluye el mapa y cinco siluetas en '+mb(r.webBaseBytes)+
  ' MB. Con el detalle de la primera parada suma '+mb(r.webFirstStopBytes)+' MB. '+
  'El archivo HTML para revisión sin conexión ocupa '+mb(q.offline.bytes)+' MB.','',
  row('Prueba de escritorio o emulación','Primer envío a WebGL','Escena preparada','Tarea más larga al abrir','Respuestas iniciales','Heap máximo entre las paradas','Geometría máxima'),
  row('---','---:','---:','---:','---:','---:','---:'))
for(const profile of [q.desktop,q.phone]) {
  const a=profile.startup
  out.push(row(profile.viewport.join(' × '),a.firstRenderSubmissionMs+' ms',a.sceneReadyMs+' ms',a.longestStartupTaskMs+' ms',
    mb(a.responseBodyBytes)+' MB',mb(Math.max(...profile.stops.map(s=>s.heapBytes)))+' MB',
    mb(Math.max(...profile.stops.map(s=>s.geometryBytes)))+' MB'))
}
out.push('',
  'Una apertura por tamaño en '+q.engine+', servidor local sin limitación de red y escala 1. '+
  'El reloj mide el envío del primer dibujo, no su llegada a la pantalla. '+
  'Se solicitó recolección de basura antes de leer cada muestra de memoria. '+
  'Los búferes de geometría pueden formar parte de esa memoria. No se suman. '+
  'Las cifras excluyen texturas, asignaciones del controlador y el resto del proceso. '+
  'La prueba de teléfono emula controles táctiles. Falta la revisión en un equipo físico.','',
  'Se recorrieron las cinco paradas en ambos tamaños, además de probar el mapa sin WebGL, el teclado y '+
  'el recorrido animado del archivo sin red. Axe revisó las vistas de recorrido, clasificación y créditos '+
  'con las reglas automáticas WCAG 2.1 A y AA. Falta evaluación manual con tecnologías de asistencia.','',
  link('Capturas, mediciones y huellas digitales','browser.json')+' · '+
  link('Geometría, licencias y fuentes','assets.json')+' · '+
  link('Datos de entrada','../../sources/'+id+'/manifest.json')+' · '+
  link('Generador de modelos','../../models/'+id+'.mjs'),'',
  '## Adaptadores','')
if(existsSync(join(folder,'screens.json'))) {
  const report=read('screens')
  assert.equal(report.sha256,q.offline.sha256)
  const tests=report.screens[id]
  for(const test of tests) {
    assert.deepEqual(test.tour.fail,[])
    assert.deepEqual(test.map.fail,[])
    assert.equal(test.markers,area.stops.length)
  }
  out.splice(out.length-2,0,'En la '+link('prueba de pantallas pequeñas','screens.json')+
    ' se abrió cada parada desde el mapa sin red en '+tests.map(t=>t.size.join(' × ')).join(', ')+
    ' píxeles CSS. En las pantallas más bajas, la ficha puede desplazarse.','')
}
if(hasOC) {
  const c=read('opencities')
  if(area.id==='tijuana') out.push('Las pruebas de OpenCities de esta sección se refieren al '+
    link('primer corte de Tijuana','https://github.com/chekos/baja-california-3d/tree/7268f1509826d5faacc543a3cb3a1fd308165eb9')+
    '. El visor del atlas incorpora después los ajustes de la torre y el estadio que se ven en el '+
    link('plano comparativo','../alignment/README.md')+'.','')
  out.push('El parche de OpenCities se genera con `npm run opencities -- '+area.id+'` sobre la revisión '+
    link(c.pin.slice(0,10),'https://github.com/william-wei-zhu/opencities/tree/'+c.pin)+'. '+
    'La comprobación local de archivos y la aplicación de prueba pasaron. '+
    link('Inventario y SHA-256 del parche','opencities.json')+'.','')
  if(existsSync(join(folder,'engine.json'))) {
    const e=read('engine')
    assert.equal(e.patchReceiptSha256,digest(readFileSync(join(folder,'opencities.json'))))
    out.push('### Prueba con el motor de OpenCities','',
      'El motor local ubicó las cinco obras y descargó sus cinco modelos de detalle. '+
      'Esta prueba usa la cámara libre y las chinchetas de recorrido. '+
      'El modo de avatar requiere recursos externos y queda pendiente. '+
      link('Ubicaciones, identificadores y capturas','engine.json')+'.','')
    for(const stop of area.stops) {
      const file='opencities-'+stop.id+'.jpg'
      assert.equal(e.captures[file],digest(readFileSync(join(folder,file))))
      out.push(picture('OpenCities · '+stop.name,file),'')
    }
    out.push('Mapa de '+link('OpenCities','https://opencities.dev')+', © '+
      link('OpenStreetMap contributors','https://www.openstreetmap.org/copyright')+' bajo ODbL 1.0. '+
      'Relieve de Mapzen Terrain Tiles e INEGI. Texturas de ambientCG bajo CC0 en el motor de referencia. '+
      link('Créditos del motor','https://github.com/william-wei-zhu/opencities/blob/'+c.pin+'/ATTRIBUTION.md')+'.','')
  }
  if(existsSync(join(folder,'speed.json'))) {
    const d=read('speed'), m=d.diagnostic
    assert.equal(d.patchReceiptSha256,digest(readFileSync(join(folder,'opencities.json'))))
    out.push('El '+link('diagnóstico SIZES de OpenCities','speed.json')+
      ' registró '+m['opens ms']+' ms de apertura, '+m['longest freeze ms']+' ms de pausa máxima, '+
      m['shapes MB']+' MB de geometría, '+m['page MB']+' MB de memoria de página y '+
      m['data to open MB']+' MB de datos iniciales. '+
      (d.exceeded.length?'**Se excedieron los límites de '+d.exceeded.map(k=>({
        'opens ms':'apertura','longest freeze ms':'pausa','shapes MB':'geometría',
        'page MB':'memoria de página','data to open MB':'datos iniciales'
      })[k]).join(', ')+'.** ':'')+
      'Se usó renderizado por software y CPU ralentizada 4×. Se requiere una prueba completa con aceleración gráfica.','')
  }
} else if(area.kind==='region')out.push('La revisión fijada de OpenCities no acepta regiones vitivinícolas. Consulta la [prueba de elegibilidad](../../contributions/opencities/valle-de-guadalupe.md).','')
if(existsSync(join(folder,'compatibility.md')))out.push(link('Resultados y límites de la verificación externa','compatibility.md')+'.','')
out.push('El '+link('borrador de registro para México 3D','../../contributions/mexico-3d/baja-'+id+'.draft.json')+
  ' reserva la dirección del visor hasta que se apruebe el alojamiento. '+
  'Solo se empaquetan como monumentos para ese proyecto las obras con altura acreditada.','',
  '© '+link('OpenStreetMap contributors','https://www.openstreetmap.org/copyright')+' · ODbL 1.0. '+
  'Mapzen Terrain Tiles, INEGI, USGS y NOAA. '+
  (area.extraCredits??[]).map(c=>link(c.name,c.url)+'. ').join('')+
  link('Fuentes y condiciones de uso','../../NOTICES.md')+'.','')
save(join(folder,'README.md'),out.join('\n'))
