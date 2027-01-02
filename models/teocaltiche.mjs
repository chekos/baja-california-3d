import {frame,pi,rad,sides,steps} from './tools.mjs'
import {arch,cross,spandrel} from './facade.mjs'
import {hip} from './roof.mjs'
import {ash,rose,pale,cream,red,brick,sand,gold,dusk,iron,oak,green,leaf,wood,white,grey,
  bay,base,clock,column,rail,pilaster,pediment,chamber,dome,lantern,espadaña,cypress,bench} from './cantera.mjs'

// Raised octagonal bandstand. Keep sight lines through the pavilion open.
function kiosco(k) {
  const q=frame(k,0),fine=k.fine
  q.cylinder(ash,0,0,0,4.92,4.92,.22,8,pi/8)
  q.cylinder(rose,0,.22,0,4.61,4.58,1.12,8,pi/8)
  q.cylinder(pale,0,1.34,0,4.77,4.77,.21,8,pi/8)
  for(let i=0;i<8;i++) {
    const f=frame(q,i*pi/4)
    if(i===0||i===4)steps(f,ash,0,0,6.76,2.36,1.55,2.65,8)
    else {
      rail(f,0,1.55,4.02,3.18)
      if(fine) {
        f.box(red,0,.45,4.25,2.58,.64,.06)
        f.box(ash,0,.5,4.29,2.47,.54,.05)
      }
    }
    column(f,rose,-1.65,1.55,3.99,3.39,.153,white)
    arch(f,white,0,3.69,3.91,1.45,.15,.19)
    if(fine) {
      f.box(white,0,5.11,4,3.65,.14,.21)
      for(let j=-3;j<=3;j++) {
        const x=j*.38,y=3.69+Math.sqrt(1.45**2-x*x)
        if(y<5.06)f.box(iron,x,y,4,.048,5.1-y,.048)
      }
      for(const s of sides)f.beam(rose,[s*1.61,4.08,4],[s*1.08,5,4],.095)
    }
  }
  q.cylinder(pale,0,5.17,0,4.95,5.22,.27,8,pi/8)
  q.cylinder(red,0,5.44,0,5.21,5.04,.31,8,pi/8)
  dome(q,brick,0,5.68,0,4.64,2.18,cream)
  for(let i=0;i<16;i++) {
    const f=frame(k,i*pi/8)
    f.beam(cream,[-.86,6,4.51],[0,6.5,4.31],.143)
    f.beam(cream,[0,6.5,4.31],[.86,6,4.51],.143)
  }
  q.cylinder(cream,0,7.82,0,.45,.18,.56,8)
  q.sphere(iron,0,8.5,0,.18,.24,.18,8)
  if(fine)for(const s of sides)bench(k,s*7.9,0,-s*pi/2)
}

function hospitalito(k) {
  const f=frame(k,rad(85))
  // OSM resolves the exterior of the compound, not its inner divisions.
  f.prism(pale,[[-20,-16],[-13,20],[21,16],[20,4],[8,-23]],0,.12)
  const chapel=frame(f,0,-7.2,0)
  base(chapel,white,0,.12,2.2,10.3,7.36,33.7,ash)
  chapel.box(red,0,.14,2.2,10.4,.94,33.8)
  chapel.box(cream,0,7.5,18.61,10.44,.84,1.03)
  chapel.box(ash,0,8.29,18.61,10.78,.21,1.25)
  bay(chapel,0,.13,19.06,3.35,4.34,grey,oak,.51)
  for(const s of sides)pilaster(chapel,s*2.64,.1,19.05,4.82,.65,grey)
  chapel.box(grey,0,4.83,19.15,6.2,.42,.58)
  chapel.box(grey,0,5.38,19.14,1.91,2.06,.27)
  chapel.box(dusk,0,5.62,19.33,1.23,1.58,.1)
  if(k.fine)rail(chapel,0,5.52,19.45,1.44,.85)
  espadaña(chapel,0,8.48,18.7,grey,pale,1.03)
  for(const s of sides) {
    const wall=frame(chapel,s*pi/2)
    for(let i=-1;i<=1;i++) {
      bay(wall,i*8,3.62,5.141,1.2,2.43,ash,dusk)
      wall.box(cream,i*8+3.6,.1,5.37,.9,6.87,.74)
    }
  }
  const side=frame(f,rad(-8.6),9.6,16.8)
  base(side,white,0,.12,-3.9,22.8,4.85,8.4,red)
  side.box(red,0,.12,.34,22.8,.92,.18)
  for(const i of [-2,-1,0,1,2]) {
    if(i===-1)bay(side,-4.32,.12,.33,3.1,3.8,grey,oak,.27)
    else {
      side.box(ash,4.32*i,1.3,.32,1.78,2.22,.29)
      side.box(dusk,4.32*i,1.48,.51,1.42,1.79,.12)
      if(k.fine)rail(side,i*4.32,1.5,.63,1.45,1.6)
    }
  }
  base(f,cream,5,.12,-12,16,5.02,10,ash)
  base(f,white,13.5,.12,1,5,4.3,16,red)
  if(k.fine) {
    cypress(f,5,.2,5.9)
    for(const x of [-1,2,5,8,11]) {
      f.box(ash,x,.12,-5.73,.4,2.43,.45)
      spandrel(f,cream,x+1.5,2.55,-6,3,1.3,.24,.5)
    }
  }
}

