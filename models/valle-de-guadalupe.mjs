import {frame, paint, sides, pi, rad, steps, pane} from './tools.mjs'
import {arch, spandrel, letters} from './facade.mjs'
import {gable, hip} from './roof.mjs'

// Thin planes break up the masonry without using a photograph or texture.
function masonry(f,stones,x,y,z,w,h,cols,rows) {
  if(!f.fine)return
  const cell=w/cols, rise=h/rows
  for(let j=0;j<rows;j++)for(let i=0;i<=cols;i++) {
    const shift=j%2*.5
    const a=Math.max(0,i-shift),b=Math.min(i+1-shift,cols)
    if(a===b)continue
    f.add(new f.T.PlaneGeometry((b-a)*cell-.024,rise-.022),stones[(i*17+j*3+i*j*4)%stones.length],
      [x-w/2+(a+b)*cell/2,y+(j+.5)*rise,z])
  }
}

function museo(k) {
  const [rock,light,sand,toast,glass,steel,soffit,step,deep,bar,olive]=paint(
    ['Piedra local',0xb3977a],['Piedra clara',0xe2ceb1],['Arena',0xd1b899],['Ocre',0xc29d7f],
    ['Vidrio ahumado',0x243f48,.13,.23],['Cubiertas',0x50585b,.2,.51],
    ['Plafón',0xcdb78c],['Escalones',0xe5d8c1],['Acceso',0x1e282b],
    ['Barandal',0x38424a,.22,.55],['Follaje',0x737f48])
  const f=frame(k,rad(55)), stone=[sand,toast,light,sand,light,toast,sand]
  // A V formed by stepped fans of three roofs on either side of the entrance.
  f.prism(rock,[[-15,-19],[-7,-22],[7,-22],[15,-19],[0,5]],0,7.86)
  f.prism(steel,[[-15,-19],[-7,-22],[7,-22],[15,-19],[0,5]],7.85,.31)
  f.box(step,0,0,6,28,2.85,10)
  f.box(deep,0,.01,11.08,7.1,2.15,.23)
  f.box(sand,0,2.05,11.11,7.7,.92,.4)
  if(k.fine)letters(f,deep,'MUSEO',0,2.28,11.37,3.65,.49,.041)
  f.box(light,0,2.84,5.2,.55,6.31,.55)
  for(const s of sides) {
    const q=frame(f,-s*pi/6,0,4.6)
    for(const [j,[x0,w,back,front,yl,yr]] of [
      [0,10,-30,0,8.91,12.4],[10.2,10,-27,2.3,7.93,9.75],[20.4,9,-23,1,6.5,8.2]
    ].entries()) {
      const d=front-back,x=s*(x0+w/2),z=(front+back)/2
      q.box(rock,x,0,z,w,2.9,d)
      const material=j===1?sand:glass
      q.box(material,x,2.9,z,w,yl-3,d-.25)
      q.face(material,[[s*x0,yl-.2],[s*(x0+w),yl-.2],[s*(x0+w),yr],[s*x0,yl]],back+.12,d-.25)
      if(j===1)masonry(q,stone,x,2.91,front-.11,w,yl-2.99,11,8)
      if(j!==1)for(let i=0;i<=k.steps(3,6);i++) {
        const a=i/k.steps(3,6)
        q.box(bar,s*(x0+a*w),2.85,front,.115,yl-2.88+(yr-yl)*a,.18)
      }
      const slope=s*Math.atan2(yr-yl,w)
      const lip=(m,y,thick,extra)=>q.add(new k.T.BoxGeometry(
        Math.hypot(w,yr-yl)+.24,thick,d+extra).rotateZ(slope),m,[x,y+(yr+yl)/2,z+.45])
      lip(soffit,.02,.36,2)
      lip(steel,.32,.37,2.14)
      if(k.fine)for(let v=back+2;v<front;v+=3)q.box(bar,x,(yl+yr)/2+.52,v,.083,.08,2.95)
      const balcony=frame(q,pi,x,back+.05)
      balcony.box(step,0,2.54,1,w,.4,2.7)
      balcony.box(bar,0,4.04,2.24,w,.09,.1)
      for(let a=0;a<=k.steps(3,10);a++) {
        const u=(a/k.steps(3,10)-.5)*w
        balcony.box(bar,u,2.9,2.24,.074,1.16,.074)
        if(k.fine)balcony.box(bar,u,2.9,.16,.075,yl-3,.12)
      }
      if(j===2) {
        const side=frame(q,s*pi/2,s*(x0+w),z)
        side.box(sand,0,0,.07,d,3.3,.17)
        for(let u=-d/2+.5;u<=d/2;u+=3.82)side.box(rock,u,3.22,.06,.57,4.93,.38)
      }
    }
    steps(f,step,s*9.15,0,18.3,10.45,2.85,7.35,k.steps(9,17))
    f.box(sand,s*3.71,0,11,1,2.94,1.12)
    for(const x of [3.73,14.52]) {
      const flank=frame(f,pi/2,s*x,0)
      flank.face(sand,[[-18.4,0],[-10,0],[-10,3.3],[-11,3.3],[-18.4,.34]],-.28,.56)
      f.beam(light,[s*x,.39,18.4],[s*x,3.35,11],.12,.54)
    }
    f.box(rock,s*19.3,0,12.27,8.95,3.08,9.63)
    masonry(f,stone,s*19.3,.06,17.1,8.94,2.99,11,6)
    f.box(light,s*19.3,3.06,12.27,9.21,.14,9.9)
    for(let i=0;i<3;i++) {
      const dx=s*(18.7+i*1.5)
      f.cylinder(toast,dx,3.17,13.66,.14,.08,1.2,6)
      f.sphere(olive,dx,4.88,13.66,1.1,1.53,1.3,k.steps(6,10))
    }
    f.box(bar,s*3.15,2.98,11.2,6.1,.064,.08)
    for(let i=1;i<=4;i++)f.box(bar,s*i*1.5,2.97,11.2,.066,.84,.066)
    f.box(bar,s*3.15,3.8,11.2,6.1,.086,.08)
  }
}

