// The same projected polylines serve the terrain inset and the interactive map.
// Source coordinates use east/north. The viewer uses east/south.
export function avenueSurface(ctx,route) {
  ctx.save()
  ctx.lineCap='butt'
  for(const {from,to,kind} of route.legs) {
    const foot=kind==='pedestrian'
    const paint=(width,color,dash=[])=>{
      ctx.setLineDash(dash)
      ctx.strokeStyle=color
      ctx.lineWidth=width
      ctx.stroke()
    }
    ctx.beginPath()
    for(let i=from;i<=to;i++) {
      const [x,n]=route.path[i]
      if(i===from)ctx.moveTo(x,-n)
      else ctx.lineTo(x,-n)
    }
    // Diagrammatic paving, not a lane survey. No arrows or crossing instructions.
    if(foot) {
      paint(15.8,'#ccaf89')
      paint(14.8,'#eadbc4')
      paint(11,'#c47e59')
      paint(9.7,'#ddb88c')
      paint(9.7,'#edd2ac',[.18,1.36])
      paint(1.1,'#c18159',[1.7,1.7])
    } else {
      paint(12.2,'#ead6bc')
      paint(10.8,'#9a8d7c')
      paint(10,'#999186')
      paint(.2,'#e6cf92',[2.6,3.6])
    }
  }
  ctx.restore()
}

// Return the actual label hit boxes, including a comfortable target around each dot.
export function avenuePlan(ctx,route,stops,current,at,w,h,avoid) {
  const targets=[]
  const compact=w<600||h<480
  ctx.save()
  ctx.lineJoin='round'
  const plot=([x,n])=>at(x,-n)
  ctx.lineCap='round'
  for(const {from,to,kind} of route.legs) {
    ctx.beginPath()
    route.path.slice(from,to+1).forEach((p,i)=>i?ctx.lineTo(...plot(p)):ctx.moveTo(...plot(p)))
    ctx.setLineDash([])
    ctx.lineWidth=9
    ctx.strokeStyle='#fff9eb'
    ctx.stroke()
    ctx.strokeStyle=kind==='pedestrian'?'#006159':'#a43d20'
    ctx.lineWidth=5
    if(kind==='pedestrian')ctx.setLineDash([6,6])
    ctx.stroke()
  }
  ctx.setLineDash([])
  ctx.textBaseline='middle'
  ctx.textAlign='center'
  ctx.font='800 '+(compact?11:13)+'px Manrope,sans-serif'
  const small=['Arco','Pasaje','Caesar’s','Sexta','El Foro']
  const positions=stops.map(({x,z})=>at(x,z))
  for(const [i,[x,y]] of positions.entries()) {
    const active=i===current
    const label=compact?small[i]:stops[i].label
    const width=Math.ceil(ctx.measureText(label).width)+20, height=compact?28:32
    let left=i%2?x-17-width:x+17
    if(left<5)left=x+17
    if(left+width>w-5)left=x-17-width
    const top=y-height/2
    ctx.fillStyle=active?'#a43d20':'#133f39'
    ctx.strokeStyle='#fff9ed'
    ctx.lineWidth=2.6
    ctx.beginPath()
    ctx.arc(x,y,active?9:6,0,Math.PI*2)
    ctx.fill()
    ctx.stroke()
    if(left<2||left+width>w-2||y<0||y>h)continue
    ctx.fillStyle=active?'#a43d20':'#fff9ed'
    ctx.strokeStyle=active?'#fffeeb':'#164a42'
    ctx.lineWidth=active?2:1.4
    ctx.beginPath()
    ctx.roundRect(left,top,width,height,8)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle=active?'#fff9ed':'#123b37'
    ctx.fillText(label,left+width/2,y+.25)
    targets.push({i,x,y,left,top:top-5,width,height:height+10})
    avoid.push([Math.min(left,x)-9,top-6,Math.max(left+width,x)+9,top+height+6])
  }
  ctx.restore()
  return targets
}
