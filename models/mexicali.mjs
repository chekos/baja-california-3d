import {frame, paint, pi, rad, sides, pane, steps} from './tools.mjs'
import {arch, bow, opening, spandrel, line, letters, cross} from './facade.mjs'

// A gate spanning Juárez. Its two solid supports stand on opposite sides of the opening.
// Proportions estimated from the mapped envelope and a front view dated March 2026.
function arco(k) {
  const [red,dark,roof,edge,gold,plaque,under]=paint(
    ['Pilares',0xac2531],['Celosía',0x821a2b],['Tejas',0x1d4752,.26,.52],
    ['Ménsulas',0x153440],['Latón',0xc89846,.42,.55],['Placas',0xfff3d6],['Alero',0xc98b4e])
  const {fine,T}=k, f=frame(k,rad(90))
  for(const side of sides) {
    f.box(red,side*6.26,0,0,.76,6.78,.76)
    f.box(dark,side*6.26,0,0,.99,.88,1.01)
    f.box(red,side*6.26,.8,0,1.02,.14,1.03)
    f.box(red,side*6.26,6.46,0,.86,.28,.9)
  }
  // Three ranks of open lattice panels. The central piece holds a second plaque.
  for(let j=0;j<=3;j++) f.box(dark,0,4.78+.62*j,0,12.4,.13,.52)
  for(const s of sides) {
    for(let j=0;j<=7;j++) {
      const x=s*(1.65+.61*j)
      f.box(dark,x,4.86,0,.107,1.89,.48)
      if(!fine||j===7)continue
      for(let v=0;v<3;v++) {
        const ax=x+s*.305,ay=5.16+v*.62
        f.box(red,ax,ay-.08,0,.16,.16,.34,pi*.25)
        for(const diagonal of sides) f.beam(dark,[ax-.243,ay-diagonal*.244,0],[ax+.243,ay+diagonal*.244,0],.046,.19)
      }
    }
    if(fine) for(let i=0;i<5;i++) {
      f.box(gold,s*(5.06+i*.17),4.64-i*.145,0,1.72-i*.34,.052,.1)
      f.box(gold,s*(4.25+i*.34),4.59-i*.145,0,.046,.16+i*.145,.1)
    }
  }
  f.box(red,0,6.61,0,6.62,1.92,.68)
  f.box(dark,0,4.76,0,3.4,1.98,.65)
  for (const side of sides) {
    const a=frame(f,side===1?0:pi)
    for(const [w,h,y] of [[5.96,1.28,6.94],[3.09,1.63,4.93]]) {
      a.box(edge,0,y-.065,.343,w+.13,h+.13,.06)
      a.box(plaque,0,y,.382,w,h,.055)
      if(fine) for(const s of sides)for(const r of [y,y+h]) {
        a.add(new T.CylinderGeometry(.14,.14,.024,12).rotateX(pi/2),edge,[s*w/2,r,.417])
      }
    }
    if(fine) {
      letters(a,gold,'CHINESCA',0,7.2,.47,4.52,.72,.083)
      // Tangrenjie, standard characters for Chinatown. Drawn from individual strokes.
      const script=[
        [[[4,10],[5,9]],[[1,0],[1.8,4],[1.8,8.8],[9.5,8.8]],[[3,7.3],[8.5,7.3],[8.5,4.3],[3,4.3]],
          [[1.9,5.9],[9.6,5.9]],[[5.4,8.8],[5.4,3]],[[3.3,.6],[3.3,3.1],[8.7,3.1],[8.7,.6],[3.3,.6]]],
        [[[5,9.8],[4.7,6],[3.3,3],[.4,.5]],[[4.9,7],[5.9,4],[7,2],[9.8,.45]]],
        [[[2.8,9.8],[.1,7.4]],[[2.9,7.4],[0,4.4]],[[1.5,6],[1.5,.2]],
          [[3.1,8.4],[6.4,8.4]],[[4.8,9.8],[4.8,6.2]],[[2.8,6.2],[6.7,6.2]],
          [[3,4.1],[6.3,4.1]],[[4.7,5.4],[4.7,1.4]],[[2.7,1.1],[6.7,1.8]],
          [[7.1,9],[9.9,9]],[[6.9,6.2],[10,6.2]],[[8.5,6.2],[8.5,.3],[7.1,.8]]]
      ]
      script.forEach((strokes,i)=>strokes.forEach(path=>line(a,gold,path.map(([x,y])=>[(i-1)*.886+(x-5)*.079,5.33+y*.092]),.461,.048)))
      for(const s of sides) for(const y of [6.9,8.25]) {
        const g=new T.TorusGeometry(.117,.033,4,12)
        a.add(g,gold,[s*3.112,y,.416])
      }
    }
  }

  // Flared eaves with a separate underside, ridge, fascia and repeated tile rolls.
  function tileRoof(cx,base,w,d,rise,columns) {
    const a=frame(f,0,cx,0,base)
    const shape=(u,v)=>[u*w*(.39+.11*Math.abs(v)), rise*(1-Math.abs(v))**1.47+.46*Math.abs(u)**5*v*v, v*d/2]
    const n=k.steps(8,28), m=k.steps(4,12)
    const g=new T.PlaneGeometry(1,1,n,m)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++)p.setXYZ(i,...shape(p.getX(i)*2,-p.getY(i)*2))
    g.computeVertexNormals()
    const bottom=g.clone()
    a.add(g,roof)
    const ids=bottom.index.array
    for(let i=0;i<ids.length;i+=3)[ids[i],ids[i+1]]=[ids[i+1],ids[i]]
    bottom.computeVertexNormals()
    a.add(bottom,under,[0,-.105,0])
    for (const side of sides) {
      for(let i=0;i<n;i++) a.beam(roof,shape(2*i/n-1,side),shape(2*(i+1)/n-1,side),.14)
      for(let j=0;j<m;j++) a.beam(roof,shape(side,2*j/m-1),shape(side,2*(j+1)/m-1),.135)
    }
    a.box(edge,0,rise-.055,0,w*.8,.154,.14)
    if(fine) {
      const q=Math.round(w/.21)
      for(let i=1;i<q;i++) {
        const x=i*2/q-1
        for(const s of sides)for(let j=0;j<4;j++)a.beam(roof,shape(x,j*s/4),shape(x,(j+1)*s/4),.058)
      }
    }
    for(const x of columns) {
      a.box(edge,x,-1,0,.213,1,.26)
      a.box(edge,x,-.64,0,.55,.18,.85)
      a.box(edge,x,-.46,0,.92,.24,1.16)
      a.box(under,x,-.22,0,.64,.2,1.41)
      if(fine)for(const side of sides) {
        a.box(edge,x+.45*side,-.53,0,.126,.47,.42)
        a.beam(edge,[x,-.72,0],[x+.6*side,-.12,0],.1,.33)
      }
    }
  }
  tileRoof(0,9.49,9,3.85,.58,[-2.75,-1.04,1.04,2.75])
  for(const s of sides) {
    tileRoof(s*5.59,7.65,5.46,3.48,.62,[-.95,.95])
    const ridge=[[.19,10.07],[.25,10.56],[.57,10.66],[.47,10.29],[.91,10.21],[1.21,10.46],[1.35,10.25],[1.3,10.07]]
    f.face(roof,ridge.map(([x,y])=>[s*x,y]),-.11,.22)
  }
}

