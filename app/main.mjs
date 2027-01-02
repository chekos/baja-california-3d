import { terrain, heightKey, pretty, contains, atSea, parcelAt } from './map.mjs'
import { regional, regions } from './region.mjs'
import { makeLocator } from './locator.mjs'
import { makeFlat } from './flat.mjs'
import { createWorld } from './world.mjs'
import { closeWithBack, leave } from './visit.mjs'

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
  modalBack(true)
  modal.scrollTop=0
}
const modalBack=closeWithBack(()=>modal.close())
modal.onclose=()=>modalBack(false)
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
    let bytes
    if(Uint8Array.fromBase64) bytes=Uint8Array.fromBase64(encoded)
    else {
      const str=atob(encoded)
      bytes=new Uint8Array(str.length)
      for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i)
    }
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
  const base=catalog.find(a=>a.id===args.get('lugar'))??catalog[0]
  const child=base.districts?.find(d=>args.get('zona')==='playas'||d.stops.some(s=>s.id===args.get('parada')))
  const area=child??base
  const chapters=catalog.flatMap(a=>[a,...(a.districts??[])])
  const groups=new Map()
  for(const a of chapters) {
    const key=a.collection??'norte'
    if(!groups.has(key)) {
      const group=document.createElement('optgroup')
      group.label=regions[key].label
      $('places').append(group)
      groups.set(key,group)
    }
    row('option',a.name,groups.get(key)).value=a.id
  }
  $('places').value=area.id
  const visit=id=>{
    const a=chapters.find(item=>item.id===id)
    const q=new URLSearchParams({lugar:a.parent??a.id})
    if(a.parent){q.set('zona','playas');q.set('parada','malecon')}
    if(args.get('motor')==='2d')q.set('motor','2d')
    leave(()=>{location.search=q})
  }
  const link=child?base:area.districts?.[0]
  const linkTitle=child?'Volver a Tijuana · Zona Río':'Ir al malecón de Playas'
  if(link) {
    $('chapter').hidden=false
    $('chapter').textContent=linkTitle+' →'
    $('chapter').onclick=()=>visit(link.id)
  }
  const multiple=catalog.length>1
  const openRegion=multiple?regional({catalog,area,file,read,visit}):()=>scope()
  const regionBack=closeWithBack(()=>$('region').close())
  function showRegion() {
    openRegion()
    if(!multiple)return
    regionBack(true)
    syncUrl()
  }
  $('region').onclose=()=>{
    syncUrl()
    regionBack(false)
  }
  if(multiple) row('option','Mapa regional',$('places')).value='region'
  else {
    $('atlas-link').title='Datos del recorrido'
    $('brand-action').textContent='· Datos del recorrido'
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
  $('places').disabled=chapters.length===1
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
  if(!['tour','calle','general','mapa','historia','paseo','eje'].includes(mode)||mode==='calle'&&!stops[active].ground||
    mode==='historia'&&!stops[active].past||mode==='paseo'&&!map.walk||mode==='eje'&&!stops[active].stations)mode='tour'
  const streets=map.walk?.kind==='streets'
  if(streets) {
    stage.classList.add('streets')
    $('coastbar').setAttribute('aria-label','Recorrido virtual por calles')
    $('rewind').setAttribute('aria-label','−25 m · Retroceder 25 metros')
    $('advance').setAttribute('aria-label','+25 m · Avanzar 25 metros')
  }
  if(mode==='paseo'&&!streets)active=stops.findIndex(s=>s.id==='malecon')
  const avenue=stops.findIndex(s=>s.stations)
  const views=stops[avenue]?.stations??[]
  let slot=active===avenue?Math.max(0,views.findIndex(v=>v.id===args.get('tramo'))):0
  const station=()=>active===avenue?slot:0
  const following=()=>mode==='paseo'||mode==='eje'
  let along=Math.max(0,Math.min(map.revu?.metres??0,Math.round(Number(args.get('m'))||0)))
  const current=()=>{
    const s=stops[active]
    if(mode==='historia')return {...s,...s.past}
    const view=s.stations?.[slot]
    if(!view)return s
    return {...s,at:view.at,osm:view.osm,text:view.text??s.text,evidence:view.evidence??s.evidence,status:view.status}
  }
  views.forEach((v,i)=>{row('option',(i+1)+' · '+v.label,$('site')).value=v.id})
  function chooseSite(i) {
    if(active!==avenue||!views[i])return
    go(avenue,mode==='eje'?(onMap?'mapa':'tour'):mode==='general'?'tour':mode,i)
  }
  $('prev-site').onclick=()=>chooseSite(slot-1)
  $('next-site').onclick=()=>chooseSite(slot+1)
  $('site').onchange=e=>chooseSite(views.findIndex(v=>v.id===e.target.value))
  function showAvenue() {
    const v=views[slot]
    $('avenue').hidden=active!==avenue
    if(active!==avenue)return
    $('site').value=v.id
    $('prev-site').disabled=slot===0
    $('next-site').disabled=slot===views.length-1
    $('axis').hidden=mode!=='eje'
    $('follow').setAttribute('aria-pressed',String(mode==='eje'))
    $('follow').textContent=mode==='eje'?'Ver punto':'Recorrer '+map.revu.metres+' m'
    $('distance').textContent=mode==='eje'?along+' / '+map.revu.metres+' m':v.cross+' · '+v.metres+' m'
    $('axis-m').max=map.revu.metres
    $('reverse').hidden=onMap
  }
  $('follow').onclick=()=>{
    if(mode==='eje')return chooseSite(slot)
    walkOnMap=onMap
    along=views[slot].metres
    backwards=along>map.revu.metres*.8
    go(avenue,'eje')
  }
  function follow(target=along) {
    along=Math.round(Math.max(0,Math.min(map.revu.metres,target)))
    $('axis-m').value=along
    $('axis-m').setAttribute('aria-valuetext',along+' metros desde Primera')
    $('reverse').textContent=backwards?'Ver sur':'Ver norte'
    $('axis-minus').disabled=!along
    $('axis-plus').disabled=along===map.revu.metres
    slot=views.reduce((n,v,i)=>Math.abs(v.metres-along)<Math.abs(views[n].metres-along)?i:n,0)
    showAvenue()
    const point=engine().fly(along,backwards)
    if(!onMap)locator(point)
    syncUrl()
  }
  $('axis-m').oninput=e=>follow(e.target.valueAsNumber)
  $('reverse').onclick=()=>{backwards=!backwards;follow()}
  $('axis-minus').onclick=()=>follow(along-25)
  $('axis-plus').onclick=()=>follow(along+25)
  let walkOnMap=args.get('plano')==='1', backwards=args.get('rumbo')===(streets?'inverso':'norte')
  let metres=Math.max(0,Math.min(map.walk?.metres??0,Math.round(Number(args.get('m')??(streets?map.walk.stops[active].metres:0))||0)))
  let colored=args.get('alturas')==='1',world=null,onMap=false
  const flat=$('flat'),canvas=$('world')
  const fallback=args.get('motor')==='2d'
  const linkBase=sourceHome+'/blob/'+area.branch+'/'
  const published=s=>s.status?s.status:mode==='historia'?'Reconstrucción · dimensiones aproximadas':map.walk&&!s.model?'Sendero virtual · verifica el acceso en sitio':s.measuredHeight?'Altura publicada · '+s.measuredHeight+' m':'Altura aproximada · estudio visual'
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
    const s=current()
    const history=Boolean(stops[active].past&&!onMap&&world)
    $('era').hidden=!history
    $('era').textContent=mode==='historia'?'Volver al conjunto actual':'Ver El Toreo de 1957–2007'
    $('era').setAttribute('aria-pressed',String(mode==='historia'))
    $('along').hidden=!map.walk||Boolean(!streets&&s.ground&&world&&!onMap)
    $('along').textContent=mode==='paseo'?(streets?'Ver parada':'Salir del paseo'):streets?'Recorrer':onMap?'Recorrer línea':'Caminar'
    $('coastbar').hidden=mode!=='paseo'
    stage.classList.toggle('strolling',mode==='paseo')
    if(mode==='paseo') updateMetres()
    document.title=s.name+' · '+area.name+' · Atlas en relieve 3D'
    $('counter').textContent=two(active+1)+' / '+two(stops.length)
    $('title').textContent=s.name
    $('district').textContent=two(active+1)+' / '+two(stops.length)+'  ·  '+s.district
    stage.classList.toggle('avenue',active===avenue)
    stage.classList.toggle('flying',mode==='eje')
    showAvenue()
    $('story').hidden=mode==='eje'
    $('story').textContent=mode==='paseo'&&streets?area.lesson:s.text
    $('measure').textContent=mode==='paseo'&&streets?'Recorrido virtual · '+pretty(map.walk.metres)+' m':mode==='eje'?'Vuelo virtual · hay tramos con tráfico':published(s)
    $('measure').classList.toggle('published',Boolean(s.measuredHeight))
    if(area.neighbors?.[s.id]) {
      const i=stops.findIndex(t=>t.id===area.neighbors[s.id])
      const jump=row('button','Ver '+stops[i].name,$('measure'),'neighbor')
      jump.onclick=()=>{
        go(i,onMap?'mapa':mode==='calle'?'calle':'tour')
        $('measure').querySelector('.neighbor')?.focus({preventScroll:true})
      }
    }
    $('scope-label').textContent='Datos de '+area.name
    $('street').hidden=Boolean(mode==='historia'||following())||!(s.ground&&!onMap&&mode!=='general'&&world)
    $('street').querySelector('span').textContent=mode==='calle'?'Vista oblicua':streets?'A ras de calle':s.groundLabel??'Desde la plaza'
    if(streets)$('street').title=mode==='calle'?'Vista oblicua':s.groundLabel
    $('map-mode').setAttribute('aria-pressed',String(onMap))
    $('tour-mode').setAttribute('aria-pressed',String(!onMap))
    $('tour-mode').disabled=!world&&!lost
    $('data-mode').setAttribute('aria-pressed',String(colored))
    $('legend').hidden=!colored
    $('overview').hidden=onMap
    $('north').hidden=onMap
    $('overview').querySelector('span').firstChild.textContent=mode==='general'?'Ver parada ':'Vista general '
    $('next').firstChild.textContent=active===stops.length-1?'Volver al inicio ':'Siguiente parada '
    for(let i=0;i<entries.length;i++) entries[i].setAttribute('aria-current',String(i===active))
    $('panel').scrollTop=0
    syncUrl()
  }
  let lastWalkURL=-Infinity, pendingURL
  function syncUrl() {
    clearTimeout(pendingURL)
    // Keep scrubbing smooth and stay within mobile History API limits.
    if(following()&&!$('region').open) {
      const left=350-(performance.now()-lastWalkURL)
      if(left>0) {
        pendingURL=setTimeout(syncUrl,Math.ceil(left))
        return
      }
      lastWalkURL=performance.now()
    }
    const s=stops[active]
    if(!archive||location.protocol!=='file:') {
      const u=new URL(location.href)
      u.searchParams.set('lugar',base.id)
      if(area.parent)u.searchParams.set('zona','playas')
      else u.searchParams.delete('zona')
      if(following()&&walkOnMap)u.searchParams.set('plano','1')
      else u.searchParams.delete('plano')
      if(following())u.searchParams.set('m',String(mode==='eje'?along:metres))
      else u.searchParams.delete('m')
      if(following()&&backwards)u.searchParams.set('rumbo',streets?'inverso':'norte')
      else u.searchParams.delete('rumbo')
      u.searchParams.set('parada',s.id)
      if(s.stations&&slot&&mode!=='eje')u.searchParams.set('tramo',views[slot].id)
      else u.searchParams.delete('tramo')
      if($('region').open)u.searchParams.set('vista','region')
      else if(mode==='tour') u.searchParams.delete('vista')
      else u.searchParams.set('vista',mode)
      if(colored)u.searchParams.set('alturas','1')
      else u.searchParams.delete('alturas')
      if(u.href!==location.href)history.replaceState(null,'',u)
    }
  }
  // The previous step keeps the address of the stop it was opened from.
  addEventListener('popstate',()=>syncUrl())
  const inspectionBack=closeWithBack(()=>showInspection(false))
  function showInspection(open) {
    $('inspection').hidden=!open
    inspectionBack(open)
  }
  function inspect(item,x,z) {
    showInspection(true)
    const where=land.from(x,z)
    let desc='',kind=coord(where)
    const parcel=!item&&parcelAt(map,x,z)
    if(item) {
      const [id,dm,method]=item
      kind=(dm?dm/10+' m · ':'')+heightKey[method][0]
      desc=coord(where)
      if(streets)desc+=' · '+({m:'Microsoft',g:'Google Research',w:'OSM'}[id[0]]??'')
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
  const shared={land,map,area,report,station,chooseSite,
    select:(i,j)=>go(i,'tour',j??0),inspect,location:position,load:asset}
  const plan=makeFlat({...shared,canvas:flat})
  const locator=makeLocator($('inset'),map)
  const inset=()=>{
    const anchor=land.anchors[active]
    locator(slot?anchor.views[slot-1]:anchor)
  }
  function setView() {
    onMap=mode==='mapa'||(following()&&walkOnMap)||!world
    canvas.hidden=onMap;flat.hidden=!onMap
    stage.classList.toggle('plan',onMap)
    display()
  }
  const engine=()=>onMap?plan:world
  function go(i,view='tour',j) {
    const next=(i+stops.length)%stops.length
    slot=next===avenue?(j??(active===avenue?slot:0)):0
    active=next
    mode=view
    showInspection(false)
    const was=onMap
    setView()
    if(was!==onMap) {
      engine().resize()
      engine().dataView(colored)
    }
    if(!onMap&&mode!=='eje')inset()
    if(mode==='eje')follow()
    else if(mode==='paseo') moveAlong()
    else engine().navigate(active,mode,was!==onMap)
  }
  function updateMetres() {
    $('metres').max=String(map.walk.metres)
    $('metres').value=String(metres)
    $('readout').textContent=metres.toLocaleString('es-MX')+' / '+map.walk.metres.toLocaleString('es-MX')+' m'
    if(streets) {
      const section=map.walk.sections.findLast(q=>q.metres<=metres)
      const name=section?.name?.replace(/^(Calle |Avenida Licenciado )/,'')||'Tramo sin nombre'
      $('coastbar').querySelector('label').textContent=name
      $('metres').setAttribute('aria-valuetext',metres+' metros desde '+stops[0].name+', '+name)
      $('flip').textContent=backwards?'Regreso':'Ida'
      $('flip').setAttribute('aria-label',backwards?'Regreso · Mirar hacia adelante':'Ida · Mirar hacia atrás')
    } else {
    $('metres').setAttribute('aria-valuetext',metres+' metros desde el norte')
    $('flip').textContent=backwards?'Norte ↕':'Sur ↕'
    $('flip').setAttribute('aria-label',backwards?'Norte ↕ · Mirar al sur':'Sur ↕ · Mirar al norte')
    }
    $('flip').hidden=onMap
    $('rewind').disabled=metres<=0
    $('advance').disabled=metres>=map.walk.metres
  }
  function moveAlong(target=metres) {
    metres=Math.max(0,Math.min(map.walk.metres,target))
    if(streets) {
      const delta=v=>Math.min(Math.abs(v.metres-metres),map.walk.loop?map.walk.metres-metres+v.metres:Infinity)
      const index=map.walk.stops.reduce((k,v,i)=>delta(v)<delta(map.walk.stops[k])?i:k,0)
      if(index!==active) {
        active=index
        display()
      }
    }
    updateMetres()
    const marker=engine().stroll(metres,backwards,active)
    if(streets&&!onMap&&marker)locator(marker)
    syncUrl()
  }
  $('era').onclick=()=>go(active,mode==='historia'?'tour':'historia')
  $('along').onclick=()=>{
    walkOnMap=onMap
    if(streets) {
      if(mode!=='paseo') {
        metres=map.walk.stops[active].metres
        backwards=metres===map.walk.metres
      }
      go(active,mode==='paseo'?(onMap?'mapa':'calle'):'paseo')
    } else go(stops.findIndex(s=>s.id==='malecon'),mode==='paseo'?(onMap?'mapa':'tour'):'paseo')
  }
  $('metres').oninput=e=>moveAlong(Number(e.target.value))
  $('advance').onclick=()=>moveAlong(metres+25)
  $('rewind').onclick=()=>moveAlong(metres-25)
  $('flip').onclick=()=>{backwards=!backwards;moveAlong()}
  $('next').onclick=()=>go(active+1)
  $('back').onclick=()=>go(active-1)
  $('tour-open').onclick=()=>modalPage('Recorrido por '+area.name,()=>{
    row('p',area.description)
    if(link)row('button',linkTitle+' →',content,'eta').onclick=()=>visit(link.id)
    stops.forEach((s,i)=>entry(s,i,content,true))
    row('button','Datos de la zona',content,'textbutton').onclick=scope
    if(multiple)row('button','Mapa regional y perfiles de elevación',content,'textbutton').onclick=()=>{modal.close();showRegion()}
  })
  function usePlan(plan) {
    if(following()) {
      walkOnMap=plan
      go(active,mode)
    } else go(active,plan?'mapa':'tour')
  }
  $('tour-mode').onclick=()=>{
    usePlan(false)
    if(lost)location.reload()
  }
  $('street').onclick=()=>go(active,mode==='calle'?'tour':'calle')
  $('overview').onclick=()=>go(active,mode==='general'?'tour':'general')
  $('map-mode').onclick=()=>usePlan(true)
  $('data-mode').onclick=()=>{
    colored=!colored
    display()
    engine().dataView(colored)
  }
  $('plus').onclick=()=>engine().zoom(.72)
  $('minus').onclick=()=>engine().zoom(1/.72)
  $('north').onclick=()=>world?.north()
  $('center').onclick=()=>go(active,mode)
  $('unpick').onclick=()=>showInspection(false)
  function scope() {
    modalPage('Datos de '+area.name,()=>{
      row('p',area.date+' · '+area.revision,content,'eyebrow')
      row('p',area.scope)
      if(area.history) {
        row('p',area.history)
        url('Historia municipal',area.historySource)
      }
      if(area.context) {
        const img=row('img','')
        img.alt=area.context.alt
        if(area.neighbors)row('p','Las paradas 1 y 6 comparten la entrada de La Chinesca. En este plano regional, el número 1 sitúa a ambas.')
        img.src=archive?'data:image/svg+xml;base64,'+archive[area.context.path]:'./'+area.context.path
      }
      const list=row('dl','')
      const add=(label,val)=>{row('dt',label,list);row('dd',val,list)}
      add('Huellas en la capa base',pretty(stats.footprints))
      add('Tramos de calle y camino',pretty(stats.roads))
      if(streets) {
        add('Clave de localidad',area.locality)
        add('Localidad en 2020',pretty(area.population)+' hab.')
        add('Eje del recorrido',pretty(map.walk.metres)+' m')
        add('Huellas de OSM',pretty(stats.outlines.w))
        add('Huellas de Microsoft',pretty(stats.outlines.m))
        add('Huellas de Google Research',pretty(stats.outlines.g))
      }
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
      if(map.revu) {
        row('h3','Lectura de La Revu')
        row('p','El eje mide unos '+map.revu.metres+' m entre Primera e Hidalgo. En el mapa, la línea verde discontinua distingue los '+map.revu.pedestrian+' m que figuran como peatonales, de Díaz Mirón a Galeana. La línea terracota sigue la vialidad. Verifica el paso en sitio.')
        url('Eje, accesos y procedencia de las alturas',linkBase+'sources/tijuana/revolucion.md')
      }
      if(streets) {
        row('h3','Calles y edificios')
        row('p',area.lesson+' La ruta une nodos compartidos en OpenStreetMap. Algunas calles tienen tránsito vehicular.')
        row('p','La capa de Google Research completa huecos. Las detecciones con puntuación de 0.70 a menos de 0.843 sólo aparecen donde el modelo de 2023 también estima una altura. Hay sitios sin cobertura. Los modelos de las paradas sustituyen sus huellas en la capa base.')
        url('Trazado y tramos en OpenStreetMap',linkBase+'sources/'+area.id+'/streets.json')
      } else if(map.walk)row('p','La espuma dibujada en el mar es ilustrativa. No representa profundidad, oleaje ni mareas. Los faroles y la baranda recrean referencias anteriores a las obras.')
      if(map.sea?.length)row('p','La malla original incluye valores bajo el mar. En la vista, la superficie marina se lleva a cero y se conservan los muelles cartografiados. Las celdas costeras mezclan tierra y agua. La maqueta no representa mareas ni profundidades.')
      if(area.temporal) row('p','Open Buildings estima alturas sobre el terreno en 2023. Cada cifra es la mediana redondeada de las celdas de 4 m con señal suficiente dentro de la huella. La cobertura cambia entre fechas y puede omitir edificios o confundir techos vecinos.')
      if(area.footprintTiles) row('p','Las huellas de Microsoft complementan las del mapa colaborativo. Se descartan las detecciones que se cruzan con otras construcciones o con el eje de una calle.')
      row('p','La malla de elevación se suaviza en los cimientos para asentar los modelos. Usa la vista como guía visual. Los valores de relieve proceden de la malla original.')
      if(stats.mappedTrees) row('p','Los árboles usan ubicaciones individuales de OSM. Su altura y su copa son símbolos gráficos. En las vistas de calle se atenúan los árboles cercanos que tapan el centro de la imagen. Solo se usa el símbolo de palmera cuando existe información botánica suficiente.')
      row('h3','Datos y licencias')
      url(dataCredit,osmCredit)
      url('Mapzen Terrain Tiles · Skadi, USGS y NOAA','https://github.com/tilezen/joerd/blob/master/docs/attribution.md')
      url('Fuente INEGI · Relieve continental 2016','https://www.inegi.org.mx/inegi/terminos.html')
      for(const credit of area.extraCredits??[]) url(credit.name,credit.url)
      url('Código, modelos y avisos de licencia',linkBase+'NOTICES.md')
      url('Ficha de fuentes y descargas',linkBase+(area.assetReceipt??'review/'+area.id+'/assets.json'))
      if(area.neighbors)url('El Cocinero Chino · ubicación y autoría',linkBase+'sources/mexicali/cocinero.md')
      if(area.extension&&area.id==='tijuana')url('Controles de Tijuana y capas históricas',linkBase+'sources/tijuana/extension.md')
      url('Datos abiertos y versiones',sourceHome+'/tree/'+area.branch+'/sources/'+area.id)
    })
  }
  $('credits').onclick=$('scope').onclick=scope
  if(streets)$('credits').textContent='INEGI · Microsoft · Google · Fuentes'
  else if(area.extraCredits)$('credits').textContent+=' · '+area.extraCredits.map(c=>c.short).join(' · ')
  $('sources').onclick=()=>{
    const s=current()
    modalPage(s.name,()=>{
      if(s.stations) {
        row('h3',views[slot].label+' · '+views[slot].cross)
        url('Controles de La Revu y límites de la reconstrucción',linkBase+'sources/tijuana/revolucion.md')
      }
      row('p',coord(s.at),content,'eyebrow')
      row('p',published(s))
      row('p',s.evidence??'La posición proviene de la cartografía abierta. El modelo recrea volúmenes y acabados a partir de referencias públicas. Las fotos se enlazan para comparar.')
      row('p',s.credit)
      url((mode==='historia'?'Manzana actual · ':'Geometría de referencia · ')+s.osm,'https://www.openstreetmap.org/'+(s.osm.startsWith('n')?'node':'way')+'/'+s.osm.slice(1))
      for(const [n,a] of s.sources.entries()) {
        if(s.sourceLabels?.[n]) {
          if(a!=='https://www.openstreetmap.org/node/'+s.osm.slice(1))url(s.sourceLabels[n],a)
          continue
        }
        const u=new URL(a)
        const name=decodeURIComponent(u.pathname.split('/').at(-1)).replaceAll('_',' ').replace(/^File:/,'')
        url(u.hostname.replace('www.','')+(name?' · '+name:'')+(u.hash?' · '+u.hash.replace('#page=','pág. '):''),a)
      }
      if(s.representation==='map-symbol')url('Símbolo, ubicación y autoría',linkBase+'sources/mexicali/cocinero.md')
      else url('Modelo original y atribuciones',linkBase+(area.assetReceipt??'review/'+area.id+'/assets.json'))
      row('button','Ver datos de '+area.name,content,'textbutton').onclick=scope
    })
  }
  $('help').onclick=()=>modalPage('Cómo explorar',()=>{
    if(multiple) {
      row('h3','Compara los recorridos')
      row('p','Toca el nombre del atlas o selecciona Mapa regional en la lista de lugares. Elige entre Baja California y Jalisco y Zacatecas. El perfil muestra el relieve de oeste a este.')
      row('button','Abrir mapa regional',content,'textbutton').onclick=()=>{modal.close();showRegion()}
    }
    if(map.revu) {
      row('h3','Explora La Revu')
      row('p','En Avenida Revolución, elige un punto de la lista o usa las flechas junto a su nombre. Vista de calle permite mirar la fachada. En Mapa, toca el nombre de un punto. Recorrer 925 m permite avanzar por el eje con la barra o en saltos de 25 m. Las distancias se cuentan desde Primera.')
      row('button','Ir a la avenida',content,'textbutton').onclick=()=>{modal.close();go(avenue,'tour',0)}
    }
    row('h3','Gira y acerca')
    row('p','En 3D, arrastra para girar. Desliza con dos dedos o con el botón derecho para mover el centro. Usa la rueda, dos dedos o los botones de zoom para acercarte.')
    row('h3',map.sector?'Recorre la región':'Recorre la ciudad')
    if(map.sector)row('p','El mapa marca el sector de 2018 con una línea discontinua color vino. Las áreas verdes incluyen los viñedos. Acércate y toca una parcela para consultar el uso de suelo de OSM.')
    row('p','Elige una parada en el recorrido. En el mapa, toca un número para abrir la vista correspondiente. Toca un edificio para consultar su altura o el suelo para conocer su elevación.')
    if(streets) {
      row('h3','Recorrido virtual')
      row('p','A ras de calle muestra la parada desde un punto del trazado. Recorrer permite avanzar sobre la línea del mapa. Usa la barra de distancia, los saltos de 25 m o las flechas ↑ y ↓. Ida y Regreso giran la mirada. Ver parada abre la más próxima a lo largo del recorrido.')
      row('p','El recorrido sigue ejes de calles y andadores. No comprueba la existencia de banquetas, el sentido de circulación ni la seguridad del paso.')
    } else if(map.walk) {
      row('h3','Paseo virtual')
      row('p','Caminar sigue el trazo del malecón. Arrastra la barra o usa los botones de 25 m. Sur y Norte cambian la dirección de la mirada. Usa Mapa o 3D para conservar tu posición. Con la vista enfocada, ↑ y ↓ recorren un metro en la dirección de la mirada o en sentido contrario. Agrega Mayús para avanzar 25 m. El mapa siempre señala la distancia desde el norte. Los peldaños no indican acceso ni condiciones de obra.')
    }
    if(stops.some(s=>s.past))row('p','En El Toreo, cambia de época para ver la plaza histórica en su manzana. Solo se sustituye el conjunto actual de esa manzana.')
    row('h3','Teclado')
    row('p','Con el mapa enfocado, usa las flechas para moverte, A y D para girar, + y − para acercar o alejar y 0 para volver al encuadre. Las teclas 1 a '+stops.length+' eligen una parada. Esc cierra una ficha.')
    if(!world)row('p','Esta sesión usa la vista 2D. Para ver las maquetas, abre la página con WebGL 2 habilitado.')
    row('button','Datos, fuentes y licencias',content,'textbutton').onclick=scope
  })
  document.addEventListener('keydown',e=>{
    if(modal.open||$('region').open||e.altKey||e.metaKey||e.ctrlKey||e.target.tagName==='SELECT')return
    if(e.key==='?')$('help').click()
    if(e.key==='Escape')$('unpick').click()
    if(/^[1-9]$/.test(e.key)&&Number(e.key)<=stops.length&&!['INPUT','SELECT'].includes(e.target.tagName))go(Number(e.key)-1)
    if(e.target!==flat&&e.target!==canvas)return
    if(following()&&(e.key==='ArrowUp'||e.key==='ArrowDown')) {
      e.preventDefault()
      const dir=backwards&&!onMap?-1:1
      const delta=(e.key==='ArrowUp'?dir:-dir)*(e.shiftKey?25:1)
      return mode==='eje'?follow(along+delta):moveAlong(metres+delta)
    }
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
    if(mode==='historia') mode='tour'
    setView()
    plan.dataView(colored)
    if(mode==='eje')follow()
    else if(mode==='paseo')moveAlong()
    else plan.navigate(active,mode)
    report('ready',performance.now())
    ticks.renderer='2D'
    $('tour-mode').title=fallback?'Vista 2D seleccionada':'WebGL 2 no disponible'
    if(fallback)return notice('')
    notice('Vista 2D · WebGL 2 no disponible')
    setTimeout(()=>notice(''),3500)
  }
  // A phone short on memory takes WebGL away, usually while another app is open, and returns it soon after.
  // The 2D map takes over when it doesn't. Nobody is waiting while the page is hidden.
  let kept,lost=false,patience
  function waitForWebGL() {
    clearTimeout(patience)
    if(lost&&world&&!document.hidden)patience=setTimeout(downgrade,4000)
  }
  document.addEventListener('visibilitychange',waitForWebGL)
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    lost=true
    notice('Trazando calles y edificios…')
    waitForWebGL()
  })
  canvas.addEventListener('webglcontextrestored',()=>{
    lost=false
    notice('')
    waitForWebGL()
    if(world)return
    world=kept
    ticks.renderer='WebGL2'
    $('tour-mode').title=''
    go(active,mode)
  })
  window.atlasMetrics=()=>({...ticks,id:area.id,stop:stops[active].id,mode,...(map.walk&&{metres,backwards}),
    ...(active===avenue&&{station:views[slot].id,stationM:views[slot].metres}),
    ...(mode==='eje'&&{metres:along,backwards}),
    ...(onMap&&{mapTargets:plan.targets()}),...world?.metrics(),classified:colored,heapBytes:performance.memory?.usedJSHeapSize})
  if(multiple&&args.get('vista')==='region') showRegion()
  if(fallback||!canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'}))return downgrade()
  notice('Trazando calles y edificios…')
  world=kept=createWorld({...shared,canvas})
  ticks.renderer='WebGL2'
  setView()
  if(onMap){plan.dataView(colored);plan.navigate(active,mode)}
  await world.start(active,mode,colored)
  if(mode==='eje')follow()
  else if(mode==='paseo')moveAlong()
  if(!onMap&&mode!=='eje'&&!(streets&&mode==='paseo')) inset()
}
init().catch(e=>{
  console.error(e)
  notice('No se pudo abrir el atlas. Vuelve a cargar la página.')
})