// A few broad, irregular crowns on the model only. These are landscape symbols.
function oak(f,wood,green,lime,x,z,h) {
  const q=frame(f,x*.37,x,z)
  q.cylinder(wood,0,0,0,h*.052,h*.034,h*.48,7)
  const n=q.steps(3,7)
  for(let i=0;i<n;i++) {
    const a=2*pi*i/n,r=h*(.31+.04*Math.cos(5*i))
    const p=[r*Math.cos(a),h*(.69+.08*Math.sin(3*i)),r*Math.sin(a)]
    q.beam(wood,[0,h*.3,0],p,h*.044)
    q.sphere(i%3?green:lime,...p,h*.39,h*.25,h*.32,q.steps(6,9))
  }
  q.sphere(green,0,h*.82,0,h*.42,h*.22,h*.47,q.steps(6,9))
}

function barrel(f,wood,iron,x,y,z) {
  f.cylinder(wood,x,y,z,.32,.405,.54,10)
  f.cylinder(wood,x,y+.54,z,.405,.32,.54,10)
  for(const h of [.11,.54,.97]) {
    const r=h===.54?.41:.35
    f.cylinder(iron,x,y+h-.03,z,r,r,.059,10)
  }
}

function liceaga(k) {
  const [earth,wall,tile,clay,ivory,iron,glass,oakwood,green,lime,gravel,sand]=paint(
    ['Tierra',0xb06e48],['Aplanado',0xd29b6c],['Teja',0x974b35],['Barro',0xcc7049],
    ['Piedra',0xe8c59e],['Herrajes',0x393c38,.23,.52],['Cristal',0x314a4d,.1,.32],
    ['Roble',0x77482d],['Encino',0x62773c],['Hoja',0x819444],['Grava',0xbca287],['Cantera',0x946347])
  const f=frame(k,rad(-30))
  f.prism(gravel,[[-13.5,-26],[7.83,-26],[10,13],[7.9,26.7],[-6.27,33.21],[-13.4,24]],0,.045)
  f.box(earth,-1.88,0,-7.4,18.4,5.8,35.57)
  f.box(sand,4.41,0,-28.2,5.66,5.03,6.52)
  f.box(tile,4.41,5,-28.2,6.12,.22,7)
  gable(f,wall,tile,-1.88,5.8,-7.4,18.4,35.57,1.49,.42,ivory)
  f.box(earth,-5.3,0,16.2,11.6,4.7,13.3)
  f.box(tile,-5.3,4.68,16.2,12,.23,13.6)
  for(const s of sides) {
    if(k.fine) {
      for(let j=0;j<35;j++) {
        const v=j-24.5
        f.beam(clay,[-1.88,7.48,v],[-1.88+s*9.5,5.94,v],.047)
      }
    }
    const side=frame(f,s*pi/2,-1.88+s*9.18,-7.4)
    side.box(sand,0,0,.04,35.57,1,.08)
    side.box(ivory,0,5.49,.09,35.57,.14,.2)
    for(let i=0;i<6;i++) {
      const x=(i-2.5)*5.72
      side.box(wall,x-2.74,0,.1,.34,5.63,.27)
      pane(side,glass,iron,x,3.15,.06,3.33,1.65,4,2)
      side.box(ivory,x,3.01,.16,3.61,.14,.27)
    }
  }
  const q=frame(f,rad(24.6),.73,29.71)
  q.box(wall,0,0,-10.17,15.5,5.16,14.42)
  q.box(clay,0,0,-1.2,16.2,.35,4.6)
  hip(q,tile,0,5.44,-8.7,16.8,18.2,1.96,4)
  q.box(ivory,0,5.01,-.19,16.21,.28,.86)
  for(const x of [-7.72,-3.86,0,3.86,7.72]) {
    q.box(wall,x,0,-.18,.59,3.04,.58)
    q.box(earth,x,.25,-.16,.84,.82,.79)
    q.box(ivory,x,2.8,-.18,.81,.22,.84)
  }
  for(let i=0;i<4;i++) {
    const x=3.86*(i-1.5)
    spandrel(q,wall,x,3,-.47,3.86,1.61,.51,.6)
    if(k.fine)arch(q,ivory,x,3,.129,1.61,.16,.093)
    pane(q,glass,iron,x,.34,-2.95,3.25,3.61,5,3)
    q.box(oakwood,x,3.93,-2.78,3.4,.24,.28)
  }
  for(const s of sides) {
    const side=frame(q,s*pi/2,s*7.75,-10.17)
    side.box(earth,0,0,.06,14.42,1,.14)
    for(let j=-1;j<=1;j++) {
      pane(side,glass,iron,j*4.54,1.62,.073,2.69,2.3,3,2)
      side.box(ivory,j*4.54,1.41,.09,3.04,.22,.23)
      side.box(ivory,j*4.54,3.91,.09,3.1,.21,.23)
    }
    side.box(ivory,0,4.9,.11,14.42,.24,.28)
  }
  steps(q,ivory,0,0,1.85,15.53,.35,.8,3)
  if(k.fine)for(const x of [-6.24,6.24])barrel(q,oakwood,iron,x,.35,.54)
  // Follow the curved driveway with a modest edge of warm paving.
  q.box(gravel,0,0,2.31,15.8,.046,1.05)
  for(let j=-5;j<=5;j++) {
    q.box(clay,j*1.34,0,2.28+.009*j*j,1.33,.064,.78)
    if(k.fine&&j%2)q.cylinder(oakwood,j*1.34,0,2.68+.009*j*j,.081,.08,.56,6)
  }
  oak(f,oakwood,green,lime,13,12,6.2)
  oak(f,oakwood,green,lime,-12,27,7.5)
  if(k.fine)oak(f,oakwood,green,lime,13,3,7.4)
}

