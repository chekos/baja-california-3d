import {frame,pi,rad,sides,steps} from './tools.mjs'
import {arch,cross,spandrel} from './facade.mjs'
import {hip} from './roof.mjs'
import {ash,rose,pale,cream,red,brick,sand,gold,dusk,iron,oak,bronze,green,leaf,wood,white,grey,blue,
  bay,base,clock,column,rail,pilaster,pediment,chamber,dome,lantern,espadaña,bench} from './cantera.mjs'

// Local dimensions below come from projecting the three church outlines
// onto the main axis. Heights and architectural details are visual studies.
function francisco(k) {
  const f=frame(k,rad(-120))
  base(f,ash,-.26,0,0,10.42,12.58,44.25,pale)
  base(f,ash,.53,0,-9.51,22.87,12.21,8.52,pale)
  f.prism(cream,[[6,-13.8],[19.95,-13.6],[20.1,-23.8],[6.11,-24]],0,8.61)
  f.prism(pale,[[-4.12,-13.4],[-3.8,-22.6],[-18.1,-23.1],[-18.5,-10.5],[-11,-10.2],[-11,-13.7]],0,8.83)
  hip(f,ash,12.94,8.61,-18.76,13.74,9.86,1.61)
  hip(f,sand,-11,8.86,-17.11,14.18,10.91,1.17)
  const cover=new k.T.CylinderGeometry(4.62,4.62,38.53,k.steps(10,24),1,false,-pi/2,pi)
  f.add(cover.rotateX(-pi/2),pale,[-.22,12.29,-2.2])
  for(const s of sides){
    const side=frame(f,s*pi/2)
    for(let i=0;i<4;i++){
      const p=s*(2.88-i*5.56)
      side.box(pale,p+.9*s,0,5.12-.25*s,1.12,12,1.55)
      bay(side,p-1.77*s,7.56,5.2-.25*s,1.55,3.32,pale)
    }
  }
  const crossing=frame(f,0,.3,-9.53)
  crossing.cylinder(ash,0,11,0,6.52,6.52,5.74,8,pi/8)
  crossing.cylinder(pale,0,16.65,0,6.78,6.78,.34,8,pi/8)
  for(let i=0;i<8;i++){
    const panel=frame(crossing,i*pi/4)
    bay(panel,0,13.7,5.99,1.73,2.4,pale)
  }
  dome(crossing,cream,0,17,0,6.36,4.88,ash)
  lantern(crossing,0,21.78,0,1.22)

  const face=frame(f,0,0,22)
  face.box(ash,0,0,-2.7,20.69,14.86,5.51)
  face.box(rose,0,0,-.29,9.67,15.86,1.04)
  bay(face,0,0,.22,3.95,6.47,pale,oak,.45)
  for(const s of sides)for(const x of [2.93,4.03]) {
    pilaster(face,x*s,.04,.37,7.32,.58,pale)
    pilaster(face,x*s,7.97,.37,5.94,.48,pale)
  }
  face.box(pale,0,7.35,.57,9.87,.54,.94)
  face.box(pale,0,8.55,.34,3.58,4.79,.42)
  face.box(dusk,0,9.05,.58,2.78,3.87,.19)
  if(k.fine){
    face.box(iron,0,9.05,.73,.13,3.87,.12)
    face.box(iron,0,11.34,.73,2.84,.14,.12)
    rail(face,0,8.78,1.02,3.32,1.2)
    face.box(pale,0,8.64,.84,3.66,.25,.98)
    for(const s of sides)bay(face,s*3.52,9.13,.27,.73,2.33,ash,dusk,.1)
  }
  face.box(pale,0,13.96,.4,10.09,.51,.76)
  pediment(face,rose,0,15.64,.34,10.16,2.98,1.05)
  cross(face,iron,0,18.66,0,1.32,2.37,.16)

  // One tall tower and the much lower clock / bell gable on the right.
  const tower=frame(face,0,-7.83,-2.92)
  base(tower,ash,0,0,0,5.49,16.26,6.11,pale)
  for(const s of sides)pilaster(tower,s*2.16,0,3.03,15.67,.66,rose)
  tower.box(pale,0,7.43,0,5.97,.38,6.51)
  for(const level of [2,9])bay(tower,0,level,3.05,1.24,3.13,pale)
  chamber(tower,ash,0,16.31,0,5.27,5.73)
  chamber(tower,rose,0,22.13,0,4.23,4.7,pale,false)
  tower.cylinder(ash,0,26.92,0,2.21,2.15,1.86,8)
  dome(tower,pale,0,28.83,0,2.19,2.51,cream)
  cross(tower,iron,0,31.34,0,1.06,1.82,.11)
  const clockFace=frame(face,0,7.47,-.03)
  for(const s of sides)pilaster(clockFace,s*2.26,0,.1,14.76,.61,rose)
  clockFace.box(pale,0,7.39,.14,5.36,.43,.53)
  clockFace.box(pale,0,14.72,.05,5.73,.38,1.86)
  clock(clockFace,0,11.56,.33,1.54)
  espadaña(clockFace,0,15.1,-.52,ash,pale,1.06)
}