function dolores(k) {
  const f=frame(k,rad(175))
  f.prism(ash,[[22.4,-47.9],[-20.4,-46.4],[-24.5,11],[-22.8,45.5],[22.8,46]],0,.18)
  base(f,ash,0,.18,0,18.4,15.63,83,rose)
  base(f,ash,0,.18,-11,45,15.07,18.5,rose)
  // Barrel vaults under the octagonal drum.
  const vault=(g,z,d,r,h)=>{
    const shape=new g.T.CylinderGeometry(r,r,d,g.steps(10,30),1,false,-pi/2,pi).rotateX(-pi/2)
    g.add(shape,sand,[0,h,z])
  }
  vault(f,-.9,77,7.7,15.2)
  vault(frame(f,pi/2,0,-11),0,43.4,7.21,14.6)
  for(const s of sides){
    const side=frame(f,s*pi/2)
    for(const v of [-32,-23,-14,-5,28,36]){
      const u=v*s
      side.box(rose,u+3*s,.18,9.65,1.3,15,1.93)
      bay(side,u,9,9.24,2.31,4.81,pale,dusk,.3)
    }
    const wing=frame(f,s*pi/2,0,-11)
    pediment(wing,rose,0,15.28,22.56,18.33,4.4)
    bay(wing,0,.18,22.46,4.6,7,pale,oak,.58)
    for(const t of sides)pilaster(wing,t*6.4,.18,22.55,14.9,1.05,rose)
  }
  const drum=frame(f,0,0,-11)
  drum.cylinder(ash,0,15,0,11.75,11.75,8.44,8,pi/8)
  drum.cylinder(pale,0,22.93,0,12.11,12.11,.51,8,pi/8)
  for(let i=0;i<8;i++){
    const side=frame(drum,i*pi/4)
    bay(side,0,18.18,10.83,2.4,4.19,pale)
    if(k.fine)pilaster(side,-4,16,10.77,6.7,.69,rose)
  }
  dome(drum,brick,0,23.51,0,11.05,11.1,pale)
  lantern(drum,0,34.48,0,1.92)
  const front=frame(f,0,0,41.4)
  base(front,rose,0,.18,-3,22,18.6,10,pale)
  base(front,ash,0,.18,.98,14,17.81,2.73,rose)
  bay(front,0,.2,2.34,5.23,7.77,pale,oak,.55)
  bay(front,0,10.13,2.34,3.72,5.56,pale,dusk,.52)
  for(const s of sides)for(const x of [3.91,5.9]){
    pilaster(front,s*x,.18,2.45,8.72,.88)
    pilaster(front,s*x,9.44,2.45,7.57,.78)
  }
  front.box(pale,0,8.93,2.52,14.87,.55,1)
  front.box(pale,0,17.18,2.52,15.5,.71,1)
  front.face(rose,[[-8,17.89],[8,17.89],[4.6,21],[2.5,23.37],[-2.5,23.37],[-4.6,21]],.23,2.09)
  clock(front,0,20.48,2.42,1.63)
  pediment(front,ash,0,23.25,2.56,5.8,1.5,2.31)
  cross(front,iron,0,24.74,1.75,1.54,2.86,.22)
  for(const s of sides){
    const tower=frame(f,0,s*14.1,38.54)
    base(tower,ash,0,.18,0,9.4,19.85,11,pale)
    for(const t of sides)pilaster(tower,t*3.86,.18,5.62,19.3,.97,rose)
    bay(tower,0,.19,5.51,3.5,6.13,pale,oak,.53)
    bay(tower,0,11.4,5.51,2.74,4.86,pale,dusk,.36)
    tower.box(rose,0,8.93,0,10,.58,11.86)
    chamber(tower,rose,0,20.05,0,8.16,7.98,pale)
    chamber(tower,ash,0,28.07,0,6.51,6.35,pale,false)
    hip(tower,grey,0,34.52,0,6.64,6.64,7.46)
    tower.cylinder(pale,0,41.66,0,.58,.33,.73,8)
    cross(tower,iron,0,42.37,0,1.42,2.37,.16)
    if(k.fine)for(const x of sides)for(const z of sides){
      tower.cylinder(pale,x*3.2,34.51,z*3.2,.44,.25,1.71,8)
      tower.sphere(rose,x*3.2,36.3,z*3.2,.28,.35,.28,8)
    }
  }
}

