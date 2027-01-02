// Editorial wayfinding icon for the Atlas. Distances below set screen legibility.
// No part of this geometry models the figure, its footprint, orientation or height.
import {frame, paint, pi, rad, sides} from './tools.mjs'

export default function kitchenSymbol(k) {
  const {T, fine, steps} = k
  const [ink,vermilion,brass,paper,jade,clay] = paint(
    ['Tinta',0x102d3b,.06],['Lacre',0xc63624,.13,.47],['Latón',0xf5ac3e,.27,.4],
    ['Porcelana',0xfff4ce,0,.51],['Esmalte',0x11827b,.08],['Terracota',0x862423,.08])
  const n=steps(28,64)
  // Concentric ripples locate the OSM point. The hovering pin is a cartographic mark.
  k.cylinder(ink,0,0,0,1.1,1.1,.11,n)
  k.cylinder(brass,0,.11,0,.65,.65,.04,n)
  k.ring(vermilion,0,.11,0,1.48,.1,0,2*pi,n)
  if(fine)k.ring(brass,0,.1,0,1.96,.048)
  const f=frame(k,rad(90))
  const y=8.65, radius=5.45
  const disk=(mat,r,z,d)=>f.add(new T.CylinderGeometry(r,r,d,n).rotateX(pi/2),mat,[0,y,z])
  const rim=(mat,r,z,w)=>f.add(new T.TorusGeometry(r,w,steps(5,9),n),mat,[0,y,z])
  f.face(clay,[[-4.55,5.63],[0,.52],[4.55,5.63]],-.34,.68)
  f.face(vermilion,[[-4.42,5.69],[0,.71],[4.42,5.69]],-.365,.73)
  disk(clay,radius,0,.8)
  rim(brass,radius-.07,0,.17)
  for (const s of sides) {
    // Two readable faces and an enamel rim when viewed from the side.
    const g=frame(k,rad(90*s),0,0,y)
    disk(vermilion,radius-.08,s*.42,.15)
    disk(ink,4.69,s*.5,.14)
    rim(brass,4.75,s*.59,.105)
    if(fine){
      rim(brass,5.23,s*.5,.052)
      for(let j=0;j<24;j++){
        const a=j*pi/12
        g.add(new T.BoxGeometry(.19,.19,.075).rotateZ(a+pi/4),brass,[5*Math.sin(a),5*Math.cos(a),.53])
      }
    }
    // A porcelain bowl and a chef's toque in relief, drawn in local XY.
    const curve=(mat,points,r,z)=>{
      const line=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,z)))
      g.add(new T.TubeGeometry(line,steps(8,20),r,steps(5,9),false),mat)
    }
    const bowl=[]
    for(let j=0;j<=n/2;j++){
      const a=j*2*pi/n
      bowl.push([3.05*Math.cos(a),-.83-2.06*Math.sin(a)])
    }
    g.face(paper,bowl,.59,.27)
    g.box(paper,0,-3.13,0.77,2.22,.4,.24)
    g.box(jade,0,-3.16,0.925,2.3,.17,.13)
    g.box(brass,0,-1.03,.88,6.3,.32,.17)
    if(fine)curve(jade,[[-2.63,-1.49],[-1.13,-1.7],[0,-1.74],[1.13,-1.7],[2.63,-1.49]],.096,.876)
    // The toque is flat graphic artwork, never a hat traced from the monument.
    g.face(paper,[[-1.28,.52],[1.28,.52],[1.53,2.16],[-1.53,2.16]],.59,.25)
    for(const [x,h,r] of [[-1.2,2.17,1.02],[1.2,2.17,1.02],[0,2.64,1.15]])
      g.add(new T.CylinderGeometry(r,r,.29,steps(14,28)).rotateX(pi/2),paper,[x,h,.71+(x===0?.027:0)])
    g.box(brass,0,.39,.82,2.71,.31,.25)
    if(fine) for(const j of [-1,0,1])
      g.beam(jade,[.65*j,.9,.859],[.88*j,1.65,.888],.115,.12)
    for(const t of sides) {
      const smoke=[[2.47*t,-.38],[2.23*t,.13],[2.52*t,.62],[2.46*t,1.04]]
      curve(brass,smoke,.132,.74)
      if(fine)curve(brass,smoke.map(([x,h])=>[x*1.27,h*.76+.34]),.067,.74)
    }
  }
}
