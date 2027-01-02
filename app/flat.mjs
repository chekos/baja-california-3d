import {walkingPath} from './walk.mjs'
import { clamp,mapArtwork,contains } from './map.mjs'
import { intersects, placePins, placeNames, streetLines, streetNames } from './labels.mjs'

import { paseo } from './paseo.mjs'
import { avenuePlan } from './revu.mjs'

// North-up overview and a usable tour on computers without WebGL 2.
export function makeFlat({canvas,map,land,select,location,inspect,station,chooseSite}) {
  let dots=[],lines,marker,sites=[],fit=false
  const walk=map.walk?walkingPath(map.walk,land.height):null
  const streets=map.walk?.kind==='streets'
  // In a town the entire route can occupy a small fraction of the terrain.
  // Frame the route and its actual landmarks, reserving space for touch controls.
  const trail=streets?[...map.walk.path.map(([x,n])=>[x,-n]),...land.anchors.map(a=>[a.x,a.z])]:[]
  const xs=trail.map(p=>p[0]),zs=trail.map(p=>p[1])
  const axis=map.revu?paseo(map.revu,land.height):null
  const layers=[],ctx=canvas.getContext('2d',{willReadFrequently:true})
  let origin=[0,0],zoomLevel=1,focus=0,shade=false,extent=map.reach,span=0,w=0,h=0
  function artwork(color) {
    if(!layers[+color]) layers[+color]=mapArtwork(map,2048,{flat:true,color})
    return layers[+color]
  }
  function at(x,z) {return [w/2+(x-origin[0])*span,h/2+(z-origin[1])*span]}
  function from(x,y) {return [origin[0]+(x-w/2)/span,origin[1]+(y-h/2)/span]}
  function render() {
    if(canvas.hidden) return
    w=canvas.clientWidth;h=canvas.clientHeight
    if(!w || !h)return
    const ratio=Math.min(2,devicePixelRatio)
    if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)) {
      canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
    }
    const avenue=land.anchors[focus].stop.stations
    const margin=h<480||w<761?[76,94]:[98,100]
    if(fit&&streets) {
      const left=shade?Math.min(135,w*.29):34,right=76
      const top=h<480?59:94,bottom=h<480?79:100
      const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs)
      const scale=Math.min(Math.max(95,w-left-right)/(x1-x0+45),Math.max(87,h-top-bottom)/(z1-z0+45))
      zoomLevel=clamp(scale*extent*2/(Math.min(w,h)*.93),1,18)
      const unit=Math.min(w,h)*.93*zoomLevel/(extent*2)
      origin=[(x0+x1)/2+(right-left)/(2*unit),(z0+z1)/2+(bottom-top)/(2*unit)]
    }
    if(fit&&avenue) {
      const a=map.revu.path[0],b=map.revu.path.at(-1)
      const ratio=Math.max(95,h-margin[0]-margin[1])/(a[1]-b[1])
      zoomLevel=ratio*extent*2/(Math.min(w,h)*.93)
      // Leave the left-hand labels clear of the height legend on narrow maps.
      const offset=shade?Math.max(0,Math.min(38,201-w/2)):0
      origin=[(a[0]+b[0])/2-offset/ratio,-(a[1]+b[1])/2+(margin[1]-margin[0])/(2*ratio)]
    }
    span=Math.min(w,h)*.93*zoomLevel/(extent*2)
    ctx.setTransform(ratio,0,0,ratio,0,0)
    ctx.clearRect(0,0,w,h)
    ctx.drawImage(artwork(shade),...at(-extent,-extent),extent*span*2,extent*span*2)
    if(map.shapes) {
      ctx.save()
      // Keep these authored shapes crisp at every zoom, outside the cached base artwork.
      for(const [,tags,points] of map.shapes) {
        ctx.beginPath()
        for(let i=0;i<points.length;i+=2) {
          const p=at(points[i]/2,-points[i+1]/2)
          if(i===0)ctx.moveTo(...p)
          else ctx.lineTo(...p)
        }
        ctx.closePath()
        ctx.fillStyle=tags.leisure==='park'?'#91ad83':tags.amenity==='fountain'?'#44869b':shade?tags.height?'#207277':tags['building:levels']?'#d39950':'#7e8487':'#a66748'
        ctx.fill()
        ctx.lineWidth=Math.max(.4,span*1.25)
        ctx.strokeStyle='#f5e6cf'
        ctx.stroke()
      }
      ctx.restore()
    }
    if(map.walk) {
      ctx.save()
      ctx.lineJoin=ctx.lineCap='round'
      ctx.beginPath()
      ctx.setLineDash([2,2])
      for(const {line} of map.walk.steps??[]) {
        ctx.moveTo(...at(line[0][0],-line[0][1]))
        for(const [x,n] of line.slice(1))ctx.lineTo(...at(x,-n))
      }
      ctx.lineWidth=2;ctx.strokeStyle='#8e4425';ctx.stroke()
      ctx.setLineDash([])
      ctx.beginPath()
      const line=map.walk.path
      for (const [i,[x,n]] of line.entries()) {
        const p=at(x,-n)
        if(i===0)ctx.moveTo(...p)
        else ctx.lineTo(...p)
      }
      ctx.lineWidth=6.5;ctx.strokeStyle='#fff8de';ctx.stroke()
      ctx.lineWidth=3.5;ctx.strokeStyle='#116061';ctx.stroke()
      if(marker) {
        const [x,z]=at(...marker)
        ctx.fillStyle='#be4b25';ctx.strokeStyle='#fffdf5';ctx.lineWidth=3
        ctx.beginPath();ctx.arc(x,z,7,0,Math.PI*2);ctx.fill();ctx.stroke()
      }
      ctx.restore()
    }
    if(map.sector) {
      const ring=map.sector.outline
      ctx.save();ctx.beginPath()
      for(let i=0;i<ring.length;i+=2) {
        const p=at(ring[i]/2,-ring[i+1]/2)
        if(!i)ctx.moveTo(...p);else ctx.lineTo(...p)
      }
      ctx.closePath();ctx.setLineDash([6,4]);ctx.lineJoin='round'
      ctx.strokeStyle='#fff9e8ae';ctx.lineWidth=3.5;ctx.stroke()
      ctx.strokeStyle='#7a3654';ctx.lineWidth=1.55;ctx.stroke()
      ctx.restore()
    }
    const labels=[],exact=land.anchors.map(({x,z})=>at(x,z))
    // Map controls move when the viewport rotates or an extra credit line wraps.
    const originBox=canvas.getBoundingClientRect()
    const coast=document.getElementById('coastbar')
    const scaleY=marker&&walk&&coast.getBoundingClientRect().left-originBox.x<120
      ? coast.getBoundingClientRect().top-originBox.y-20 : h-40
    const avoid=[[0,scaleY-25,126,scaleY+18]]
    if(marker) {
      const [x,z]=at(...marker)
      avoid.push([x-11,z-11,x+11,z+11])
    }
    for(const id of ['switches','tools','legend','mapcredit','position','along','coastbar']) {
      const {left,top,right,bottom,width}=document.getElementById(id).getBoundingClientRect()
      if(width)avoid.push([left-originBox.x-4,top-originBox.y-4,right-originBox.x+4,bottom-originBox.y+4])
    }
    const nested=avenue&&(fit||zoomLevel>=1.8)
    sites=nested?avenuePlan(ctx,map.revu,[land.anchors[focus],...land.anchors[focus].views]
      .map((a,i)=>({...a,label:avenue[i].label})),station(),at,w,h,avoid):[]
    if(marker&&axis) {
      const [x,y]=at(...marker)
      ctx.save()
      ctx.beginPath()
      ctx.arc(x,y,9,0,2*Math.PI)
      ctx.strokeStyle='#fff'
      ctx.lineWidth=3
      ctx.fillStyle='#154e8b'
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
    dots=nested?[]:placePins(exact,w,h,avoid)
    for(const [i,[x,y]] of dots.entries()) {
      const [u,v]=exact[i]
      if(u===x&&v===y)continue
      ctx.lineWidth=2;ctx.strokeStyle='#fffaf0';ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(x,y);ctx.stroke()
      ctx.lineWidth=1;ctx.strokeStyle='#183d38';ctx.stroke()
      ctx.fillStyle='#183d38';ctx.beginPath();ctx.arc(u,v,3.1,0,2*Math.PI);ctx.fill()
    }
    for(let i of (nested?[]:[...land.anchors.keys()].filter(i=>i!==focus).concat([focus]))) {
      const anchor=land.anchors[i]
      const [px,py]=dots[i],picked=i===focus
      ctx.lineWidth=2
      ctx.strokeStyle='#f8f4e9'
      ctx.fillStyle=picked?'#b44728':'#184841'
      ctx.beginPath();ctx.arc(px,py,picked?15:12,0,Math.PI*2);ctx.fill();ctx.stroke()
      ctx.fillStyle='white';ctx.textBaseline='middle';ctx.textAlign='center'
      ctx.font='800 12px Manrope, sans-serif';ctx.fillText(String(i+1),px,py+.5)
      if(picked||w>820) {
        ctx.font='750 12px Manrope, sans-serif'
        const text=anchor.stop.name, tw=ctx.measureText(text).width+20
        const a=clamp(px-tw/2,6,Math.max(7,w-tw-6))
        if(px<0||px>w||py<0||py>h)continue
        const y=[py+19,py-43].find(y=> y>4 && y+24<h && !intersects([a,y,tw,24],avoid) &&
          !dots.some(([x,z])=>x>a-16&&x<a+tw+16&&z>y-15&&z<y+39) &&
          !labels.some(([x,z,width])=>x+width>a-4&&x<a+tw+4&&z+24>y-4&&z<y+28))
        if(y===undefined)continue
        labels.push([a,y,tw])
        ctx.fillStyle='#fffaf0'
        ctx.beginPath();ctx.roundRect(a,y,tw,24,5);ctx.fill()
        ctx.fillStyle='#1b3a39';ctx.fillText(text,a+tw/2,y+12)
      }
    }
    if(map.sector)placeNames(ctx,map.sector.settlements,at,w,h,dots,labels,avoid)
    if(!shade)streetNames(ctx,lines??=streetLines(map.roads),at,span,w,h,dots,labels,avoid)
    const length=[10,20,50,100,200,500,1000,2000,5000,10000].filter(m=>m*span<=94).at(-1)??5
    const bar=length*span,x=20,y=scaleY
    ctx.fillStyle='#fbf8f0e8'
    ctx.beginPath();ctx.roundRect(x-8,y-21,Math.max(56,bar+16),35,6);ctx.fill()
    ctx.fillStyle=ctx.strokeStyle='#173d39'
    ctx.font='500 11px Plex, monospace';ctx.textAlign='left'
    ctx.fillText(length>=1000?length/1000+' km':length+' m',x,y-9)
    ctx.beginPath();ctx.lineWidth=1.5;ctx.moveTo(x,y-1);ctx.lineTo(x,y+4)
    ctx.lineTo(x+bar,y+4);ctx.lineTo(x+bar,y-1);ctx.stroke()
    location(land.from(...origin),0,1/span)
  }
  function move(x,z) {
    fit=false
    origin=[clamp(x,-extent,extent),clamp(z,-extent,extent)];render()
  }
  function zoom(r) {fit=false;zoomLevel=clamp(zoomLevel/r,.9,18);render()}
  let press
  canvas.addEventListener('pointerdown',event=>{
    press={x:event.clientX,y:event.clientY,start:origin}
    canvas.setPointerCapture(event.pointerId)
  })
  canvas.addEventListener('pointermove',e=>{
    if(press) move(press.start[0]-(e.clientX-press.x)/span,press.start[1]-(e.clientY-press.y)/span)
  })
  canvas.addEventListener('pointercancel',()=>{press=null})
  canvas.addEventListener('pointerup',e=>{
    const click=press&&Math.hypot(press.x-e.clientX,press.y-e.clientY)<5
    press=null
    if(!click)return
    const rect=canvas.getBoundingClientRect()
    const u=e.clientX-rect.left,v=e.clientY-rect.top
    const [x,z]=from(u,v)
    const field=sites.find(p=>u>=p.left&&u<=p.left+p.width&&v>=p.top&&v<=p.top+p.height)
    const dot=field??sites.map(p=>({...p,d:Math.hypot(p.x-u,p.y-v)})).sort((a,b)=>a.d-b.d)[0]
    if(field||dot?.d<17)return chooseSite(dot.i)
    const closest=dots.map(([a,b],i)=>[Math.hypot(a-e.clientX+rect.left,b-e.clientY+rect.top),i]).sort((a,b)=>a[0]-b[0])[0]
    if(closest&&closest[0]<22)select(closest[1])
    else {
      const model=map.shapes?.findLast(row=>contains(row[2],x,z))
      const picked=model?land.anchors.findIndex(({stop})=>stop.osm===model[0]||stop.replace?.includes(model[0])):-1
      if(picked>=0) {
        const child=land.anchors[picked].stop.stations?.findIndex(v=>v.footprint===model[0]||v.sides?.includes(model[0]))
        if(picked===focus&&child>=0)chooseSite(child)
        else select(picked,Math.max(0,child??0))
      }
      else inspect(map.buildings.findLast(row=>contains(row[4],x,z)),x,z)
    }
  })
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0018))},{passive:false})
  new ResizeObserver(render).observe(canvas)
  return {draw:render,resize:render,zoom,artwork,targets:()=>sites.length?sites.map(t=>[t.left+t.width/2,t.top+t.height/2]):dots.map(p=>p.slice()),pan:(x,z)=>move(origin[0]+x*w*.15/span,origin[1]+z*h*.15/span),
    fly(m) {
      focus=land.anchors.findIndex(a=>a.views)
      const {x,z}=axis.sample(m*axis.length/axis.max)
      marker=[x,z]
      fit=true
      render()
    },
    stroll(m,reverse,index) {
      fit=false
      focus=streets?index:1
      const {eye}=walk.position(m)
      marker=[eye[0],eye[2]]
      origin=marker.slice()
      zoomLevel=streets?11:3.2
      render()
    },
    navigate(i,view) {
      fit=Boolean(land.anchors[i].stop.stations)||(streets&&view==='mapa')
      marker=null
      focus=i
      if(view==='mapa'||view==='general'){origin=[0,0];zoomLevel=1}
      else { const a=land.anchors[i]; origin=[a.x,a.z];zoomLevel=5 }
      render()
    },
    dataView(v) {shade=v;render()}
  }
}
