import { terrain, heightKey, pretty, clamp, contains, atSea, parcelAt } from './map.mjs'
import { regional } from './region.mjs'
import { makeFlat } from './flat.mjs'
import { createWorld } from './world.mjs'

const $=id=>document.getElementById(id)
const args=new URLSearchParams(location.search)
const stage=$('stage'),modal=$('details'),content=$('content')
const archive=window.ATLAS_ARCHIVE
const two=n=>String(n).padStart(2,'0')
const ticks={moving:false,detail:false,ready:false,renderer:'2D'}
const row=(tag,text,parent=content,cls)=>{
  const el=document.createElement(tag)
  el.textContent=text
  if(cls)el.className=cls
  parent.append(el)
  return el
}
const url=(label,address,parent=content)=>{
  const a=row('a',label,parent)
  a.href=address;a.target='_blank';a.rel='noopener noreferrer'
}
function modalPage(heading,fill) {
  $('details-head').textContent=heading
  content.replaceChildren()
  fill()
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
}
$('done').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal&&e.offsetX<0)modal.close()}
function notice(text) {
  $('status').textContent=text
  $('status').hidden=!text
}
async function file(name) {
  if(archive) {
    const encoded=archive[name]
    if(!encoded) throw Error('Falta '+name)
    const str=atob(encoded), bytes=new Uint8Array(str.length)
    for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i)
    if(name.endsWith('.glb')) {
      return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    }
    return bytes.buffer
  }
  const model=name.endsWith('.glb')
  const response=await fetch('./'+name+(model?'.bin':''))
  if(!response.ok) throw Error(name+' · '+response.status)
  if(model)return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  return response.arrayBuffer()
}
const read=async name=>JSON.parse(new TextDecoder().decode(await file(name)))
const coord=([x,y])=>y.toFixed(4)+'° N   '+Math.abs(x).toFixed(4)+'° O'
const dataCredit='© OpenStreetMap contributors · ODbL 1.0'
const osmCredit='https://www.openstreetmap.org/copyright'
const sourceHome='https://github.com/chekos/baja-california-3d'

