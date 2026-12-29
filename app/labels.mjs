// Preserve exact coordinates under displaced touch targets. Prefer to move
// close groups outwards and keep each number clear of other stops and controls.
export function intersects(box,avoid) {
  const [x,y,w,h]=box
  return avoid.some(([l,t,r,b])=>x+w>l&&x<r&&y+h>t&&y<b)
}

export function placePins(points,w,h,avoid=[]) {
  const placed=[]
  const inside=([x,y])=>x>=0&&x<=w&&y>=0&&y<=h
  for(const [i,[x,y]] of points.entries()) {
    const cluster=points.filter(([a,b],j)=>j!==i&&Math.hypot(a-x,b-y)<38)
    if(!inside([x,y])) { placed.push([x,y]);continue }
    const dx=cluster.reduce((v,p)=>v+x-p[0],0)
    const dy=cluster.reduce((v,p)=>v+y-p[1],0)
    const dir=dx||dy?Math.atan2(dy,dx):i*2.4
    const candidates=cluster.length?[]:[[x,y]]
    for(const d of [29,43,59,76,96,121,148]) {
      for(let k=0;k<16;k++) {
        const a=dir+Math.ceil(k/2)*(k%2?1:-1)*Math.PI/8
        candidates.push([x+Math.cos(a)*d,y+Math.sin(a)*d])
      }
    }
    const good=([a,b])=>a>19&&a<w-19&&b>19&&b<h-29&&
      !intersects([a-18,b-18,36,36],avoid) &&
      !placed.some(([u,v])=>Math.hypot(u-a,v-b)<38) &&
      !points.some(([u,v],j)=>i!==j&&Math.hypot(u-a,v-b)<19)
    placed.push(candidates.find(good)??[x,y])
  }
  return placed
}

export function streetLines(roads) {
  const rank=['motorway','trunk','primary','secondary','tertiary','residential']
  const list=[]
  for(const [,kind,name,p] of roads) {
    const grade=rank.indexOf(kind)
    if(!name||grade<0||name.length>72)continue
    const text=name.replace(/^Boulevard /i,'Blvd. ').replace(/^Avenida /i,'Av. ')
      .replace(/^Calzada /i,'Calz. ').replace(/^Carretera /i,'Carr. ')
    // Extend a window until the interior would deviate from the chord.
    for(let i=0;i<p.length-2;) {
      let j=i+2
      for(;j+2<p.length&&j-i<54;j+=2) {
        const dx=p[j+2]-p[i],dy=p[j+3]-p[i+1],length=Math.hypot(dx,dy)
        let dev=0
        for(let k=i+2;k<j+2;k+=2)dev=Math.max(dev,Math.abs((p[k]-p[i])*dy-(p[k+1]-p[i+1])*dx))
        if(length>3800||dev>length*Math.min(12,length*.035))break
      }
      const dx=p[j]-p[i],dy=p[j+1]-p[i+1],length=Math.hypot(dx,dy)/2
      if(length>72) list.push({name:text,grade,length,
        point:[(p[j]+p[i])/4,0-(p[j+1]+p[i+1])/4],angle:Math.atan2(-dy,dx)})
      i=j
    }
  }
  return list.sort((a,b)=>a.grade-b.grade||b.length-a.length)
}

// Leave labels out when the phone has insufficient room. The full set is
// also available as text and on the locator in the area information panel.
export function placeNames(ctx,settlements,at,w,h,dots,labels,controls) {
  ctx.save()
  ctx.font='800 12px Manrope, sans-serif'
  ctx.textBaseline='middle';ctx.textAlign='left';ctx.lineJoin='round'
  const avoid=[...controls,...dots.map(([x,y])=>[x-17,y-17,x+17,y+17]),
    ...labels.map(([x,y,width])=>[x-4,y-3,x+width+4,y+27])]
  for(const s of settlements) {
    const [x,y]=at(s.x,s.z)
    if(x<4||x>w-4||y<4||y>h-4||intersects([x-3,y-3,6,6],avoid))continue
    const width=ctx.measureText(s.name).width
    const choices=[[x+6,y],[x-width-6,y],[x-width/2,y-14],[x-width/2,y+14],
      [x+6,y-13],[x-width-6,y+13],[x-width-6,y-13],[x+6,y+13]]
    const where=choices.find(([u,v])=>u>4&&u+width<w-4&&v>10&&v<h-12&&
      !intersects([u-3,v-9,width+6,18],avoid))
    if(!where)continue
    const [u,v]=where
    ctx.fillStyle='#244c3f';ctx.strokeStyle='#fffaf0'
    ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,3,0,2*Math.PI);ctx.stroke();ctx.fill()
    ctx.lineWidth=3.5;ctx.strokeText(s.name,u,v);ctx.fillText(s.name,u,v)
    avoid.push([u-5,v-10,u+width+5,v+10])
    labels.push([u,v-12,width])
  }
  ctx.restore()
}

export function streetNames(ctx,lines,at,span,w,h,dots,labels,controls) {
  const seen=new Set()
  ctx.save()
  ctx.font='700 11px Manrope, sans-serif'
  ctx.textBaseline='middle';ctx.textAlign='center';ctx.lineJoin='round'
  ctx.fillStyle='#454237';ctx.strokeStyle='#fffaf0';ctx.lineWidth=3.6
  const avoid=[...controls,
    ...dots.map(([x,y])=>[x-23,y-23,x+23,y+23]),
    ...labels.map(([x,y,width])=>[x-12,y-6,x+width+12,y+30])]
  for(const line of lines) {
    if(seen.size>=Math.max(5,w*h/46000))break
    if(seen.has(line.name)||line.length*span<52||line.grade>3&&span<.18)continue
    const [x,y]=at(...line.point)
    if(x<10||x>w-10||y<10||y>h-10)continue
    const width=ctx.measureText(line.name).width
    if(width>line.length*span-8)continue
    let a=line.angle
    if(Math.abs(a)>Math.PI/2)a+=Math.PI
    const dx=width*Math.abs(Math.cos(a))/2+11,dy=width*Math.abs(Math.sin(a))/2+11
    if(x<dx||x>w-dx||y<dy||y>h-dy||avoid.some(([l,t,r,b])=>x+dx>l&&x-dx<r&&y+dy>t&&y-dy<b))continue
    ctx.save();ctx.translate(x,y);ctx.rotate(a)
    ctx.strokeText(line.name,0,0);ctx.fillText(line.name,0,0)
    ctx.restore()
    seen.add(line.name);avoid.push([x-dx-15,y-dy-12,x+dx+15,y+dy+12])
  }
  ctx.restore()
}