// East-facing sanctuary on Morelos. The 2026 ochre facade and central clock
// differ from the finish in earlier photographs. The upper two stages are open.
function catedral(k) {
  const [earth,clay,ochre,limestone,cast,gold,lead,door,light,clock,green,paving]=paint(
    ['Enlucido',0xb35832],['Anexos',0x9c4c30],['Cornisas',0xe8b972],['Cantera clara',0xffe9c5],
    ['Portada',0x997266],['Campanas',0xa4854a,.6,.34],['Cúpula',0x8e9da0,.25,.45],
    ['Carpintería',0x352a29],['Cubiertas',0xd7bc9f],['Reloj',0xebebd7],['Nicho',0x405955],
    ['Explanada',0xd9c2ac])
  const {fine,T}=k
  const a=frame(k,pi/2)
  a.box(paving,0,0,.5,58,.17,44)
  const f=frame(a,0,-3.5,0,.17)
  // The OSM outline includes a complex of lower side buildings.
  f.box(earth,-3.45,0,-.35,19.3,7.56,38.2)
  f.box(earth,0,0,-.6,10.8,12.7,38.3)
  f.face(earth,[[-5.4,12.64],[0,14.65],[5.4,12.64]],-19.75,38.4)
  for(const s of sides) {
    const slope=new T.BoxGeometry(5.91,.24,38.63).rotateZ(-s*.356)
    f.add(slope,light,[s*2.7,13.7,-.58])
  }
  for (const [x,w,d,y] of [[-19.2,12.2,41,7.4],[23,18.9,41,6.35],[9.61,8.5,31,6.35]]) {
    const g=frame(f,0,x,d===31?-5.6:0)
    g.box(clay,0,0,0,w,y,d)
    g.box(light,0,y,0,w+.12,.18,d+.16)
    g.box(limestone,0,y+.13,0,w+.4,.19,d+.35)
    g.box(limestone,0,3.1,d/2,w,.13,.14)
    for(const s of sides)g.box(limestone,s*(w/2-.2),0,d/2,.25,y,.2)
    if(fine) for(let j=-2;j<=2;j++) g.box(door,j*w/6,4.43,d/2+.04,1.25,1.29,.1)
  }
  f.box(light,-9.4,7.47,-.4,7.8,.17,38.7)
  f.box(light,8.9,7.47,-3.4,7.8,.17,32.7)
  // Stepped curvilinear parapet and pale returns.
  const profile=[[-13.2,8.2],[-12,8.44],[-11.1,8.95],[-10.2,10.04],[-9.25,10.57],[-9.25,11.1],
    [-8.26,11.23],[-7.5,11.63],[-6.7,12.54],[-5.5,12.94],[-5.5,13.4],[-4.72,13.45],
    [-3.38,14.18],[-2.7,14.25],[-2.7,14.79],[-2.17,14.79],[-2.17,15.12],
    [-1.6,15.19],[-.62,15.58],[0,15.9]]
  const edge=[...profile,...profile.slice(11,-1).reverse().map(([x,y])=>[-x,y])]
  f.face(earth,[[-13.2,0],...edge,[5.5,0]],18.41,1.2)
  line(f,limestone,edge,19.65,.24)
  f.box(earth,-3.85,0,19.66,18.7,2.1,.21)
  for(const x of [-13,-5.56,5.4]) {
    const h=x===-13?8.4:13.3
    f.box(limestone,x,0,19.71,.54,h,.19)
    f.box(ochre,x,h-.14,19.74,.85,.21,.47)
  }
  // A pair of side entrances and three slender dark lights.
  for(const x of [-15.5,16.4]) opening(f,door,x,0,20.49,2.44,4.06)
  for(let i=-1;i<=1;i++) {
    const x=-9.21+i*1.18
    opening(f,limestone,x,2.14,19.67,i?1.23:1.48,i?3.3:3.63,.11)
    opening(f,door,x,2.24,19.8,i?.87:1.21,i?3.04:3.38)
    if(fine)for(const d of sides)f.box(cast,x+d*.19,2.25,19.92,.042,2.64,.06)
  }
  // Carved surround and a clock over the entrance.
  steps(f,paving,0,0,22.29,9,.38,1.65,k.steps(3,5))
  f.box(cast,0,0,19.97,5.8,6.82,.74)
  opening(f,door,0,.31,20.39,3.39,4.97,.1)
  arch(f,cast,0,3.57,20.5,1.71,.47,.16)
  f.box(limestone,0,7.03,20.09,7.26,.47,.8)
  f.box(cast,0,6.83,20.34,6.62,.34,.86)
  for(const s of sides) {
    f.box(cast,s*2.56,.2,20.38,.85,6.5,.52)
    f.box(cast,s*2.56,.23,20.45,1.06,.63,.68)
    f.box(cast,s*2.56,5.96,20.46,1.12,.31,.68)
    f.beam(limestone,[s*3.41,7.36,20.01],[s*1.97,9.99,20.01],.35,.34)
  }
  for (const [radius,z,m] of [[2.28,19.86,limestone],[1.95,20.06,cast],[1.34,20.25,door],[.77,20.45,clock]]) {
    f.add(new T.CylinderGeometry(radius,radius,.42,k.steps(16,36)).rotateX(pi/2),m,[0,10.16,z])
  }
  if(fine) {
    for(let i=0;i<12;i++) {
      const t=i*pi/6
      f.beam(door,[.59*Math.cos(t),10.16+.59*Math.sin(t),20.69],[.71*Math.cos(t),10.16+.71*Math.sin(t),20.69],.048)
    }
    line(f,door,[[-.38,10.42],[0,10.16],[.42,9.82]],20.7,.071)
    for(let i=-3;i<=3;i++)f.box(cast,i*.423,.36,20.535,.057,3.1,.065)
    f.box(cast,0,3.46,20.54,3.35,.108,.09)
  }
  // The open belfry is offset to the north of the portal.
  const b=frame(f,0,9.06,17.29)
  b.box(earth,0,0,0,7.54,13.53,6.4)
  b.box(earth,0,0,0,7.82,2.1,6.86)
  b.box(limestone,0,6.46,3.22,2.95,4.06,.2)
  opening(b,green,0,6.68,3.38,2.16,3.64,.08)
  for (const s of sides) {
    b.box(limestone,s*3.45,2.1,3.19,.56,11.14,.23)
    b.box(limestone,s*3.74,2.1,0,.19,11.14,.32)
  }
  for(const [y,w,d] of [[13.11,8.76,7.94],[19.08,6.72,6.72]]) {
    b.box(ochre,0,y,0,w-.48,.44,d-.48)
    b.box(limestone,0,y+.42,0,w,.26,d)
  }
  for(let i=0;i<4;i++) {
    const q=frame(b,i*pi/2)
    for(const s of sides) q.box(earth,s*2.07,13.76,2.47,1.49,3.16,.73)
    spandrel(q,earth,0,16.71,2.11,5.62,1.37,1.1,.74)
    if(fine||i===0) {
      arch(q,limestone,0,16.71,2.86,1.36,.48,.16)
      for(const s of sides) q.box(limestone,s*1.62,13.78,2.95,.53,3,.16)
      q.box(ochre,0,16.63,2.94,5.77,.14,.15)
    }
  }
  for(const y of [16.04,21.88]) {
    b.cylinder(gold,0,y-.92,0,.65,.33,1.17,k.steps(10,22))
    b.cylinder(gold,0,y-1.02,0,.78,.65,.16,12)
    b.box(door,0,y+.12,0,4.4,.28,.25)
  }
  b.cylinder(earth,0,19.67,0,2.71,2.71,.44,8,pi/8)
  for(let i=0;i<8;i++) {
    const q=frame(b,pi/8+i*pi/4)
    q.box(earth,0,20,2.29,.48,3.44,.61)
    if(fine) {
      q.box(limestone,0,20.1,2.59,.31,3.44,.15)
      q.box(ochre,0,22.88,2.48,.77,.38,.82)
    }
  }
  b.cylinder(ochre,0,23.28,0,2.67,2.97,.55,8,pi/8)
  b.cylinder(limestone,0,23.82,0,2.89,2.89,.23,8,pi/8)
  b.sphere(lead,0,24,0,2.38,1.54,2.38,k.steps(12,28),0,pi/2)
  if(fine) for(let i=0;i<8;i++) {
    const g=frame(b,i*pi/4)
    for(let j=0;j<8;j++) {
      const p=t=>[0,24+1.57*Math.sin(t*pi/16),2.39*Math.cos(t*pi/16)]
      g.beam(limestone,p(j),p(j+1),.09)
    }
  }
  cross(b,lead,0,25.43,0,1.18,1.87,.103)
}

export default {arco, catedral}
