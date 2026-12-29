// Hip roofs, either with a ridge running along X or a point at the crown.
// Upper faces have hard edges. A separate eave gives the silhouette thickness.
import {frame, sides} from './tools.mjs'

export function hip(k,mat,x,y,z,width,depth,rise,ridge=Math.max(0,width-depth),edge=.18) {
  const a=width/2,b=depth/2,r=ridge/2
  const q=frame(k,0,x,z,y)
  const nw=[-a,0,-b],ne=[a,0,-b],se=[a,0,b],sw=[-a,0,b]
  const l=[-r,rise,0],h=[r,rise,0]
  const points=[nw,sw,l,ne,h,se,nw,l,ne,sw,se,l]
  if(r>0)points.push(ne,l,h,l,se,h)
  const g=new k.T.BufferGeometry()
  g.setAttribute('position',new k.T.Float32BufferAttribute(points.flat(),3))
  g.computeVertexNormals()
  q.add(g,mat)
  q.box(mat,0,-edge,0,width,edge,depth)
  if(k.fine) {
    for(const s of sides)for(const t of sides)q.beam(mat,[s*a,0,t*b],[s*r,rise,0],edge*.88)
    if(r)q.box(mat,0,rise-edge*.36,0,ridge+edge,edge*.91,edge*.92)
  }
}

export function gable(k,wall,roof,x,y,z,w,d,rise,over=.25,trim=null) {
  const q=frame(k,0,x,z,y)
  q.face(wall,[[-w/2,0],[w/2,0],[0,rise]],-d/2,d)
  const slope=Math.atan2(rise,w/2)
  const side=Math.hypot(w/2,rise)+over
  for (const s of sides) {
    const g=new k.T.BoxGeometry(side+.09,.17,d+over*2).rotateZ(-s*slope)
    q.add(g,roof,[s*side*Math.cos(slope)/2,rise+.06-side*Math.sin(slope)/2,0])
    if(trim)q.beam(trim,[0,rise+.04,d/2+over],[s*side*Math.cos(slope),rise+.04-side*Math.sin(slope),d/2+over],.19)
  }
}