// Six spokes. The two diagonal walks in this snapshot extend to the east.
// Keep the western half open. A detected roof is shown as a simple canopy.
function porvenir(k) {
  const [green,ochre,limestone,curb,tile,metal,wood]=paint(
    ['Superficie del parque',0x9aa967],['Camino',0xd4ac7f],['Plaza',0xe9cf9f],
    ['Borde',0x966f53],['Cubierta indicativa',0xa6573a],['Apoyos',0x3f4f44],['Madera',0x866344])
  const f=frame(k,rad(24.8))
  f.prism(green,[[-49.7,49.2],[50.3,48.6],[50.9,-48.1],[-50.7,-48.8]],0,.06)
  const q=frame(f,0,-1.52,3.42)
  q.cylinder(curb,0,.06,0,11.35,11.35,.048,k.steps(32,64))
  q.cylinder(ochre,0,.106,0,11.17,11.17,.055,k.steps(32,64))
  q.cylinder(curb,0,.158,0,9,9,.041,k.steps(32,64))
  q.cylinder(limestone,0,.198,0,8.82,8.82,.041,k.steps(32,64))
  for(const [x,z,u,v] of [[5.5,-3.5,50.9,-48.1],[8.4,4.4,50.45,4.08],[-1.3,-6.7,-.57,-48.4],
    [5.3,11.2,50.3,48.6],[-.7,13.4,-1.45,48.9],[-11.5,3.5,-50.2,3.1]]) {
    const l=Math.hypot(u-x,v-z),a=Math.atan2(u-x,v-z)
    const g=frame(f,a,(u+x)/2,(v+z)/2)
    g.box(ochre,0,.06,0,2.12,.074,l)
    for(const s of sides)g.box(curb,s*1.11,.06,0,.11,.082,l)
    if(k.fine)for(let at=-l/2+2;at<l/2;at+=2)
      g.box(curb,0,.133,at,2.12,.003,.025)
  }
  const r=frame(f,rad(-8.4),-3,5.18)
  r.box(ochre,0,.239,0,8.78,.2,7.23)
  for(const s of sides)for(const t of [-1,0,1]) {
    r.box(metal,s*3.89,.44,t*3.01,.18,2.83,.18)
    if(k.fine)r.beam(wood,[s*3.89,2.35,t*3.01],[s*3.02,3.11,t*3.01],.1)
  }
  r.box(wood,0,3.11,0,8.18,.19,6.56)
  hip(r,tile,0,3.38,0,8.91,7.22,1.03,2.28,.18)
}

