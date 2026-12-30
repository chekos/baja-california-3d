// Only HTML routes invoke this Worker. All map assets remain static and byte-identical.
const root = 'https://atlas.bns.studio/'
const fallbackTitle = 'Baja California 3D · Atlas interactivo'
const fallbackDesc = 'Recorre Tijuana, Mexicali, Ensenada, Playas de Rosarito y Valle de Guadalupe en 3D: mapas de datos abiertos, maquetas originales y recorridos por sus lugares emblemáticos.'
const fallbackAlt = 'Ilustración de cinco maquetas de Tijuana, Mexicali, Ensenada, Playas de Rosarito y Valle de Guadalupe.'
const fallbackImg = root+'social/atlas-regional-diorama-v3.png'
const cecut = {title:'La Bola del CECUT · Tijuana | Baja California 3D',desc:'Explora en 3D La Bola del CECUT, sus fuentes y el Centro Cultural Tijuana en el atlas interactivo de Baja California.',image:root+'social/atlas-cecut-diorama-v3.png',alt:'Ilustración del modelo tridimensional de La Bola del CECUT y su explanada en Tijuana.',url:root+'?lugar=tijuana&parada=cecut'}
export function pickCard(url) {
  const p = new URL(url).searchParams
  // Only a known single-value route is allowed to select the landmark.
  if(p.getAll('lugar').length===1 && p.get('lugar')==='tijuana' &&
     p.getAll('parada').length===1 && p.get('parada')==='cecut' && !p.has('zona')) return cecut
  return {title:fallbackTitle,desc:fallbackDesc,image:fallbackImg,alt:fallbackAlt,url:root}
}
export function htmlFor(html,url) {
  const card=pickCard(url)
  // Replace only existing checked-in literal metadata values in the HTML head.
  const end=html.indexOf('</head>'); if(end<0) return html
  const originalHead=html.slice(0,end)
  const head=originalHead.replaceAll(fallbackTitle,card.title)
    .replaceAll(fallbackDesc,card.desc).replaceAll(fallbackImg,card.image).replaceAll(fallbackAlt,card.alt)
    .replaceAll('rel="canonical" href="'+root+'"','rel="canonical" href="'+card.url.replaceAll('&','&amp;')+'"')
    .replaceAll('property="og:url" content="'+root+'"','property="og:url" content="'+card.url.replaceAll('&','&amp;')+'"')
  return head+html.slice(end)
}
export default {async fetch(request,env){
  const url=new URL(request.url)
  if(!['/','/index.html'].includes(url.pathname)||!['GET','HEAD'].includes(request.method))return env.ASSETS.fetch(request)
  const response=await env.ASSETS.fetch(new Request(new URL('/',url),{method:'GET'}))
  if(!response.ok)return response
  const headers=new Headers(response.headers); for(const name of ['content-length','content-encoding','etag','last-modified'])headers.delete(name)
  headers.set('cache-control','no-store')
  const body=htmlFor(await response.text(),url)
  return new Response(request.method==='HEAD'?null:body,{status:response.status,headers})
}}