function jardin(k) {
  const f=frame(k,rad(-32))
  // Real perimeter from w106291727. The eight-way layout and kiosk are
  // inferred from the description of the garden, not from separate ways.
  f.prism(leaf,[[-39.7,-35.8],[41.7,-35.5],[42.1,36.4],[-45.2,33.2]],0,.08)
  f.cylinder(pale,0,.08,0,10.84,10.84,.11,32)
  for(let i=0;i<8;i++) {
    const q=frame(f,i*pi/4)
    const len=i%2?43:i%4?38:32
    q.box(pale,0,.075,len/2,3.54,.092,len)
    const tree=frame(f,(i+.5)*pi/4)
    for(const j of k.fine?[15,24,30]:[19,28]) {
      tree.cylinder(wood,0,.07,j,.27,.19,2.4,7)
      tree.sphere(i%2?green:leaf,0,3.66,j,2.94,1.93,2.81,k.steps(6,12))
      if(k.fine)tree.box(green,0,.13,j,4.24,.57,4.18)
    }
    if(k.fine)bench(tree,0,12.71,pi)
  }
  const stone=frame(f,0,0,0,.19)
  stone.cylinder(ash,0,0,0,5.87,5.87,.27,8,pi/8)
  stone.cylinder(rose,0,.27,0,5.51,5.48,1.5,8,pi/8)
  stone.cylinder(pale,0,1.74,0,5.76,5.76,.33,8,pi/8)
  for(let i=0;i<8;i++){
    const q=frame(stone,i*pi/4)
    column(q,rose,-1.87,2.06,4.53,3.75,.243,pale)
    if(i%4===0)steps(q,rose,0,0,8.03,2.73,2.07,3.23,11)
    else {
      rail(q,0,2.07,4.57,3.53,1.06)
      q.box(ash,0,.57,5.08,2.84,.97,.1)
      q.box(rose,0,.68,5.16,2.62,.74,.053)
    }
    arch(q,pale,0,4.14,4.39,1.5,.23,.32)
    if(k.fine)for(const s of sides)q.beam(rose,[s*1.87,4.33,4.52],[s*.88,5.63,4.52],.24)
  }
  stone.cylinder(rose,0,5.78,0,5.79,6.1,.36,8,pi/8)
  stone.cylinder(pale,0,6.14,0,6.24,6.24,.27,8,pi/8)
  stone.cylinder(ash,0,6.4,0,6.16,5.88,.29,8,pi/8)
  stone.cylinder(rose,0,6.69,0,5.87,5.87,.2,8,pi/8)
}

function parian(k) {
  const f=frame(k,rad(55))
  base(f,cream,0,0,0,75.3,8.06,16.72,rose)
  f.box(rose,0,4.18,0,75.33,.4,24.33)
  f.box(pale,0,4.57,0,75.34,3.53,24.28)
  f.box(rose,0,8,0,75.71,.46,24.64)
  f.box(cream,0,8.46,0,75.01,.42,24.01)
  for(const t of [0,pi]) {
    const q=frame(f,t)
    const w=75/14
    for(let i=0;i<=14;i++){
      const x=-37.5+i*w
      if(i<14) {
        const mid=x+w/2
        if(k.fine) {
          spandrel(q,rose,mid,1.92,11.21,w,2.3,.22,.97)
          arch(q,pale,mid,1.92,12.17,2.3,.19,.14)
          q.box(oak,mid,.07,8.39,3.39,3.56,.1)
          q.box(ash,mid,4.76,12.13,2.07,2.85,.33)
          q.box(dusk,mid,4.97,12.32,1.58,2.42,.14)
          q.box(cream,mid,4.95,12.45,.115,2.5,.12)
          q.box(rose,mid,4.69,12.44,2.71,.21,1.01)
          rail(q,mid,4.9,12.93,2.5,.93)
        } else {
          // Light polygonal spandrel for distant views.
          q.face(rose,[[mid-w/2,1.92],[mid-w/2,4.51],[mid+w/2,4.51],[mid+w/2,1.92],
            [mid+2.3,1.92],[mid+1.58,3.55],[mid,4.22],[mid-1.58,3.55],[mid-2.3,1.92]],11.21,.97)
          q.box(dusk,mid,4.9,12.15,1.63,2.48,.09)
        }
      }
      q.box(rose,x,0,11.72,.78,1.96,.83)
      if(k.fine)q.box(pale,x,1.71,11.72,1.06,.26,1.21)
    }
  }
  for(const s of sides){
    const end=frame(f,s*pi/2)
    for(const i of [-1,0,1])bay(end,i*5,.06,37.64,2.75,3.61,rose,oak,.25)
  }
}

