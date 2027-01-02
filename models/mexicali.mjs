import {frame, paint, pi, rad, sides, pane, steps} from './tools.mjs'
import {arch, bow, opening, spandrel, line, letters, cross} from './facade.mjs'

// A gate spanning Juárez. Its two solid supports stand on opposite sides of the opening.
// Proportions estimated from the mapped envelope and a front view dated March 2026.
function arco(k) {
  const [red,dark,roof,edge,gold,plaque,under,walk,curb]=paint(
    ['Pilares',0xac2531],['Celosía',0x821a2b],['Tejas',0x1d4752,.26,.52],
    ['Ménsulas',0x153440],['Latón',0xc89846,.42,.55],['Placas',0xfff3d6],['Alero',0xc98b4e],['Explanada',0xd8c4a6],['Guarnición',0xb52e2e])
  const {fine,T}=k, f=frame(k,rad(90))
  for(const side of sides) {
    const footprint=[[5.41,-1.86],[7.74,-1.86],[7.74,1.52],[6.51,1.52],[5.82,1.28],[5.41,.74]]
    f.prism(curb,footprint.map(([x,z])=>[side*x,z]),0,.175)
    f.prism(walk,footprint.map(([x,z])=>[side*(x+.09),z-.08]),.174,.041)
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

// Former Cuauhtémoc school. Projecting classroom wings and verandas face
// both Madero and the western courtyard. OSM records two floors and a 7 m tag.
function cuauhtemoc(k) {
  const [cream,white,stone,glass,shade,roof,red,lawn,walk,iron]=paint(
    ['Aplanado',0xe3d2b9],['Moldura',0xfff8e8],['Zócalo',0xb99e7d],
    ['Vidrio',0x365360,.23,.35],['Puertas',0x534338],['Azotea',0xc0b09d],
    ['Muro rojo',0xb83b2d],['Jardín',0x758553],['Explanada',0xd8c8ad],['Herrería',0x474942])
  const a=frame(k,rad(4.25)), {fine}=k
  a.box(walk,0,0,0,49,.11,44)
  a.box(lawn,-26,0,2,18,.17,39.2)
  a.box(walk,-19,.16,1.1,17,.09,5)
  // Keep the notch in the north wall and the open southeast corner.
  const plan=[[-24,-20.8],[-2.3,-20.8],[-2.3,-7.4],[12,-7.4],[12,-16.9],[23,-16.9],
    [23,7.8],[1,7.8],[1,19.2],[-24,19.2],[-24,9.4],[-18.2,9.4],[-18.2,-12],[-24,-12]]
  a.prism(cream,plan,.1,8.61)
  a.prism(roof,plan,8.71,.36)
  for(const [i,[x,z]] of plan.entries()) {
    const [u,v]=plan[(i+1)%plan.length]
    const d=Math.hypot(u-x,v-z),r=-Math.atan2(v-z,u-x)
    const f=frame(a,r,(x+u)/2,(z+v)/2)
    f.box(white,0,8.41,0,d+.39,.22,.53)
    f.box(white,0,8.99,0,d+.2,.17,.25)
    if(fine) {
      f.box(white,0,4.49,0,d,.11,.12)
      f.box(stone,0,.12,0,d,.54,.1)
    }
  }
  function row(f,count,width,door=true) {
    for(let i=0;i<count;i++) {
      const x=((i+.5)/count-.5)*width
      for (const level of [1.02,5.19]) {
        const entry=door&&Math.abs(x)<1.6&&level<4
        const w=entry?1.76:1.17
        pane(f,entry?shade:glass,white,x,entry?.51:level,.036,w,entry?3.03:2.62,fine?2:1,fine?4:1)
        if (fine)f.box(white,x,level+2.61,.12,w+.24,.12,.19)
      }
    }
  }
  function porch(f,width,d,upper) {
    f.box(stone,0,0,d/2,width,.52,d)
    f.box(white,0,4.06,d/2,width+.35,.4,d+.23)
    for (let i=0;i<=4;i++) {
      const x=width*(i/4-.5)*.91
      for(const offset of [-.27,.27]) {
        f.cylinder(white,x+offset,.49,d-.28,.148,.115,3.64,k.steps(6,12))
        if(upper&&i>0&&i<4&&i!==2)f.cylinder(white,x+offset,4.4,d-.28,.128,.118,4.1,10)
      }
      f.box(stone,x,.46,d-.28,1,.88,.84)
      f.box(white,x,1.27,d-.28,1.03,.12,.9)
      f.box(white,x,4.41,d-.18,.49,.9,.41)
    }
    if(upper) f.box(white,0,8.47,d/2,width*.55,.56,d+.25)
    f.box(white,0,5.28,d-.17,width+.17,.15,.24)
    if(fine) for(let i=0;i<width/.28;i++) f.box(white,i*.28-width/2,4.39,d-.17,.09,.89,.11)
    steps(f,walk,0,.09,d+1.7,width-.35,.46,1.72,k.steps(2,4))
  }
  const south=frame(a,0,-11.5,19.2)
  row(south,9,22.4)
  porch(south,22.1,3.29,false)
  const west=frame(a,-pi/2,-18.2,-1.3)
  row(west,9,19.81)
  porch(west,16.74,3.8,true)
  for(const z of [-16.4,14.3])row(frame(a,-pi/2,-24,z),2,8.41,false)
  if(fine) {
    row(frame(a,pi,-13.1,-20.8),8,20.6,false)
    row(frame(a,pi/2,23,-4.6),9,22.6,false)
    row(frame(a,0,12,7.8),8,20.3,false)
    row(frame(a,pi/2,1,13.5),4,10.36,false)
    row(frame(a,pi,4.85,-7.4),5,13.53,false)
  }
  // Reference view shows a low red sign and a narrow fence alongside the forecourt.
  a.box(red,-32.7,.08,21.71,13.2,2.11,.41)
  if(fine) {
    letters(a,white,'CENTRO CULTURAL',-32.7,1.11,21.97,10.48,.59,.054)
    for(let i=0;i<76;i++)a.box(white,-26+.29*i,.12,21.76,.053,1.39,.06)
    a.box(iron,-15,.86,21.76,22,.047,.06)
  }
  a.cylinder(iron,-25,.21,3,.09,.065,11,10)
}

// Western entrance to the old government palace. The long approach aligns
// with the monument and the two paths in front of the portico.
function rectoria(k) {
  const [plaster,bright,doric,glass,doors,sand,terrace,iron,roof]=paint(
    ['Yeso',0xeecf97],['Relieves',0xffecc5],['Cornisa',0xb99562],['Herrería',0x344754,.2,.32],
    ['Accesos',0x282529],['Muro bajo',0xd2b386],['Escalera',0xab674b],
    ['Acero',0x52626b,.28,.46],['Azotea',0xd2bd9c])
  const f=frame(k,rad(-86))
  const {fine}=k
  // Lower mass behind the portico surrounds a central courtyard.
  f.box(plaster,0,0,14.69,44.8,11.82,11.9)
  f.box(plaster,0,0,-15.52,44.8,11.84,11.9)
  for(const s of sides)f.box(plaster,s*16.36,0,-.4,12.09,11.78,18.5)
  for(const [x,z,w,d] of [[0,14.69,45,12.11],[0,-15.52,45,12.11],[-16.34,-.4,12.35,18.67],[16.34,-.4,12.35,18.67]]) {
    f.box(roof,x,11.79,z,w,.139,d)
    for(const s of sides)f.box(bright,x,11.91,z+s*(d/2-.1),w,.51,.2)
  }
  const front=frame(f,0,0,20.64)
  function frontage(a,civic=false) {
    const w=civic?44.8:41.8
    a.box(sand,0,0,0,w,.91,.32)
    for (const y of [5.14,10.64,11.72]) {
      a.box(bright,0,y,0,w+.19,.197,.57)
      if(fine)a.box(doric,0,y-.112,0,w,.106,.41)
    }
    for(const s of sides) {
      for(let i=0;i<5;i++) {
        const x=s*(8.68+i*2.81)
        for(const j of [0,1]) {
          const y=j?5.86:1.73,w=j?1.71:1.91,h=j?3.44:2.46
          a.box(glass,x,y,.11,w,h,.17)
          if(fine) {
            a.box(bright,x,y+.74*h,.221,w,.082,.08)
            a.box(bright,x,y+h+.34,.092,w+.42,.15,.17)
            a.box(bright,x,y-.13,.14,w+.22,.15,.23)
            for (const side of sides) {
              a.box(bright,x+side*(w/2+.1),y,.112,.125,h+.42,.13)
              a.beam(bright,[x+side*(w/2+.1),y+h+.06,.18],[x+side*.68,y+h+.31,.18],.099)
            }
          }
        }
      }
      for(const u of [6.53,14.22,21.62]) {
        if(u>w/2)continue
        a.box(plaster,s*u,.74,.149,.78,10.75,.33)
        a.box(bright,s*u,10.41,.284,.91,.31,.29)
        a.box(bright,s*u,11.97,.06,1.09,.63,.32)
      }
    }
  }
  frontage(front,true)
  if(fine) {
    frontage(frame(f,pi,0,-21.48))
    for(const s of sides)frontage(frame(f,s*pi/2,s*22.4,-.24))
  }
  const door=frame(front,0,0,.71)
  door.box(plaster,0,0,-.55,13,12.63,1.26)
  steps(door,terrace,0,0,2.69,13.48,.95,2.71,k.steps(4,6))
  for(let i=-1;i<=1;i++) {
    const a=frame(door,0,3.94*i,0)
    opening(a,doors,0,.93,.135,2.39,3.65,.16)
    arch(a,bright,0,3.39,.305,1.2,.215,.09)
    pane(a,glass,bright,0,5.46,.156,2.06,3.98,2,2)
    a.box(bright,0,9.64,.19,2.43,.195,.23)
    // Three projecting balconies with rounded fronts.
    a.arc(bright,.04,1.7,5.02,.36,-pi/2,pi/2,k.steps(7,20))
    a.arc(bright,1.48,1.7,6.1,.145,-pi/2,pi/2,k.steps(7,20))
    for(let j=0;j<=k.steps(5,17);j++) {
      const t=pi*(j/k.steps(5,17)-.5)
      a.box(bright,1.6*Math.sin(t),5.37,1.6*Math.cos(t),.115,.78,.15,t)
    }
    if(fine) for (const s of sides) {
      a.box(bright,s*1.54,.79,.16,.27,9.71,.31)
      a.box(doric,s*1.54,3.13,.23,.43,.12,.32)
    }
  }
  door.box(bright,0,10.53,.02,13.36,.27,.45)
  door.box(bright,0,12.44,.04,13.47,.25,.53)
  door.face(plaster,[[-5.64,12.62],[-5.64,13.29],[0,14.88],[5.64,13.29],[5.64,12.62]],-.96,1.06)
  line(door,bright,[[-5.72,13.3],[0,14.97],[5.72,13.3]],.107,.214)
  if(fine) {
    letters(door,doors,'UNIVERSIDAD AUTONOMA',0,11.79,.197,10.71,.42,.045)
    letters(door,doors,'DE BAJA CALIFORNIA',0,11.04,.197,9.19,.42,.045)
  }
  door.cylinder(iron,0,14.18,-.51,.061,.04,6.13,8)
}

// Plaza Calafia. Both the 39 m central circle and 83 m outer ring come from
// mapped outlines. The angular rhythm of the arcade is an approximation.
function calafia(k) {
  const {T,fine}=k
  const [stone,pale,clay,earth,sand,red,green,blue,dark,metal]=paint(
    ['Estructura de concreto',0xe4cfad],['Coronamiento',0xf6e8cd],['Explanada',0xb67a60],
    ['Tendido',0xb99870],['Arena',0xcdac80],['Barrera',0xb03f2a],['Grada baja',0x778563],
    ['Bocas de acceso',0x8bbed1],['Pasajes',0x423431],['Reflectores',0x6c746f,.25,.53])
  const bays=24,n=k.steps(32,108)
  const rim=(material,profile,turns=n)=>{
    k.add(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),turns),material)
  }
  k.cylinder(clay,0,0,0,45,45,.16,n)
  k.cylinder(sand,0,.16,0,19.5,19.5,.13,n)
  rim(red,[[19.49,1.51],[19.49,.23],[19.81,.23],[19.81,1.51],[19.49,1.51]])
  k.ring(pale,0,1.49,0,19.54,.083,0,pi*2,n)
  rim(stone,[[20.5,.15],[22,.15],[22,1.4],[20.51,1.4],[20.5,.15]])
  function stand(material,r,y,run,rise,rows) {
    const outline=[[r+run,y+rise]]
    for(let step=rows-1;step>=0;step--) {
      outline.push([r+run*step/rows,y+rise*(step+1)/rows],[r+run*step/rows,y+rise*step/rows])
    }
    outline.push([r+.7,y],[r+run+.46,y+rise-.81],[r+run+.46,y+rise],[r+run,y+rise])
    rim(material,outline)
  }
  stand(green,21.2,1.14,4.91,4.36,k.steps(3,8))
  stand(earth,25.94,6.72,8.31,5.17,k.steps(5,13))
  stand(stone,34.1,12.6,6.75,5.59,k.steps(4,10))
  // Concourses under the upper decks and the continuous rim.
  for (const [r,w,y] of [[26.5,9,6.62],[34,6.9,12.38]]) {
    rim(pale,[[r,y],[r,y-.52],[r+w,y-.52],[r+w,y],[r,y]])
  }
  rim(stone,[[40.7,18.46],[40.64,17.47],[40.96,16.14],[41.67,17.05],[41.67,18.46],[40.7,18.46]])
  rim(earth,[[32.5,.1],[32.5,6.3],[31.88,6.3],[31.88,.1],[32.5,.1]])
  for(let i=0;i<bays;i++) {
    const az=i*2*pi/bays+rad(-32)
    const a=frame(k,az), b=frame(k,az+pi/bays)
    const r=40.37,w=2*r*Math.tan(pi/bays)
    b.box(stone,0,.15,r/Math.cos(pi/bays),.79,11.57,1.01)
    spandrel(a,stone,0,11.29,r-.39,w+.03,w/2-.42,.72,.91)
    a.box(stone,0,8.44,r,w+.07,.65,.94)
    if (fine) {
      a.box(metal,0,10.01,r,w-.31,.093,.11)
      for(let j=-7;j<=7;j++)a.box(metal,j*.615,9.05,r,.044,1.02,.046)
      a.box(stone,0,8.48,37.2,w-1,.52,6.35)
      b.box(stone,0,.18,33.8,.76,8.32,.72)
      for(const [x,y] of [[0,6.34],[0,8.06]])a.box(stone,x,y,32.61,8.71,.28,.46)
      if(i%2===0) {
        a.box(dark,0,12.23,34.74,3.36,1.83,.76)
        for(const side of sides)a.box(blue,side*1.79,11.86,34,.28,2.61,2.76)
        a.box(dark,0,.36,32.67,2.84,3.49,.14)
      }
      for(const [r1,y1,r2,y2] of [[21.52,1.63,26.5,5.96],[26.07,7.09,34.84,12.36],[34.31,12.83,41.03,18.69]]) {
        b.beam(pale,[0,y1,r1],[0,y2,r2],.78,.29)
      }
    }
    if(fine||i%2===0) {
      a.box(metal,0,18.41,41,.119,2.54,.12)
      a.box(metal,0,20.81,41,1.71,.12,.153)
      for(const s of sides) {
        a.box(metal,s*.5,20.76,41,.62,.51,.52)
        if(fine)a.box(pale,s*.5,20.81,40.71,.54,.4,.14)
      }
    }
    if(i%6===1) {
      a.box(stone,0,.16,38.21,6.93,3.41,3.69)
      a.box(pale,0,3.49,38.41,7.29,.31,4.09)
      if(fine)for(const s of sides) opening(a,dark,s*1.63,.23,40.055,2.36,2.67)
    }
  }
}

export default {arco, catedral, cuauhtemoc, rectoria, calafia}