// A point anchor cannot establish an exterior survey. The raised forecourt
// stays clear of the mapped street on the south side of the point.
function santuario(k) {
  const f=frame(k,rad(-4))
  f.box(grey,0,0,-5.64,16.38,1.86,28.4)
  f.box(pale,0,1.85,-5.64,16.61,.2,28.55)
  for(const s of sides) {
    f.box(ash,s*5.28,2.04,8.18,5.67,.63,.55)
    f.box(rose,s*5.28,2.66,8.18,5.81,.2,.71)
    f.box(ash,s*7.91,2.04,-.67,.63,.66,17.68)
  }
  steps(f,rose,0,0,12,4.84,2.05,4.86,12)
  const n=frame(f,0,-1.57,1.81,2.04)
  base(n,grey,0,0,-10.2,9.15,9.82,20.4,rose)
  hip(n,ash,0,9.86,-10.2,9.31,20.5,1.4,0)
  n.box(pale,0,0,.18,9.34,9.68,.63)
  bay(n,0,0,.51,2.72,4.65,rose,oak,.43)
  n.box(rose,0,5.04,.65,7.55,.4,.63)
  n.box(rose,0,5.95,.54,2.23,2.63,.31)
  n.box(dusk,0,6.32,.76,1.48,1.92,.19)
  pediment(n,rose,0,9.62,.72,10.05,2.45,.66,pale)
  n.add(new k.T.CylinderGeometry(.56,.56,.27,12).rotateX(pi/2),dusk,[0,10.72,.8])
  cross(n,iron,0,12.09,.18,1.15,1.94,.13)
  for(const s of sides) {
    pilaster(n,s*2.42,0,.54,5,.59,rose)
    pilaster(n,s*4.31,0,.54,9.61,.6,rose)
    const side=frame(n,s*pi/2)
    for(let i=0;i<3;i++)bay(side,s*(4+i*5.8),5.36,4.55,1.27,2.8,rose)
  }
  const t=frame(n,0,6.89,-2.11)
  base(t,grey,0,0,0,4.87,10.22,5.56,rose)
  chamber(t,rose,0,10.26,0,4.45,4.84,pale)
  chamber(t,rose,0,15.18,0,3.65,3.84,pale,false)
  t.cylinder(ash,0,19.09,0,1.86,1.8,1.29,8)
  dome(t,rose,0,20.41,0,1.99,2.02)
  cross(t,iron,0,22.44,0,.94,1.79,.12)
  espadaña(n,-4.71,8.1,-4.7,rose,pale,.71)
  cypress(f,6.51,5.73,7.4)
  cypress(f,-6.74,.14,5.74)
}

