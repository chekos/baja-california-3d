// Local meter units. +Z points south. North is row zero in the elevation array.
import { avenueSurface } from './revu.mjs'

export const clamp = (x,a,b) => Math.min(b,Math.max(a,x))
export const rad = angle => Math.PI*angle/180
export const pretty = n => Number(n).toLocaleString('es-MX')
export const heightKey = {
  municipal:['Pisos × 3.5 m', '#b46b43'],
  levels:['Pisos × 3.2 m', '#d39950'],
  ml:['Modelo automático', '#7b6995'],
  tag:['Altura en OSM', '#207277'],
  unknown:['Sin altura', '#7e8487']
}

export function frame(area) {
  const [lon,lat] = area.center
  const xScale=111320*Math.cos(rad(lat))
  function to([x,y]) { return [(x-lon)*xScale,(lat-y)*111320] }
  function from(x,z) { return [lon+x/xScale,lat-z/111320] }
  return {to,from}
}

export function sampler(h,field) {
  const n=h.across, scale=(n-1)/(h.half*2)
  return (x,z) => {
    const a=clamp((x+h.half)*scale,0,n-1.0001), b=clamp((z+h.half)*scale,0,n-1.0001)
    const u=Math.floor(a),v=Math.floor(b),du=a-u,dv=b-v, i=v*n+u
    return (1-dv)*(field[i]+(field[i+1]-field[i])*du)+dv*(field[i+n]+(field[i+n+1]-field[i+n])*du)
  }
}

// Scan only the coastline intersections for each row. Reuse the nearest
// in-window classification over the DEM's interpolation margin.
export function waterMask(h,sea,reach) {
  const n=h.across, step=2*h.half/(n-1), wet=new Uint8Array(n*n)
  const xy=i=>2*clamp(i*step-h.half,.01-reach,reach-.01)
  for(let row=0;row<n;row++) {
    const v=-xy(row)
    for(const ring of sea) {
      const hits=[]
      for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2) {
        const a=ring[i+1],b=ring[j+1]
        if((a>v)!==(b>v))hits.push(ring[i]+(ring[j]-ring[i])*(v-a)/(b-a))
      }
      if(!hits.length)continue
      hits.sort((a,b)=>a-b)
      let k=0
      for(let col=0;col<n;col++) {
        const u=xy(col)
        while(k<hits.length&&hits[k]<=u)k++
        if(k%2)wet[row*n+col]^=1
      }
    }
  }
  return wet
}

// In compact historic centres two foundations may share vertices on a
// coarse DEM. Join their support sets and use the median anchor height.
// Apply the hard supports last so another pad's feather cannot bury a door.
// The unmodified DEM and original sampler remain available for inspection.
function streetFoundations(anchors,h,n,step) {
  const groups=[]
  for(const a of anchors) {
    const [dx,dz,w,d,angle]=a.stop.pad,c=Math.cos(rad(angle)),s=Math.sin(rad(angle))
    const group={nodes:new Set(),sites:[a]}
    const extent=Math.hypot(w,d)
    const left=(a.x+dx+h.half)/step, top=(a.z+dz+h.half)/step
    for(let j=Math.floor(top-extent/step);j<=Math.ceil(top+extent/step);j++)
      for(let i=Math.floor(left-extent/step);i<=Math.ceil(left+extent/step);i++){
        const x=(i+.5-left)*step,z=(j+.5-top)*step,r=(Math.abs(c)+Math.abs(s))*step/2
        if(Math.abs(c*x-s*z)>w+r||Math.abs(s*x+c*z)>d+r)continue
        if(Math.abs(x)>w*Math.abs(c)+d*Math.abs(s)+step/2||
           Math.abs(z)>w*Math.abs(s)+d*Math.abs(c)+step/2)continue
        for(const node of [i+j*n,i+1+j*n,i+(j+1)*n,i+1+(j+1)*n])group.nodes.add(node)
      }
    for(let i=groups.length-1;i>=0;i--) {
      const g=groups[i]
      if(![...g.nodes].some(v=>group.nodes.has(v)))continue
      for(const v of g.nodes)group.nodes.add(v)
      group.sites.push(...g.sites)
      groups.splice(i,1)
    }
    groups.push(group)
  }
  for(const g of groups) {
    const y=g.sites.map(q=>q.y).sort((a,b)=>a-b),mid=Math.floor(y.length/2)
    const level=(y[mid]+y[Math.floor((y.length-1)/2)])/2
    for(const q of g.sites)q.y=level
  }
  return groups
}