// Pointed brick surrounds and a pale, recessed entrance between the two towers.
function jose(k) {
  const f=frame(k,rad(-34))
  base(f,cream,0,0,-.4,7.91,9.97,30.82,brick)
  base(f,cream,-.24,0,-7.4,17.34,9.32,6.33,brick)
  hip(f,red,0,9.98,-1.1,8.2,29.17,2.15,0)
  dome(f,pale,0,10.7,-7.46,3.96,2.83,brick)
  const pointed=(q,x,y,z,w,h,m=brick,fill=dusk)=>{
    const a=w/2,h1=h-.813*w
    const shape=[[x-a,y],[x+a,y],[x+a,y+h1],[x+.81*a,y+h-.39*w],[x,y+h],
      [x-.81*a,y+h-.39*w],[x-a,y+h1]]
    q.face(fill,shape,z,.14)
    for(const side of sides) {
      q.box(m,x+side*(a+.13),y,z+.16,.29,h1,.33)
      q.beam(m,[x+side*(a+.13),y+h1,z+.16],[x+side*(.81*a+.12),y+h-.39*w,z+.16],.31,.35)
      q.beam(m,[x+side*(.81*a+.12),y+h-.39*w,z+.16],[x,y+h+.22,z+.16],.3,.35)
    }
    if(k.fine)q.box(m,x,y+h1-.06,z+.21,w+.72,.13,.37)
  }
  for(const s of sides){
    const t=frame(f,0,s*5.32,12.15)
    base(t,brick,0,0,0,4.12,12.1,4.54,red)
    for(const j of sides)pilaster(t,j*1.72,.06,2.31,11.86,.44,red)
    t.box(pale,0,6.68,0,4.25,.24,4.67)
    pointed(t,0,7.56,2.27,1.26,3.34,cream)
    for(let i=0;i<2;i++){
      const n=frame(t,0,0,0,12.16+i*4.54),a=1.76-i*.29
      base(n,brick,0,0,0,a*2,4.43,a*2,pale)
      for(let j=0;j<4;j++) {
        const side=frame(n,j*pi/2)
        if(k.fine||j===0)pointed(side,0,.52,a,1.21,3.02,red)
        else side.box(dusk,0,.5,a,1.3,2.73,.11)
      }
    }
    hip(t,brick,0,21.28,0,3.48,3.48,3.73)
    cross(t,iron,0,24.92,0,.85,1.58,.1)
    for(const j of sides)for(const n of sides) {
      t.cylinder(red,j*1.72,21.29,n*1.72,.25,.026,1.58,4)
      t.cylinder(red,j*1.98,12.13,n*1.98,.24,.034,1.37,4)
    }
    const wall=frame(f,s*pi/2)
    for(const i of [-1,0,1])pointed(wall,i*4.46-2.8*s,5.63,3.96,1.21,2.89)
  }
  const front=frame(f,0,0,15.1)
  front.box(white,0,0,-.58,6.75,11.95,1.09)
  for(const s of sides)pilaster(front,s*2.78,.07,.04,11.87,.52,brick)
  pointed(front,0,0,.01,3.08,5.8,brick,oak)
  pointed(front,0,7.42,.01,1.81,3.21)
  pediment(front,white,0,11.95,.24,7.06,3.16,.78,brick)
  cross(front,iron,0,15.11,0,1.06,1.82,.12)
  const gate=frame(front,0,0,5.39)
  for(let i=-2.5;i<=2.5;i++) {
    gate.box(rose,i*2.94,0,0,.38,2.39,.41)
    gate.box(pale,i*2.94,2.33,0,.54,.2,.56)
    gate.cylinder(brick,i*2.94,2.51,0,.24,.06,.54,4)
  }
  for(let i=-2;i<=2;i++) {
    rail(gate,2.94*i,0,0,2.63,i===0?2.43:1.96)
    if(i!==0)gate.box(ash,2.94*i,0,0,2.66,.53,.36)
  }
}

