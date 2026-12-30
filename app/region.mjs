/** A single east–west slice. Input rows go from north to south. */
export function section(meta, grid, row) {
  const [cols,rows] = meta.size
  if(!Number.isInteger(row) || row<0 || row>=rows || grid.length!==cols*rows) throw new Error('Invalid terrain row')
  const bottom=meta.bbox[1], top=meta.bbox[3]
  const lat = (top - (row+.5) * (top-bottom)/rows).toFixed(3)
  let min=Infinity, max=-Infinity, count=0, start=null, fill='', line=''
  for(let i=0;i<cols;i++) {
    const h=grid[row*cols+i], x=i+.5
    if(h===meta.noData) {
      if(start!==null) fill+='L'+(x-1)+' 123H'+start+'Z'
      start=null
      continue
    }
    const y=(117-h*.055).toFixed(1)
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

export function regional({catalog,area,file,read,visit}) {
  const dialog=$('region'), range=$('latitude'), sheet=$('relief-map')
  let pending
  const sites = catalog.reduce((sum,c)=>sum+c.stops.length+(c.districts??[]).reduce((n,d)=>n+d.stops.length,0),0)
  $('region-kicker').textContent=catalog.length+' recorridos · '+sites+' paradas'
  $('close-region').onclick=()=>dialog.close()
  for(const a of catalog) {
    const b=document.createElement('button')
    b.dataset.area=a.id
    const title=document.createElement('strong')
    title.textContent=a.name
    const info=document.createElement('span')
    info.textContent=number(a.stats.footprints)+' huellas · '+a.reach/500+' km de lado'
    const arrow=document.createElement('i')
    arrow.setAttribute('aria-hidden','true')
    arrow.textContent='→'
    b.append(title,info,arrow)
    if((area.parent??area.id)===a.id)b.setAttribute('aria-current','location')
    b.onclick=()=>{
      dialog.close()
      if(area.id!==a.id) visit(a.id)
    }
    $('region-links').append(b)
  }
  async function load() {
    const [meta,raw,svg]=await Promise.all([
      read('norte/manifest.json'),file('norte/norte.bin'),file('norte/norte.svg')
    ])
    const [cols,rows]=meta.size
    const bytes=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    const view=new DataView(bytes)
    const z=Int16Array.from({length:cols*rows},(_,i)=>view.getInt16(i*2,true))
    const start=meta.labels.find(s=>s.id===(area.parent??area.id))
    const img=$('relief')
    const src=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}))
    img.src=src
    try {await img.decode()} finally {URL.revokeObjectURL(src)}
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
    paint(start?Math.floor(start.point[1]):Math.floor(rows/2))
    $('region-progress').hidden=true
    $('terrain').hidden=false
  }
  return function show() {
    if(!dialog.open) dialog.showModal()
    dialog.scrollTop=0
    pending??=load().catch(()=>{
      pending=null
      $('region-progress').textContent='El perfil no está disponible. Puedes abrir los recorridos desde la lista.'
    })
    return pending
  }
}
