import {frame, paint, pi, rad, sides, pane, steps} from './tools.mjs'
import {arch, bow, opening, spandrel, letters} from './facade.mjs'
import {hip, gable} from './roof.mjs'

// The long walls follow the NW–SE axes of the mapped compound. Local +Z
// faces Boulevard Costero. The 1930s wing across the gardens is absent.
function riviera(k) {
  const [lime,stone,roof,rust,iron,timber,glass,walk,clay,leaf,ochre]=paint(
    ['Cal',0xfff7e9],['Cantera',0xe6d6bc],['Teja',0xae4f30],['Alero',0x813727],
    ['Reja',0x322f33,.28],['Cedro',0x654130],['Cristal',0x284450,.18,.48],['Explanada',0xdcb992],
    ['Terracota',0xb86141],['Jardineras',0x67773f],['Fachada',0xe9bc7d])
  const f=frame(k,rad(-47)),fine=k.fine
  const wing=(x,z,w,d,h,ridge=0)=>{
    f.box(lime,x,0,z,w,h,d)
    f.box(stone,x,.04,z,w+.23,.67,d+.24)
    if(ridge) {
      f.box(rust,x,h-.28,z,w+.45,.28,d+.48)
      hip(f,roof,x,h+.1,z,w+1.05,d+1.02,ridge)
    } else {
      f.box(stone,x,h-.12,z,w+.22,.24,d+.21)
      f.box(walk,x,h+.08,z,w-.78,.13,d-.78)
      if(fine)for(const s of sides) {
        f.box(lime,x+s*(w/2-.16),h,z,.32,.66,d)
        f.box(lime,x,h,z+s*(d/2-.16),w,.66,.32)
      }
    }
  }
  // Salons and service volumes around the pitched central roof.
  wing(-36.1,-7.2,40.8,29.6,8.45,3.05)
  wing(-8,-6,13.8,31.3,7.1)
  wing(6.7,-3,15.8,27.4,6.4,1.74)
  wing(-34.35,15.2,13.1,22.2,11.5,3.4)
  wing(-47.45,13.7,13.6,21.1,8.38)
  wing(-20.8,12.8,13.9,19.9,8.5)
  wing(-8.5,18.1,11.45,22.6,7.43,1.78)
  wing(7.3,17.8,20,17.6,9.9,2.7)
  wing(24.4,11.7,16.2,28.9,6.3)
  wing(24.8,-9.9,9.5,16.1,5.9,1.5)
  wing(17.1,-8.2,7,16.7,6.65)
  wing(38.5,0,14.2,11.1,5.5,1.8)
  wing(49.7,-11.7,9.1,24.1,6.02)
  wing(61.5,-.8,17.2,16.9,7.06,2.42)
  wing(49.9,2.7,8.8,6.7,5.7,1.4)
  f.cylinder(lime,22.25,.04,24,7.58,7.58,6.32,12,pi/12)
  f.cylinder(roof,22.25,6.3,24,8,.5,2.43,12,pi/12)
  // The square tower has an open upper loggia under a shallow tile roof.
  const tower=frame(f,0,13.6,19.25)
  tower.box(lime,0,0,0,6.5,15.9,6.3)
  for(const [y,w,h,material] of [[13.3,6.9,.25,stone],[15.37,6.74,.26,stone],[15.65,7.1,.42,lime]])
    tower.box(material,0,y,0,w,h,w-.12)
  for(let j=0;j<4;j++) {
    const side=frame(tower,j*pi/2)
    side.box(iron,0,13.73,3.25,.66,1.17,.12)
    for(let n=0;n<4;n++)side.box(lime,-2.33+n*1.55,16,2.36,.37,1.95,.37)
    if(fine)side.box(timber,0,17.78,2.34,5.3,.23,.42)
  }
  hip(tower,roof,0,18.13,0,6.74,6.74,1.47)
  tower.cylinder(timber,0,19.53,0,.091,.067,.79,8)
  // Main southwest elevation. Grilled windows, recessed timber portal and balcony.
  function bars(q,x,y,z,w,h,balcony=false) {
    const u=frame(q,0,x,z,y)
    u.box(glass,0,0,.04,w,h,.15)
    if(!fine)return
    u.box(stone,0,-.19,.18,w+.53,.2,.47)
    for(const s of sides)u.box(iron,s*w*.5,0,.16,.11,h,.16)
    const n=Math.max(4,Math.round(w/.32))
    for(let i=1;i<n;i++)u.box(iron,w*(i/n-.5),0,.2,.056,h,.08)
    for(const a of [.26,.81])u.box(iron,0,h*a,.18,w+.2,.089,.11)
    if(balcony) {
      u.box(stone,0,-.38,.46,w+.82,.31,1.12)
      u.box(iron,0,h*.36,1,w+.44,.095,.1)
      for(let i=0;i<=n;i++)u.box(iron,(w+.38)*(i/n-.5),-.1,1,.062,.1+h*.36,.07)
      hip(u,roof,0,h+.33,.46,w+.88,1.48,.51)
    }
  }
  for(let i=0;i<4;i++)bars(f,-52.1+3.15*i,1.44,24.29,1.87,4.29)
  for(let i=0;i<3;i++)bars(f,-25.17+4.46*i,1.5,22.78,2.12,4.31)
  for(let i=0;i<4;i++)bars(f,-.11+4.65*i,1.56,26.62,2.37,5.92,i===0)
  bars(f,-34.35,6.89,26.3,4.67,2.86,true)
  // The otherwise angular compound has a scalloped parapet. Use short
  // concave profiles between the raised caps without baked decoration.
  for(let i=0;i<=4;i++) {
    const x=-41.32+3.48*i
    f.box(lime,x,8.13,26.45,.55,4.31,.67)
    f.box(stone,x,12.37,26.45,.88,.23,.96)
    f.box(lime,x,12.6,26.45,.61,.18,.77)
    if(i===4)break
    const curve=Array.from({length:9},(_,n)=>[x+3.48*n/8,11.95-.65*Math.sin(pi*n/8)])
    f.face(lime,[[x,10.7],...curve,[x+3.48,10.7]],25.82,.76)
  }
  f.box(lime,-34.37,0,27.2,7.25,6.75,2.5)
  opening(f,iron,-34.37,.7,28.48,4.5,5.26)
  arch(f,ochre,-34.37,3.71,28.45,2.26,.38,.33)
  f.box(timber,-34.37,.74,28.58,4.17,3.1,.11)
  f.box(stone,-34.37,0,29.11,6.53,.74,1.9)
  steps(f,clay,-34.37,0,32.5,6.54,.74,2.52,5)
  for(const s of sides) {
    f.box(ochre,-34.37+s*2.46,.74,28.63,.41,3.03,.46)
    for(let i=0;i<3&&fine;i++)f.box(iron,-34.37+s*1.1,1+i*.91,28.68,1.5,.09,.1)
  }
  if(fine) {
    for(let i=0;i<8;i++)bars(frame(f,pi),52-i*4.7,1.7,22.1,1.82,3.16)
    for(let i=0;i<6;i++)bars(frame(f,-pi/2),-19+i*4.1,2,56.55,1.72,3.7)
    for(let i=0;i<4;i++)bars(frame(f,pi/2),-5+i*3.63,1.37,70.125,1.46,2.71)
  }
  for(let j=0;j<3;j++)bars(f,55.91+j*5.5,1.52,7.65,1.97,3.46)
  f.box(walk,-8.24,.01,36,99,.115,9)
  f.box(walk,-34.5,.01,31.81,17,.112,9.2)
  // Garden arcade and its entry loggia. Leave the arch openings clear.
  const gallery=frame(f,0,18.75,37)
  for(let i=0;i<5;i++) {
    const x=i*6.17
    gallery.box(lime,x,0,0,.93,3.21,.94)
    gallery.box(stone,x,0,0,1.23,.62,1.13)
    if(i<4)spandrel(gallery,lime,x+3.085,3.16,-.4,6.17,2.62,.47,.8)
  }
  gallery.box(roof,12.3,6.24,0,25.45,.28,1.21)
  gallery.box(lime,24.68,0,-4,.86,5.2,8)
  gallery.box(lime,18.45,0,-4,.86,5.2,8)
  hip(gallery,roof,21.61,6.54,-3,8.4,7.42,1.42)
  if(fine) {
    for(const x of [-53,-46,-40,-29,-23,-17,-12,-5,5,14]) {
      f.cylinder(clay,x,.16,33,.44,.64,.9,10)
      f.cylinder(leaf,x,1.01,33,.31,.32,.53,8)
      f.sphere(leaf,x,1.7,33,.69,.85,.7,8)
    }
    for(const x of [-37.47,-31.27]) {
      f.box(iron,x,3.69,28.59,.11,.29,.65)
      f.box(iron,x,3.18,28.91,.32,.62,.31)
      f.box(ochre,x,3.29,28.92,.34,.39,.34)
    }
    for(let j=0;j<7;j++) {
      const x=-53.2+j*3.02
      f.box(rust,x,5.76,7.61,.18,2.11,.49)
    }
  }
}

export default {riviera}