function renacimiento(k) {
  // Only the pitch is mapped. This section interprets the seating inside it.
  const f=frame(k),n=k.steps(26,56)
  f.cylinder(sand,0,0,0,27.96,27.96,.16,n)
  f.arc(red,17.15,17.45,.14,1.52,-pi,pi,n)
  f.arc(cream,17.12,17.49,1.65,.11,-pi,pi,n)
  f.arc(gold,19,27.82,.12,2.13,-pi,pi,n)
  f.arc(ash,26.88,27.97,.1,5.98,-pi,pi,n)
  f.arc(cream,26.74,28.07,6,.31,-pi,pi,n)
  const levels=k.steps(4,9)
  for(let i=0;i<levels;i++) {
    const r=19+i*(7.92/levels)
    f.arc(i%2===0?white:cream,r,r+7.92/levels,2.2,.18+3.76*(i+1)/levels,-pi,pi,n)
  }
  const start=-.62,end=pi-.72
  f.arc(brick,20.25,28.11,10.6,.33,start,end,k.steps(14,34))
  f.arc(red,20.23,20.5,10.26,.42,start,end,k.steps(14,34))
  for(let i=0;i<=10;i++) {
    const q=frame(k,start+i*(end-start)/10)
    q.box(iron,0,5.7,26.24,.28,4.88,.29)
    if(k.fine) {
      q.beam(iron,[0,8.7,26.3],[0,10.54,20.45],.14)
      q.box(iron,0,10.44,24.09,.2,.17,7.59)
    }
  }
  for(let i=0;i<8;i++) {
    const q=frame(k,pi*i/4)
    q.box(gold,0,.02,27.86,4.58,5.76,.67)
    bay(q,0,.08,28.17,2.84,4.57,cream,oak,.25)
    q.box(red,0,5.56,27.88,4.86,.31,1.03)
    if(k.fine) {
      const passage=frame(q,pi)
      steps(passage,pale,0,2.3,-18.98,1.03,3.91,7.9,14)
      for(let i=-2;i<=2;i++)q.box(white,i*.62,1.56,17.47,.23,.15,.14)
    }
  }
}

function mercado(k) {
  // The mapped path follows the south wall. Recess the masonry by 16 cm
  // inside its approximate plan so the pilasters stay clear of the route.
  const f=frame(k,rad(-94))
  f.prism(cream,[[-20.5,16.8],[-18.4,-16.3],[20.14,-16.5],[18.64,15.8]],0,6.51)
  f.prism(ash,[[-20.7,16.96],[-18.6,-16.51],[20.48,-16.73],[19,15.98]],6.51,.41)
  for(let i=-1;i<2;i++){
    const t=frame(f,pi/2,12.36*i,0)
    hip(t,pale,0,6.91,0,32.48,12.37,1.03)
    t.box(cream,0,7.54,0,24,.52,1.48)
  }
  for(let j=0;j<4;j++) {
    const along=j%2===0
    const t=frame(f,[.025,pi/2-.046,pi+.005,-pi/2-.061][j],[0,19.4,0,-19.45][j],[16.3,0,-16.4,0][j])
    const n=along?9:7
    for(let i=-(n-1)/2;i<=(n-1)/2;i++){
      const x=i*(along?4.2:4.26)
      t.box(ash,x,0,.17,4.18,1.21,.23)
      t.box(dusk,x,.19,.22,3.34,3.52,.22)
      t.box(i===0?red:sand,x,3.72,.32,4.19,.56,.55)
      t.box(rose,x+1.99,.06,.26,.54,5.87,.37)
      t.box(dusk,x,4.63,.12,3.31,.97,.23)
      if(k.fine){
        t.box(i%2===0?brick:green,x,3.56,.62,3.84,.23,1.36)
        t.box(pale,x,3.27,1.28,3.81,.34,.1)
        for(const s of sides)t.box(pale,x+s*.65,4.6,.26,.14,1.1,.19)
        if(i!==0)for(let h=0;h<6;h++)t.box(oak,x,2.63+h*.14,.35,3.23,.09,.12)
      }
    }
  }
}

export default {kiosco,hospitalito,dolores,santuario,renacimiento,mercado}
