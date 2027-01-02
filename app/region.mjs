/** A single east–west slice. Input rows go from north to south. */
export function section(meta, grid, row) {
  const [cols,rows] = meta.size
  if(!Number.isInteger(row) || row<0 || row>=rows || grid.length!==cols*rows) throw new Error('Invalid terrain row')
  const [low,high]=meta.profile??[0,2000]
  const bottom=meta.bbox[1], top=meta.bbox[3]
  const lat = (top - (row+.5) * (top-bottom)/rows).toFixed(meta.stepMeters<100?4:3)
  let min=Infinity, max=-Infinity, count=0, start=null, fill='', line=''
  for(let i=0;i<cols;i++) {
    const h=grid[row*cols+i], x=i+.5
    if(h===meta.noData) {
      if(start!==null) fill+='L'+(x-1)+' 123H'+start+'Z'
      start=null
      continue
    }
    const y=(117-(h-low)*110/(high-low)).toFixed(1)
    const pt=(start===null?'M':'L')+x+' '+y
    fill+=pt
    line+=pt
    min=Math.min(min,h);max=Math.max(max,h);count++
    if(start===null) start=x
  }
  if(start!==null) fill+='L'+(cols-.5)+' 123H'+start+'Z'
  return {lat, count, line, fill, min:count?min:null, max:count?max:null}
}

const $ = id => document.getElementById(id)
const number = n => n.toLocaleString('es-MX')
const scale = h => h<0 ? '−'+number(-h) : number(h)

export const regions = {
  norte:{title:'Norte de Baja California',label:'Baja California',
    alt:'Tijuana y Playas de Rosarito al noroeste, Ensenada al sur del Valle de Guadalupe y Mexicali al noreste.',
    note:'Los puntos rojos marcan los centros. El trazo oscuro sigue la zona de estudio.'},
  occidente:{title:'Altos de Jalisco y sur de Zacatecas',label:'Jalisco y Zacatecas',
    alt:'Nochistlán de Mejía, Zacatecas, al suroeste de Teocaltiche, Jalisco. Los recuadros muestran la cobertura del atlas.',
    note:'Los recuadros marcan la cobertura de los recorridos. El relieve se extiende a ambos lados del límite estatal.'}
}

export function regional({catalog,area,file,read,visit}) {
  const dialog=$('region'), range=$('latitude'), sheet=$('relief-map')
  const tabs=$('region-choices'), list=$('region-links'), progress=$('region-progress')
  const collection=a=>a.collection??'norte'
  const cache=new Map(), available=[...new Set(catalog.map(collection))]
  let current=collection(area), serial=0
  $('close-region').onclick=()=>dialog.close()
  tabs.hidden=available.length===1
  for(const key of available) {
    const button=document.createElement('button')
    button.textContent=regions[key].label
    button.dataset.region=key
    button.onclick=()=>select(key)
    tabs.append(button)
  }
  function showList(key) {
    const group=catalog.filter(a=>collection(a)===key)
    const sites=group.reduce((n,a)=>n+a.stops.length+(a.districts??[]).reduce((sum,d)=>sum+d.stops.length,0),0)
    $('region-kicker').textContent=group.length+' recorridos · '+sites+' paradas'
    $('region-title').textContent=regions[key].title
    $('region-note').textContent=regions[key].note
    $('region-source').href='https://github.com/chekos/baja-california-3d/tree/main/sources/'+key
    for(const b of tabs.children)b.setAttribute('aria-pressed',String(b.dataset.region===key))
    list.replaceChildren()
    for(const a of group) {
      const b=document.createElement('button')
      b.dataset.area=a.id
      const title=document.createElement('strong')
      title.textContent=a.name
      const info=document.createElement('span')
      info.textContent=(a.state?a.state+' · ':'')+number(a.stats.footprints)+' huellas · '+a.reach/500+' km de lado'
      const arrow=document.createElement('i')
      arrow.setAttribute('aria-hidden','true')
      arrow.textContent='→'
      b.append(title,info,arrow)
      if((area.parent??area.id)===a.id)b.setAttribute('aria-current','location')
      b.onclick=()=>{
        dialog.close()
        if(area.id!==a.id)visit(a.id)
      }
      list.append(b)
    }
  }
  async function load(key) {
    const dir=key+'/'
    const [meta,raw,svg]=await Promise.all([read(dir+'manifest.json'),file(dir+key+'.bin'),file(dir+key+'.svg')])
    const [cols,rows]=meta.size
    const bytes=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    if(bytes.byteLength!==cols*rows*2)throw Error('Unexpected terrain size')
    const view=new DataView(bytes)
    const z=Int16Array.from({length:cols*rows},(_,i)=>view.getInt16(i*2,true))
    return {meta,z,svg}
  }
  async function select(key) {
    const id=++serial
    current=key
    showList(key)
    $('terrain').hidden=true
    progress.textContent='Leyendo la malla de elevación…'
    progress.hidden=false
    try {
      if(!cache.has(key))cache.set(key,load(key))
      const {meta,z,svg}=await cache.get(key)
      if(id!==serial)return
      const [cols,rows]=meta.size
      const start=meta.labels.find(s=>s.id===(area.parent??area.id))??meta.labels[0]
      const img=$('relief')
      const src=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}))
      img.alt=regions[key].alt
      img.src=src
      try {await img.decode()} finally {URL.revokeObjectURL(src)}
      if(id!==serial)return
      const [low,high]=meta.profile??[0,2000]
      ;[high,(high+low)/2,low].forEach((value,i)=>dialog.querySelectorAll('.profile-tick')[i].textContent=number(value)+' m')
      $('section-note').textContent='Mueve el control o toca el mapa para cambiar la latitud. Una muestra cada '+meta.stepMeters+' m.'+
        (key==='norte'?' Los espacios en blanco quedan fuera de la malla terrestre.':' El perfil comienza a '+number(low)+' m de altitud.')
      const first=Math.floor(z.findIndex(x=>x!==meta.noData)/cols)
      range.min=0;range.max=rows-1-first
      function paint(row) {
        const y=Math.max(first,Math.min(row,rows-1))
        const {lat,min,max,line,fill,count}=section(meta,z,y)
        range.value=rows-y-1
        const caption=count?scale(min)+' a '+scale(max)+' m':'Sin muestras'
        $('cut').style.top=(y+.5)/rows*100+'%'
        $('current-lat').textContent=lat+'° N'
        range.setAttribute('aria-valuetext',lat+' grados norte, '+caption)
        $('ridge').setAttribute('d',line)
        $('ridge-fill').setAttribute('d',fill)
        $('transect').setAttribute('aria-label','Perfil de '+number(cols*meta.stepMeters/1000)+' km a '+lat+' grados norte, '+number(count)+' muestras, '+caption)
        $('range').textContent=caption
      }
      range.oninput=()=>paint(rows-1-Number(range.value))
      sheet.onclick=e=>{
        const rect=img.getBoundingClientRect()
        paint(Math.floor(rows*(e.clientY-rect.top)/rect.height))
      }
      paint(Math.floor(start.point[1]))
      progress.hidden=true
      $('terrain').hidden=false
    } catch {
      if(id!==serial)return
      cache.delete(key)
      progress.textContent='El perfil no está disponible. Puedes abrir los recorridos desde la lista.'
    }
  }
  return function show() {
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
    if($('terrain').hidden)return select(current)
  }
}