async function init() {
  const catalog=await read('catalog.json')
  const area=catalog.find(a=>a.id===args.get('lugar'))??catalog[0]
  for(const a of catalog) row('option',a.name,$('places')).value=a.id
  $('places').value=area.id
  const visit=id=>{location.search='?lugar='+encodeURIComponent(id)+(args.get('motor')==='2d'?'&motor=2d':'')}
  const multiple=catalog.length>1
  const openRegion=multiple?regional({catalog,area,file,read,visit}):()=>scope()
  function showRegion() {
    openRegion()
    if(multiple) syncUrl()
  }
  $('region').onclose=()=>syncUrl()
  if(multiple) row('option','Mapa regional',$('places')).value='region'
  else {
    $('atlas-link').title='Datos del recorrido'
    $('atlas-link').setAttribute('aria-label','Baja California 3D · Datos del recorrido')
  }
  $('atlas-link').onclick=showRegion
  $('show-region').hidden=!multiple
  $('show-region').onclick=showRegion
  $('places').onchange=e=>{
    const id=e.target.value
    if(id==='region') {
      e.target.value=area.id
      showRegion()
    } else visit(id)
  }
  $('places').disabled=catalog.length===1
  $('switch-title').textContent=catalog.length===1?'Recorrido':'Explorar'
  const {stats,stops}=area
  const asset=name=>file('data/'+area.id+'/'+name)
  const bytes=await asset('map.bin')
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const map=await new Response(stream).json()
  const land=terrain(map,area)
  ticks.mapReady=performance.now()
  let active=Math.max(0,stops.findIndex(s=>s.id===args.get('parada')))
  let mode=args.get('vista')??'tour'
  if(!['tour','calle','general','mapa'].includes(mode)||mode==='calle'&&!stops[active].ground)mode='tour'
  let colored=args.get('alturas')==='1',world=null,onMap=false
  const flat=$('flat'),canvas=$('world')
  const fallback=args.get('motor')==='2d'
  const linkBase=sourceHome+'/tree/'+area.branch+'/'
  const published=s=>s.measuredHeight?'Altura publicada · '+s.measuredHeight+' m':'Altura aproximada · estudio visual'
  const entry=(s,i,parent,done=false)=>{
    const b=row('button','',parent,'stop')
    row('span',two(i+1),b,'number');row('span',s.name,b)
    b.setAttribute('aria-current',String(i===active))
    b.onclick=()=>{if(done)modal.close();go(i)}
    return b
  }
  const entries=stops.map((s,i)=>entry(s,i,$('tour-list')))
  for(const key of Object.keys(heightKey)) {
    const count=stats.heights[key]
    if(!count)continue
    const line=row('div','',$('legend'))
    row('i','',line).style.background=heightKey[key][1]
    row('span',heightKey[key][0],line)
  }
  function display() {
    const s=stops[active]
    document.title=s.name+' · '+area.name+' · Baja California 3D'
    $('counter').textContent=two(active+1)+' / '+two(stops.length)
    $('title').textContent=s.name
    $('district').textContent=two(active+1)+' / '+two(stops.length)+'  ·  '+s.district
    $('story').textContent=s.text
    $('measure').textContent=published(s)
    $('measure').classList.toggle('published',Boolean(s.measuredHeight))
    $('scope-label').textContent='Datos de '+area.name
    $('street').hidden=!(s.ground&&!onMap&&mode!=='general'&&world)
    $('street').querySelector('span').textContent=mode==='calle'?'Vista oblicua':s.groundLabel??'Desde la plaza'
    $('map-mode').setAttribute('aria-pressed',String(onMap))
    $('tour-mode').setAttribute('aria-pressed',String(!onMap))
    $('tour-mode').disabled=!world
    $('data-mode').setAttribute('aria-pressed',String(colored))
    $('legend').hidden=!colored
    $('overview').hidden=onMap
    $('north').hidden=onMap
    $('overview').querySelector('span').firstChild.textContent=mode==='general'?'Ver parada ':'Vista general '
    $('next').firstChild.textContent=active===4?'Volver al inicio ':'Siguiente parada '
    for(let i=0;i<entries.length;i++) entries[i].setAttribute('aria-current',String(i===active))
    $('panel').scrollTop=0
    syncUrl()
  }
  function syncUrl() {
    const s=stops[active]
    if(!archive||location.protocol!=='file:') {
      const u=new URL(location.href)
      u.searchParams.set('lugar',area.id)
      u.searchParams.set('parada',s.id)
      if($('region').open)u.searchParams.set('vista','region')
      else if(mode==='tour') u.searchParams.delete('vista')
      else u.searchParams.set('vista',mode)
      if(colored)u.searchParams.set('alturas','1')
      else u.searchParams.delete('alturas')
      history.replaceState(null,'',u)
    }
  }
  function inspect(item,x,z) {
    $('inspection').hidden=false
    const where=land.from(x,z)
    let desc='',kind=coord(where)
    const parcel=!item&&parcelAt(map,x,z)
    if(item) {
      const [id,dm,method]=item
      kind=(dm?dm/10+' m · ':'')+heightKey[method][0]
      desc=coord(where)
      $('way').hidden=!id.startsWith('w')
      if(!$('way').hidden)$('way').href='https://www.openstreetmap.org/way/'+id.slice(1)
    } else if(parcel) {
      kind=parcel[1].landuse==='vineyard'?'Viñedo · uso de suelo en OSM':'Huerta · uso de suelo en OSM'
      desc=coord(where)+' · '+Math.round(land.sample(x,z))+'\u00a0m\u202fs.\u202fn.\u202fm.'
      $('way').hidden=false
      $('way').href='https://www.openstreetmap.org/way/'+parcel[0].slice(1)
    } else {
      $('way').hidden=true
      desc=(Math.abs(x)>area.reach||Math.abs(z)>area.reach||map.coverage&&!contains(map.coverage,x,z))?'Fuera de la ventana del mapa':
        atSea(map.sea,x,z)?'Costa y mar · sin datos de profundidad':
        'Relieve de referencia · '+Math.round(land.sample(x,z))+'\u00a0m\u202fs.\u202fn.\u202fm.'
    }
    $('kind').textContent=kind
    $('property').textContent=desc
  }
  function report(key,value) {
    ticks[key]=value
    if(key==='warning') {
      notice('Se conserva la silueta sin detalle.')
      console.warn(value)
    }
    if(key==='ready') notice('')
  }
  function position(point,angle) {
    $('position').textContent=coord(point)
    $('needle').style.transform='rotate('+angle+'rad)'
  }
  const shared={land,map,area,report,select:i=>go(i),inspect,location:position,load:asset}
  const plan=makeFlat({...shared,canvas:flat})
  function inset() {
    const c=$('inset'),ctx=c.getContext('2d',{willReadFrequently:true})
    const x=land.anchors[active].x,z=land.anchors[active].z
    const unit=143/area.reach
    ctx.fillStyle='#b4ccc8'
    ctx.fillRect(0,0,300,200)
    // North up. A uniform transform keeps the footprint aspect ratio intact.
    ctx.drawImage(plan.artwork(false),7,-43,286,286)
    const dx=150+x*unit,dz=100+z*unit
    ctx.fillStyle='#aa3e24';ctx.strokeStyle='white';ctx.lineWidth=4
    ctx.beginPath();ctx.arc(clamp(dx,12,288),clamp(dz,12,188),10,0,Math.PI*2);ctx.fill();ctx.stroke()
  }
  function setView() {
    onMap=mode==='mapa'||!world
    canvas.hidden=onMap;flat.hidden=!onMap
    stage.classList.toggle('plan',onMap)
    display()
  }
  const engine=()=>onMap?plan:world
  function go(i,view='tour') {
    active=(i+stops.length)%stops.length
    mode=view
    $('inspection').hidden=true
    const was=onMap
    setView()
    if(was!==onMap) {
      engine().resize()
      engine().dataView(colored)
    }
    if(!onMap)inset()
    engine().navigate(active,mode,was!==onMap)
  }
  $('next').onclick=()=>go(active+1)
  $('back').onclick=()=>go(active-1)
  $('tour-open').onclick=()=>modalPage('Recorrido por '+area.name,()=>{
    row('p',area.description)
    stops.forEach((s,i)=>entry(s,i,content,true))
    row('button','Datos de la zona',content,'textbutton').onclick=scope
    if(multiple)row('button','Mapa regional y perfiles de elevación',content,'textbutton').onclick=()=>{modal.close();showRegion()}
  })
  $('tour-mode').onclick=()=>go(active)
  $('street').onclick=()=>go(active,mode==='calle'?'tour':'calle')
  $('overview').onclick=()=>go(active,mode==='general'?'tour':'general')
  $('map-mode').onclick=()=>go(active,'mapa')
  $('data-mode').onclick=()=>{
    colored=!colored
    engine().dataView(colored)
    display()
  }
  $('plus').onclick=()=>engine().zoom(.72)
  $('minus').onclick=()=>engine().zoom(1/.72)
  $('north').onclick=()=>world?.north()
  $('center').onclick=()=>go(active,mode)
  $('unpick').onclick=()=>{$('inspection').hidden=true}
  function scope() {
    modalPage('Datos de '+area.name,()=>{
      row('p',area.date+' · '+area.revision,content,'eyebrow')
      row('p',area.scope)
      if(area.context) {
        const img=row('img','')
        img.alt=area.context.alt
        img.src=archive?'data:image/svg+xml;base64,'+archive[area.context.path]:'./'+area.context.path
      }
      const list=row('dl','')
      const add=(label,val)=>{row('dt',label,list);row('dd',val,list)}
      add('Huellas en la capa base',pretty(stats.footprints))
      add('Tramos de calle y camino',pretty(stats.roads))
      if(stats.landscape) {
        add('Polígonos de viñedo',pretty(stats.landscape.vineyards))
        add('Polígonos de huerta',pretty(stats.landscape.orchards))
        add('Tramos de arroyo intermitente',pretty(stats.landscape.streams))
      }
      if(stats.mappedTrees) add('Árboles cartografiados',pretty(stats.mappedTrees))
      add('Extremos de la malla de relieve',stats.relief.min+' – '+stats.relief.max+' m')
      add('Mapa y siluetas',(area.dataBytes/1e6).toFixed(2)+' MB')
      if(map.sector) {
        row('h3','Poblados y viñedos')
        const names=match=>map.sector.settlements.filter(s=>s.within2018===match).map(s=>s.name)
        row('p','Localidades dentro del perímetro aproximado de '+map.sector.year+' según su punto en OSM. '+new Intl.ListFormat('es-MX').format(names(true))+'.')
        if(names(false).length)row('p','En el mapa, fuera del perímetro. '+new Intl.ListFormat('es-MX').format(names(false))+'.')
        row('p','Toca un polígono verde de viñedo o huerta para ver su fuente. El rayado es simbólico. El uso de suelo cartografiado no indica propiedad, producción ni acceso público. La delimitación del programa es una referencia histórica sin efecto legal.')
        url('Programa sectorial · tabla 1, sección 3.3.1',area.planning.source)
      }
      row('h3','Cómo leer las alturas')
      const heights=row('dl','')
      for(const [method,n] of Object.entries(stats.heights)) if(n) {
        row('dt',heightKey[method][0],heights);row('dd',pretty(n),heights)
      }
      row('p','Las alturas registradas en OSM también pueden ser estimaciones. Una huella sin altura se muestra en planta. Las dimensiones de cada modelo son aproximadas salvo las que cuentan con una fuente publicada.')
      if(map.sea?.length)row('p','La malla original incluye valores bajo el mar. En la vista, la superficie marina se lleva a cero y se conservan los muelles cartografiados. Las celdas costeras mezclan tierra y agua. La maqueta no representa mareas ni profundidades.')
      if(area.temporal) row('p','Open Buildings estima alturas sobre el terreno en 2023. Cada cifra es la mediana redondeada de las celdas de 4 m con señal suficiente dentro de la huella. La cobertura cambia entre fechas y puede omitir edificios o confundir techos vecinos.')
      if(area.footprintTiles) row('p','Las huellas de Microsoft complementan las del mapa colaborativo. Se descartan las detecciones que se cruzan con otras construcciones o con el eje de una calle.')
      row('p','La malla de elevación se suaviza en los cimientos para asentar los modelos. Usa la vista como guía visual. Los valores de relieve proceden de la malla original.')
      if(stats.mappedTrees) row('p','Los árboles usan ubicaciones individuales de OSM. Su altura y su copa son símbolos gráficos. Solo se usa el símbolo de palmera cuando existe información botánica suficiente.')
      row('h3','Datos y licencias')
      url(dataCredit,osmCredit)
      url('Mapzen Terrain Tiles · Skadi, USGS y NOAA','https://github.com/tilezen/joerd/blob/master/docs/attribution.md')
      url('Fuente INEGI · Relieve continental 2016','https://www.inegi.org.mx/inegi/terminos.html')
      for(const credit of area.extraCredits??[]) url(credit.name,credit.url)
      url('Código, modelos y avisos de licencia',linkBase+'NOTICES.md')
      url('Ficha de fuentes y descargas',linkBase+'review/'+area.id+'/assets.json')
      url('Datos abiertos y versiones',linkBase+'sources/'+area.id)
    })
  }
  $('credits').onclick=$('scope').onclick=scope
  if(area.extraCredits)$('credits').textContent+=' · '+area.extraCredits.map(c=>c.short).join(' · ')
  $('sources').onclick=()=>{
    const s=stops[active]
    modalPage(s.name,()=>{
      row('p',coord(s.at),content,'eyebrow')
      row('p',published(s))
      row('p',s.evidence??'La posición proviene de la cartografía abierta. El modelo recrea volúmenes y acabados a partir de referencias públicas. Las fotos se enlazan para comparar.')
      row('p',s.credit)
      url('Geometría de referencia · '+s.osm,'https://www.openstreetmap.org/'+(s.osm.startsWith('n')?'node':'way')+'/'+s.osm.slice(1))
      for(const a of s.sources) {
        const u=new URL(a)
        const name=decodeURIComponent(u.pathname.split('/').at(-1)).replaceAll('_',' ').replace(/^File:/,'')
        url(u.hostname.replace('www.','')+(name?' · '+name:'')+(u.hash?' · '+u.hash.replace('#page=','pág. '):''),a)
      }
      url('Modelo original y atribuciones',linkBase+'review/'+area.id+'/assets.json')
      row('button','Ver datos de '+area.name,content,'textbutton').onclick=scope
    })
  }
  $('help').onclick=()=>modalPage('Cómo explorar',()=>{
    if(multiple) {
      row('h3','Compara los recorridos')
      row('p','Toca el nombre Baja California 3D o selecciona Mapa regional en la lista de lugares. El perfil muestra el relieve de oeste a este.')
      row('button','Abrir mapa regional',content,'textbutton').onclick=()=>{modal.close();showRegion()}
    }
    row('h3','Gira y acerca')
    row('p','En 3D, arrastra para girar. Desliza con dos dedos o con el botón derecho para mover el centro. Usa la rueda, dos dedos o los botones de zoom para acercarte.')
    row('h3',map.sector?'Recorre la región':'Recorre la ciudad')
    if(map.sector)row('p','El mapa marca el sector de 2018 con una línea discontinua color vino. Las áreas verdes incluyen los viñedos. Acércate y toca una parcela para consultar el uso de suelo de OSM.')
    row('p','Elige una parada en el recorrido. En el mapa, toca un número para abrir la vista correspondiente. Toca un edificio para consultar su altura o el suelo para conocer su elevación.')
    row('h3','Teclado')
    row('p','Con el mapa enfocado, usa las flechas para moverte, A y D para girar, + y − para acercar o alejar y 0 para volver al encuadre. Las teclas 1 a 5 eligen una parada. Esc cierra una ficha.')
    if(!world)row('p','Esta sesión usa la vista 2D. Para ver las maquetas, abre la página con WebGL 2 habilitado.')
    row('button','Datos, fuentes y licencias',content,'textbutton').onclick=scope
  })
  document.addEventListener('keydown',e=>{
    if(modal.open||$('region').open||e.altKey||e.metaKey||e.ctrlKey||e.target.tagName==='SELECT')return
    if(e.key==='?')$('help').click()
    if(e.key==='Escape')$('unpick').click()
    if(/^[1-5]$/.test(e.key))go(Number(e.key)-1)
    if(e.target!==flat&&e.target!==canvas)return
    const actions={
      ArrowLeft:()=>engine().pan(-1,0),ArrowRight:()=>engine().pan(1,0),
      ArrowUp:()=>engine().pan(0,-1),ArrowDown:()=>engine().pan(0,1),
      a:()=>engine().rotate?.(-.17),d:()=>engine().rotate?.(.17),
      '+':()=>$('plus').click(),'=':()=>$('plus').click(),'-':()=>$('minus').click(),'0':()=>$('center').click()
    }
    if(Object.hasOwn(actions,e.key)){e.preventDefault();actions[e.key]()}
  })
  function downgrade() {
    world=null
    setView()
    plan.dataView(colored)
    plan.navigate(active,mode)
    report('ready',performance.now())
    ticks.renderer='2D'
    $('tour-mode').title='WebGL 2 no disponible'
    notice('Vista 2D · WebGL 2 no disponible')
    setTimeout(()=>notice(''),3500)
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();downgrade()})
  window.atlasMetrics=()=>({...ticks,id:area.id,stop:stops[active].id,mode,classified:colored,
    ...(onMap&&{mapTargets:plan.targets()}),...world?.metrics(),heapBytes:performance.memory?.usedJSHeapSize})
  if(multiple&&args.get('vista')==='region') showRegion()
  if(fallback||!canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'}))return downgrade()
  notice('Trazando calles y edificios…')
  world=createWorld({...shared,canvas})
  ticks.renderer='WebGL2'
  setView()
  if(onMap){plan.dataView(colored);plan.navigate(active,mode)}
  await world.start(active,mode,colored)
  if(!onMap) inset()
}
init().catch(e=>{
  console.error(e)
  notice('No se pudo abrir el atlas. Vuelve a cargar la página.')
})