export function terrain(map, area) {
  const h=map.hills, n=h.across, step=2*h.half/(n-1)
  let level=Math.round(10*h.low)
  const original=Float32Array.from(h.steps,d=>(level+=d)/10)
  const sample=sampler(h,original), {to,from}=frame(area)
  const field=original.slice()
  const wet=map.sea?.length ? waterMask(h,map.sea,area.reach) : null
  // Submerged grid cells are a surface at the datum, never a water depth.
  // Keep low or negative readings in inland basins on non-coastal maps.
  if(wet)for(let i=0;i<field.length;i++)field[i]=wet[i]?0:Math.max(0,field[i])
  const ground=sampler(h,field)
  const anchors=area.stops.map(stop=>{
    const [x,z]=to(stop.at), y=ground(x,z)
    const anchor={x,y,z,stop}
    if(stop.stations)anchor.views=stop.stations.slice(1).map(view=>{
      const [x,z]=to(view.at)
      return {x,y:ground(x,z),z,stop:{...view,id:view.model??view.id,fixedEye:true}}
    })
    return anchor
  })
  const shared=area.streetTour?anchors:anchors.filter(a=>area.neighbors?.[a.stop.id])
  const groups=streetFoundations(shared,h,n,step)
  // Keep landmark foundations continuous at their sampled altitude. Fade into
  // the original grid over two cells. Preserve the source array for inspection.
  for(const {x,y,z,stop} of anchors.flatMap(a=>[a,...(a.views??[])])) {
    if(!stop.pad) continue
    const [dx,dz,w,d,angle]=stop.pad, c=Math.cos(rad(angle)),s=Math.sin(rad(angle))
    for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
      const a=i*step-h.half-x-dx, b=j*step-h.half-z-dz
      const margin=Math.max(Math.abs(c*a-s*b)-w, Math.abs(s*a+c*b)-d)
      const t=clamp((margin-step*1.43)/(step*2),0,1)
      const k=i+j*n
      if(wet?.[k])continue
      field[k]=y+(field[k]-y)*t*t*(3-2*t)
    }
  }
  for(const g of groups)for(const i of g.nodes)field[i]=g.sites[0].y
  const height=sampler(h,field)
  return {n,original,field,height,sample,anchors,to,from,step}
}

// Even/odd point inclusion in an absolute half-metre ring.
export function contains(pts,x,z) {
  const u=x*2,v=-z*2
  let inside=false
  for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2) {
    const a=pts[i+1],b=pts[j+1]
    if((a>v)!==(b>v)&&u<(pts[j]-pts[i])*(v-a)/(b-a)+pts[i])inside=!inside
  }
  return inside
}

// Rings come from a planar partition of the clipped coast. A ring nested
// inside the ocean (for example the rock off Rosarito) exposes land.
export function atSea(rings,x,z) {
  let wet=false
  for(const ring of rings??[])if(contains(ring,x,z))wet=!wet
  return wet
}

export function path(ctx,coords,append=false) {
  if(!append)ctx.beginPath()
  ctx.moveTo(coords[0]/2, -coords[1]/2)
  for(let i=2;i<coords.length;i+=2) ctx.lineTo(coords[i]/2,-coords[i+1]/2)
}

// Keep parcel inspection separate from height evidence. No inferred crops,
// varieties, ownership, production figures or access rights.
export function parcelAt(map,x,z) {
  if(!map.sector||Math.max(Math.abs(x),Math.abs(z))>map.reach)return
  return map.ground.findLast(([,tags,p])=>['vineyard','orchard'].includes(tags.landuse)&&
    p[0]===p.at(-2)&&p[1]===p.at(-1)&&contains(p,x,z))
}

const land={
  wood:'#8da78a',scrub:'#bbc391',grassland:'#bbcb96',sand:'#f2dab0',wetland:'#9cbdae',
  forest:'#84a285',grass:'#a4bd82',cemetery:'#c5c6aa',meadow:'#becb9c',garden:'#8dac76',
  park:'#99b17d',recreation_ground:'#a6c390',pitch:'#6caa89',golf_course:'#8cb67a',
  nature_reserve:'#a1b789',orchard:'#92ac68',vineyard:'#a4b364',farmland:'#dbc492',
  beach:'#f0cf96',parking:'#c4bfb1',university:'#dac7b3',college:'#dac7b3',
  water:'#64a6ad',swimming_pool:'#6eb3be',fountain:'#7ba7aa',dock:'#628e94',
  pier:'#b7ad95',breakwater:'#999284',runway:'#b4ae9c',taxiway:'#bdb3a7'
}
const roads={motorway:12,trunk:11,primary:11,secondary:10,tertiary:9,residential:6.5,
  unclassified:6,service:4,cycleway:2,path:1.6,footway:1.8,pedestrian:3.5,steps:1.5,track:3.5}