function ruso(k) {
  const [lime,clay,shadow,wood,trim,eave,tin,glass,stone]=paint(
    ['Cal sobre adobe',0xf8f1e4],['Adobe',0xc4aa8d],['Umbral',0x283237],
    ['Madera',0x725040],['Carpintería',0x4e665e],['Alero',0x473a34],
    ['Cubierta',0x71625a],['Cristal',0x46575e,.14,.31],['Escalón',0xd2c2ad])
  const q=frame(k,rad(-158.5))
  q.box(lime,1.96,0,-3.41,12.76,3.46,13.18)
  q.box(clay,1.96,0,-3.41,12.86,.41,13.28)
  const ridge=frame(q,pi/2,1.96,-3.41)
  gable(ridge,lime,tin,0,3.45,0,13.2,12.82,2.34,.55,eave)
  q.box(lime,-.52,0,-13.17,7.8,3.02,6.54)
  q.box(clay,-.52,0,-13.16,7.89,.36,6.65)
  gable(q,lime,wood,-.52,3,-13.14,7.8,6.64,1.42,.24,eave)
  // Deep, framed openings and a simple sill on the street side.
  function window(f,x,z) {
    f.box(wood,x,.91,z,1.39,1.76,.15)
    pane(f,glass,trim,x,1.01,z+.065,1.19,1.56,3,3,.105)
    f.box(trim,x,.85,z+.071,1.54,.13,.28)
    f.box(trim,x,2.61,z+.043,1.51,.15,.19)
  }
  for(const s of sides) {
    window(q,1.96+s*3.75,3.21)
    const side=frame(q,s*pi/2,1.96+s*6.37,-3.41)
    for(const x of [-4.18,0,4.18])window(side,x,0)
    side.box(eave,0,3.38,0,13.47,.16,.19)
    q.box(eave,1.96,3.31,-3.41+s*7.04,13.9,.18,.16)
  }
  q.box(shadow,1.96,.11,3.22,1.63,2.68,.12)
  q.box(wood,1.96,.11,3.29,1.37,2.51,.11)
  q.box(trim,1.96,2.77,3.3,1.95,.18,.24)
  for(const s of sides) {
    q.box(trim,1.96+.8*s,.14,3.31,.15,2.63,.18)
    if(k.fine)for(let i=0;i<3;i++)
      q.box(eave,1.96+s*.35,.32+i*.74,3.35,.48,.57,.024)
  }
  steps(q,stone,1.96,0,3.98,2.26,.24,.7,2)
  if(k.fine)for(let i=0;i<=20;i++) {
    const x=-4.71+i*.666
    q.beam(wood,[x,3.22,3.7],[x,3.26,3.16],.084)
    for(const s of sides)q.beam(eave,[x,5.94,-3.41],[x,3.42,-3.41+s*7.1],.023)
  }
}