function sebastian(k) {
  const f=frame(k,rad(-9))
  base(f,gold,0,0,-1,10.24,7.71,25.81,cream)
  hip(f,brick,0,7.75,-1,10.3,26.1,1.38,0)
  const front=frame(f,0,0,12.08)
  front.box(gold,0,0,-.51,10.71,9.3,1.05)
  front.box(rose,0,0,.07,10.62,.8,.16)
  bay(front,0,0,.21,3.02,4.68,rose,oak,.4)
  for(const s of sides) {
    pilaster(front,s*2.49,0,.32,5.22,.65,pale)
    pilaster(front,s*4.87,0,.14,8.93,.62,cream)
    const side=frame(f,s*pi/2)
    for(const i of [-1,0,1]) {
      bay(side,i*6.46,3.73,5.13,1.24,2.54,cream)
      side.box(pale,i*6.46+2.4,0,5.38,.72,6.7,.72)
    }
  }
  front.box(pale,0,5.21,.36,6.38,.41,.78)
  front.box(pale,0,6.05,.19,1.99,2.39,.33)
  front.box(dusk,0,6.34,.39,1.44,1.8,.14)
  front.box(cream,0,9.22,0,10.95,.3,1.46)
  front.face(gold,[[-4,9.51],[-2.6,10.1],[-1.5,11.26],[1.5,11.26],[2.6,10.1],[4,9.51]],-.55,.89)
  cross(front,iron,0,11.27,0,1.17,1.9,.12)
  const t=frame(front,0,-5.49,-2.1)
  base(t,gold,0,0,0,4.78,11.94,5.18,pale)
  for(const s of sides)pilaster(t,s*1.94,0,2.62,11.7,.48,cream)
  t.box(cream,0,6.54,0,4.98,.4,5.44)
  chamber(t,gold,0,12,0,4.26,4.8,pale)
  chamber(t,gold,0,16.9,0,3.48,3.81,cream,false)
  dome(t,brick,0,20.79,0,1.89,2.27,pale)
  cross(t,iron,0,23.08,0,.89,1.54,.11)
}

// Only a representative section of the straight run. The 2D plan preserves
// the entire polygon and bend. The water trough is intentionally dry.
function arcos(k) {
  const f=frame(k,rad(125))
  const count=9,w=11,r=4.38,baseY=3.29,d=2.21
  for(let i=0;i<count;i++) {
    const x=(i-(count-1)/2)*w
    spandrel(f,ash,x,baseY,-d/2,w,r,1.15,d)
    for(const s of sides) {
      const face=frame(f,s<0?pi:0)
      arch(face,pale,x,baseY,d/2-.02,r,.51,.185)
      if(k.fine)for(let j=0;j<=16;j++){
        const a=j*pi/16
        face.beam(ash,[x+Math.cos(a)*r,baseY+Math.sin(a)*r,1.278],
          [x+Math.cos(a)*(r+.5),baseY+Math.sin(a)*(r+.5),1.278],.05,.048)
      }
    }
  }
  for(let i=0;i<=count;i++) {
    const x=(i-count/2)*w
    f.box(ash,x,0,0,w-2*r,baseY,d)
    f.box(grey,x,0,0,w-2*r+.62,.52,d+.61)
    f.box(pale,x,baseY-.32,0,w-2*r+.47,.33,d+.5)
    if(k.fine)for(const s of sides){
      f.beam(ash,[x,.48,s*1.55],[x,baseY-.48,s*1.09],1.39,.47)
      for(let j=0;j<4;j++)f.box(grey,x,.66+j*.58,s*1.114,w-2*r,.046,.025)
    }
  }
  f.box(pale,0,8.71,0,101.41,.31,2.49)
  for(const s of sides)f.box(ash,0,9,s*.87,101.41,.51,.46)
  f.box(grey,0,9.024,0,101.41,.04,1.26)
}

export default {'san-francisco':francisco,jardin,parian,'san-jose':jose,'san-sebastian':sebastian,'los-arcos':arcos}