function roadWidth(kind) { return kind.endsWith('_link') ? 5 : roads[kind] ?? 5 }
// Draw pools inside parks and piers across water independently of source ID order.
export const pierStrokeM=6
export function groundLayers(features) {
  const base=[], water=[], structures=[]
  for(const row of features) {
    const t=row[1]
    if(t.man_made||t.railway||t.aeroway)structures.push(row)
    else if(t.natural==='water'||t.waterway||t.amenity==='fountain'||t.leisure==='swimming_pool')water.push(row)
    else base.push(row)
  }
  return [...base,...water,...structures]
}

// Directional hillshade from the original DEM. Shade strength and hypsometric
// tints are cartographic choices. No elevation or geometry is changed.
const hillshade=new WeakMap()
export function reliefPixel(elevation,east,south) {
  const light=clamp((east+south)*1.4/Math.hypot(1,east,south),-.8,.8)
  const high=clamp((elevation-300)/800,0,1)
  const rock=clamp(Math.hypot(east,south)*1.8,0,1)
  return [231-rock*31-high*29+light*42,218-rock*30-high*24+light*47,192-rock*19-high*15+light*45,255]
}
function shadeGrid(h) {
  if(hillshade.has(h))return hillshade.get(h)
  const bitmap=document.createElement('canvas'), n=h.across
  bitmap.width=bitmap.height=n
  const ctx=bitmap.getContext('2d'), image=ctx.createImageData(n,n)
  const cell=2*h.half/(n-1)
  let z=Math.round(10*h.low)
  const field=Float32Array.from(h.steps,d=>(z+=d)/10)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++) {
    const l=Math.max(0,i-1),r=Math.min(n-1,i+1),t=Math.max(0,j-1),b=Math.min(n-1,j+1)
    const east=(field[j*n+r]-field[j*n+l])/((r-l)*cell)
    const south=(field[b*n+i]-field[t*n+i])/((b-t)*cell)
    const u=j*n+i
    image.data.set(reliefPixel(field[u],east,south),u*4)
  }
  ctx.putImageData(image,0,0)
  hillshade.set(h,bitmap)
  return bitmap
}