function cetto(k) {
  const [yard,lime,wall,roof,stone,door,glass,frameSteel,tank,seam,metal]=paint(
    ['Patio',0xc3af95],['Muro',0xe6d9c0],['Nave',0xd8c5aa],
    ['Lámina',0xb7b9b6,.14,.64],['Zócalo',0x90867a],['Portones',0x607071],
    ['Ventana',0x35454a],['Acero pintado',0x424748,.15,.55],
    ['Acero inoxidable',0xc1cbd0,.29,.33],['Juntas',0x7c8793,.21,.48],['Aluminio',0xe2e1d8,.17,.45])
  const f=frame(k,rad(27.25))
  f.box(yard,0,0,0,155,.09,144.3)
  f.box(yard,-22,0,86,63,.09,35)
  function hall(x,z,w,d,h,n,cladding) {
    const q=frame(f,0,x,z)
    q.box(cladding,0,.08,0,w,h-.08,d)
    q.box(stone,0,.09,0,w+.13,.88,d+.13)
    for(let i=0;i<n;i++) {
      const a=w*((i+.5)/n-.5)
      gable(q,cladding,roof,a,h,0,w/n,d,Math.min(2.17,h*.14),.33,metal)
      q.box(door,a,.09,d/2+.06,w/n*.46,Math.min(5.35,h*.68),.18)
      q.box(frameSteel,a,Math.min(5.35,h*.68)+.05,d/2+.45,w/n*.51,.23,1.04)
      if(k.fine) {
        for(let j=0;j<9;j++) {
          const u=(j-4)/9*w/n
          q.box(metal,a+u,h+.15+Math.min(2.17,h*.14)*(1-Math.abs(u)/(w/n/2)),0,.076,.077,d+.57)
        }
        for(let j=1;j<10;j++)q.box(seam,a,.09+Math.min(5.35,h*.68)*j/10,d/2+.17,w/n*.46,.048,.04)
      }
    }
    for(const s of sides) {
      const wing=frame(q,s*pi/2,s*w/2,0),bays=Math.ceil(d/9)
      wing.box(stone,0,h-.34,.05,d,.38,.23)
      for(let i=0;i<bays;i++) {
        const v=d*((i+.5)/bays-.5)
        wing.box(glass,v,h*.73,.027,d/bays*.68,h*.128,.11)
        if(k.fine)wing.box(lime,v-d/(2*bays),.15,.036,.24,h-.24,.23)
      }
    }
  }
  // The older OSM rectangle covers several disjoint clusters.
  hall(-43,-1,49,76,13.81,3,lime)
  hall(-46,42,55,11,8,3,wall)
  hall(-50,-67.2,35,16.9,7.1,2,wall)
  hall(-22,87,59,29,9,3,lime)
  hall(42,-64,23,14,3.9,1,wall)
  hall(38,22.5,33,61,5.35,2,wall)
  hall(62,38,15,40,4.8,1,lime)
  // Historic photographs show a row of stainless tanks facing the vines.
  // Their exact capacity, orientation and current location are unknown.
  const q=frame(f,-pi/2,-73.8,0)
  q.box(stone,0,.09,0,55,.36,11.72)
  for(let i=0;i<5;i++) {
    const x=(i-2)*10.61,r=4.87,h=13.77,n=k.steps(14,30)
    q.cylinder(tank,x,.45,0,r,r,h,n)
    q.cylinder(metal,x,h+.45,0,r,r*.1,.88,n)
    q.cylinder(seam,x,h+1.31,0,.46,.46,.24,10)
    for(let j=0;j<=k.steps(3,8);j++) {
      const y=.53+j*(h-.16)/k.steps(3,8)
      q.cylinder(seam,x,y,0,r+.055,r+.055,.101,n)
    }
    if(k.fine) {
      q.cylinder(metal,x-r-.16,.51,.25,.09,.09,h+.51,7)
      q.beam(metal,[x-r-.16,h+.99,.25],[x-1,h+1.45,.25],.12)
      const face=new k.T.CylinderGeometry(.71,.71,.32,16).rotateX(pi/2)
      q.add(face,seam,[x,1.79,r])
      q.add(new k.T.CylinderGeometry(.56,.56,.35,16).rotateX(pi/2),metal,[x,1.79,r+.02])
    }
  }
}
export default {museo, liceaga, porvenir, ruso, cetto}