export function mapArtwork(map, side, {flat=false, color=false, extent=map.reach,center=null}={}) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=side
  const ctx=canvas.getContext('2d',{willReadFrequently:true}), pixel=2*extent/side
  ctx.translate(side/2,side/2)
  ctx.scale(1/pixel,1/pixel)
  const [cx,cz]=center??[0,0]
  ctx.translate(-cx,-cz)
  const x0=cx-extent-28,x1=cx+extent+28,z0=cz-extent-28,z1=cz+extent+28
  function inTile(p) {
    if(!center)return true
    let left=true,right=true,up=true,down=true
    for(let i=0;i<p.length;i+=2) {
      left=left&&p[i]<2*x0;right=right&&p[i]>2*x1
      up=up&&p[i+1]>-2*z0;down=down&&p[i+1]<-2*z1
      if(!left&&!right&&!up&&!down)return true
    }
    return false
  }
  ctx.lineJoin='round'
  ctx.lineCap='round'
  ctx.save()
  if(map.coverage) { path(ctx,map.coverage); ctx.closePath(); ctx.clip() }
  ctx.fillStyle=flat?'#e6dfcd':'#d7c7ad'
  ctx.fillRect(-map.reach,-map.reach,2*map.reach,2*map.reach)
  if(map.sector) {
    const half=map.hills.half*map.hills.across/(map.hills.across-1)
    ctx.save()
    ctx.beginPath();ctx.rect(-map.reach,-map.reach,2*map.reach,2*map.reach);ctx.clip()
    ctx.globalAlpha=flat?.96:.68
    ctx.drawImage(shadeGrid(map.hills),-half,-half,2*half,2*half)
    ctx.restore()
  }
  if(map.sea?.length) {
    ctx.beginPath()
    for(const coast of map.sea)path(ctx,coast,true)
    ctx.fillStyle=flat?'#8bc4ce':'#568f9b';ctx.fill('evenodd')
  }
  for(const [,t,p] of groundLayers(map.ground)) {
    if(!inTile(p))continue
    const group=t.natural||t.leisure||t.landuse||t.waterway||t.amenity||t.man_made||t.aeroway
    const closes=p[0]===p.at(-2)&&p[1]===p.at(-1)
    path(ctx,p)
    if(closes && land[group]) {
      ctx.fillStyle=map.sector&&group==='vineyard'?(flat?'#99af5b':'#899e4d'):land[group]
      if(t.intermittent==='yes')ctx.fillStyle='#a9c7c4'
      ctx.fill()
      if(map.sector&&group==='vineyard') {
        // A conventional fill symbol. The pattern conveys no planting direction.
        if(center) {
          ctx.save();ctx.clip()
          ctx.beginPath()
          for(let d=Math.floor((x0-z1)/4)*4;d<x1-z0;d+=4) {
            ctx.moveTo(z0+d,z0);ctx.lineTo(z1+d,z1)
          }
          ctx.strokeStyle='#58773679';ctx.lineWidth=.99;ctx.stroke()
          ctx.restore();path(ctx,p)
        }
        ctx.lineWidth=Math.max(.8,pixel*1.1);ctx.strokeStyle='#647f44';ctx.stroke()
      }
    } else if(t.waterway||t.railway||t.man_made||t.aeroway) {
      ctx.lineWidth=t.railway?2.2:t.waterway?(group==='river'?24:group==='canal'?10:3.1):t.aeroway?26:pierStrokeM
      ctx.strokeStyle=t.railway?'#847c78':t.waterway?'#669da6':'#b39c7b'
      if(map.sector&&t.waterway) {
        ctx.lineWidth=Math.max(ctx.lineWidth,pixel*(group==='river'?4.5:2.1))
        ctx.strokeStyle='#43899a'
        if(t.intermittent==='yes')ctx.setLineDash([Math.max(27,pixel*10),Math.max(16,pixel*6)])
      }
      ctx.stroke()
      ctx.setLineDash([])
    }
  }
  const order=map.roads.filter(r=>inTile(r[3])).sort((a,b)=>a[4]-b[4]||roadWidth(a[1])-roadWidth(b[1]))
  for(const [,kind,,points,elevated] of order) {
    const meters=roadWidth(kind)
    const minPixels=flat?(meters>=10?5:meters>5?1.95:.8):(meters>=10?1.35:meters>5?.65:.35)
    const width=map.sector?Math.max(meters,pixel*minPixels):meters
    path(ctx,points)
    if(meters>=5) {
      ctx.lineWidth=width+(elevated?3.1:1.8)+(map.sector&&meters>=10?pixel*(flat?1.3:.33):0)
      ctx.strokeStyle=elevated?'#8d8e80':flat?'#bab4a8':'#b6ac99';ctx.stroke()
    }
    ctx.lineWidth=width
    ctx.strokeStyle=meters>=10&&map.sector?'#b57e43':meters>=10?(flat?'#d6a568':'#e5c596'):meters<4?'#e9ddc6':flat?'#fffdf6':'#f1e7d0'
    ctx.stroke()
    if(center&&width>=9) {
      ctx.lineWidth=.38;ctx.strokeStyle='#fff4d7';ctx.stroke()
    }
  }
  if(map.revu&&center&&!flat)avenueSurface(ctx,map.revu)
  // Group short runs of 3D footprint outlines on the overview texture.
  // The zoom tiles and both 2D maps retain their individual paint operations.
  let outlines=0
  function flushOutlines() {
    if(!outlines)return
    ctx.strokeStyle='rgba(86,64,44,.23)';ctx.lineWidth=2.8;ctx.stroke()
    outlines=0
  }
  for(const [,h,method,,points] of map.buildings) {
    if(!inTile(points))continue
    if(!flat&&h) {
      path(ctx,points,outlines>0)
      if(++outlines===24||center)flushOutlines()
      continue
    }
    flushOutlines()
    path(ctx,points)
    ctx.fillStyle=flat?(color?heightKey[method][1]:h>210?'#897867':h>90?'#ab9987':'#c3b5a3')
      :(color?heightKey.unknown[1]:'#b4aa99')
    ctx.fill()
  }
  flushOutlines()
  if(flat) {
    ctx.fillStyle='#738e56'
    for(const [,x,y] of map.trees??[])ctx.fillRect(x/2-1.9,-y/2-1.9,3.8,3.8)
  }
  ctx.restore()
  if(map.coverage) {
    path(ctx,map.coverage);ctx.lineWidth=2*pixel;ctx.strokeStyle='#a46e57';ctx.setLineDash([8*pixel,4*pixel]);ctx.stroke()
  }
  return canvas
}
