import { frame, paint, pi, rad, sides, steps, pane } from './tools.mjs'

import { planFor, towerArms } from './control-frame.mjs'

// All measurements are model parameters. See places/tijuana.json for observations,
// mapped footprints, published heights, and the distinction between them.
function cecut(k) {
  const [shell,concrete,sand,stone,bronze,glazing,pool,red,screen,trim,verdure,door,pavers] = paint(
    ['Domo',0xdcae6f,0,.93],['Concreto',0xd9b485],['Piedra clara',0xefdbba],
    ['Muro de la fuente',0xb57954],['Bronce',0x854435,.16,.7],['Cristal',0x245166,.22,.33],
    ['Vasos de la fuente',0x529b93,.1,.34],['El Cubo',0xb9412d],['Celosía',0x77675f,.18],
    ['Juntas',0xbc8e68],['Jardín',0x788f57],['Entrada',0x1a2428],['Explanada',0xe2caa5])
  const { fine, T } = k
  const heading = rad(-97)
  const f = frame(k,heading)
  const count = k.steps(32,88)
  // Circular terrace. The hinge between the two mapped water ways points west.
  f.cylinder(pavers,0,0,0,41,41,.28,count)
  f.cylinder(sand,0,.27,0,22,22,.3,count)
  f.cylinder(stone,0,.55,0,15.2,14.6,.74,count)
  f.cylinder(bronze,0,1.28,0,14.65,14.65,.19,count)
  f.sphere(shell,0,12.86,0,18,18,18,count,0,Math.acos((1.36-12.86)/18))
  // The portal follows the inclined shell at the bottom of the dome.
  function doorOnDome(y,angle,w,h) {
    const v = new T.PlaneGeometry(w,h,fine?10:2,fine?10:2)
    const p = v.attributes.position
    for (let i=0;i<p.count;i++) {
      const x = p.getX(i), rise = p.getY(i)+h/2+y
      p.setXYZ(i,x,rise,Math.sqrt(18.05**2-x*x-(rise-12.86)**2))
    }
    v.computeVertexNormals()
    f.add(v,door,[0,0,0],angle)
  }
  doorOnDome(1.32,0,4.25,3.38)
  steps(f,sand,0,.54,21.9,6,.87,5.3,k.steps(4,7))
  f.box(sand,0,.53,15.45,6,.88,2.4)
  for(const side of sides) {
    const a = side < 0 ? -.66 : .17, b = side < 0 ? -.135 : .88
    const outside = side < 0 ? 37.2 : 38.1
    f.arc(concrete,21.7,outside,.27,.47,a,b,k.steps(7,28))
    f.arc(pool,22.15,outside-.42,.74,.06,a+.014,b-.014,k.steps(7,28))
    f.arc(sand,outside-.45,outside,.73,.21,a,b,k.steps(7,28))
    for(let i=0;i<5;i++) {
      const r = a+(b-a)*i/4
      const p = frame(f,r)
      p.box(sand,0,.74,(outside+21.75)/2,.29,.26,outside-21.75)
      if(fine && i<4) {
        const pipe = frame(f,r+(b-a)/8)
        pipe.cylinder(bronze,0,.8,30,.13,.13,.095,8)
        pipe.cylinder(stone,0,.79,30,.24,.24,.055,10)
      }
    }
    // Broad lateral stairways step up to the two side entrances.
    const stair = frame(f,side*rad(63))
    doorOnDome(6.36,side*rad(64),2.85,2.52)
    stair.box(concrete,0,.35,18.1,9.35,6.03,3.1)
    steps(stair,sand,0,.28,31.75,9.2,6.1,12.3,k.steps(11,33))
    for (const hand of sides) {
      const wall = frame(stair,pi/2,hand*4.87,0)
      wall.face(stone,[[-32.2,.28],[-32.2,1.45],[-27.5,3.9],[-25.4,3.9],[-19.4,7.45],[-15.6,8.2],[-15.6,.28]],-.31,.62)
      if(fine) {
        for (let i=0;i<15;i++) {
          const z=31.6-i, h=1.35+Math.min(6.4,(31.9-z)*.435)
          stair.box(trim,hand*5.19,.34,z,.039,h-.4,.033)
        }
        for(let i=-3;i<4;i+=3) stair.beam(concrete,[i,.64,31.7],[i,6.7,19.48],.075)
      }
    }
    // The two curved shoulders rise behind the sphere. They are deliberately
    // separate from the shell so the thin profile is readable in silhouette.
    const right = frame(f,0)
    const points = [[side*9,.3],[side*20,.3],[side*24,7],[side*25.65,14],
      [side*25.8,17.5],[side*24.9,21.7],[side*23.7,23.8],[side*9,23.8]]
    right.face(concrete,points,-10.8,2.9)
    if (fine) {
      for(let row=1;row<=11;row++) {
        const y=1.82+1.88*row, w=10.65+3.8*Math.sin((y-3)/22*pi)
        right.box(trim,side*(10.6+w/2),y,-7.89,w,.037,.025)
      }
    }
    f.arc(verdure,23.5,32.5,.28,.16,side>0?1.42:-2.83,side>0?2.86:-1.4,8)
  }
  if(fine) {
    for(const r of [39.2,40.4]) f.ring(trim,0,.277,0,r,.038,0,pi*2,140)
    for(const a of [-.102,.102]) frame(f,a).box(trim,0,.279,31,.052,.017,18)
    for(const side of sides) for(let i=0;i<3;i++) {
      const pole=frame(f,side*1.39)
      pole.cylinder(screen,3+i*1.6,.39,27,.093,.06,11.5,8)
    }
  }
  // The long wing, the performance hall and the lower galleries share a
  // roughly seven-degree clockwise alignment. The south cube turns back.
  const hall=frame(k,rad(-7),31,-61.5)
  hall.box(concrete,0,0,0,68,13.5,40)
  hall.box(stone,0,13.45,0,68.4,1.1,40.3)
  hall.box(sand,-5,14.55,-3.5,48,5.8,27)
  hall.box(trim,-5,20.3,-3.5,48.6,.5,27.5)
  pane(hall,glazing,bronze,0,1.3,20.05,55,5.9,25,2)
  hall.box(sand,0,7.3,21.4,63,.85,4)
  if(fine) for(let j=-5;j<=5;j++) hall.box(stone,5.9*j,0,22,.66,7.33,.66)
  const museum=frame(k,rad(-7),88.6,-15.8)
  museum.box(concrete,0,0,0,47.7,15.2,121)
  museum.box(trim,0,15.16,0,48.4,.78,121.4)
  museum.box(sand,0,15.92,0,44,.28,116)
  museum.box(stone,-29.5,0,27.3,18,9.7,53)
  museum.box(sand,-29,9.63,27.3,19.7,.77,54.5)
  const col=frame(museum,-pi/2,-38.55,27.3)
  pane(col,glazing,bronze,0,.71,.05,47,7.3,22,3)
  if(fine) {
    for(let j=-6;j<=6;j++) col.box(concrete,3.89*j,0,.24,.43,9.6,.55)
    for(let j=-5;j<=5;j++) museum.box(stone,0,16.13,j*9.8,39.8,.24,.43)
  }
  // Lower connector, screen and gallery are tied to the mapped El Cubo plan.
  const connector=frame(k,rad(-7),63,40)
  connector.box(sand,0,0,0,47,6.5,34)
  connector.box(trim,0,6.45,0,47.7,.54,34.5)
  connector.box(glazing,0,.4,17.06,43,4.9,.16)
  const cube=frame(k,rad(6),54.75,68.75)
  cube.box(stone,0,0,0,24.6,2.7,24.8)
  cube.box(red,0,2.68,0,23.4,20.7,24)
  cube.box(bronze,0,23.35,0,23.42,.22,24.01)
  for(const turn of [0,-pi/2]) {
    const side=frame(cube,turn)
    const depth=turn===0?12:11.7
    pane(side,glazing,door,turn===0?-10.16:10.53,14.4,depth+.045,turn===0?3:2.95,8.2,1,4)
    if(fine) for(let i=1;i<=9;i++) side.box(bronze,0,2.6+i*2,depth,23.4,.045,.036)
  }
  const cage=frame(cube,0,3,4.92)
  cage.arc(screen,11.1,11.33,.22,18.1,-.81,.78,12)
  if(fine) {
    for(let j=-6;j<=6;j++) frame(cage,j*.128).box(trim,0,.26,11.4,.16,18.14,.16)
    for(let j=0;j<7;j++) cage.arc(trim,11.29,11.5,.4+j*2.94,.13,-.8,.78,18)
  }
}

function casa(k) {
  const [brick,cream,glass,trim,sill,iron,stone,door,tile] = paint(
    ['Ladrillo',0x98503c],['Columnas',0xdfc29d],['Ventanas',0x384755,.11,.35],
    ['Marcos',0xffead0],['Cornisa',0xbf936b],['Rejas',0x403831,.35],['Basamento',0xb69175],
    ['Puerta',0x41281e],['Azotea',0x957962])
  const f=frame(k,rad(133))
  f.box(stone,0,0,0,65,.45,24.7)
  f.box(brick,0,.44,-.1,64.6,12.2,20)
  f.box(brick,0,.43,-11.2,26,11.6,7)
  f.box(cream,0,12.65,0,65,.51,20.7)
  f.box(tile,0,13.14,0,64,.26,19.8)
  for(const x of [-27,0,27]) {
    const w = x===0?16:11.1
    f.box(brick,x,.4,.2,w,12.92,23.08)
    f.box(cream,x,12.5,.2,w+.55,.25,23.62)
    f.box(sill,x,12.75,.2,w+.57,.38,23.64)
    f.box(trim,x,13.09,.2,w+.88,.32,24)
    f.box(brick,x,13.39,.2,w+.4,.93,23.4)
    f.box(tile,x,14.31,.2,w+.65,.13,23.7)
    f.box(cream,x,2.52,11.81,w,.24,.4)
    if(k.fine) for(let j=-10;j<=10;j++) f.box(cream,x+j*w/21,12.85,12.1,.25,.23,.3)
  }
  f.box(cream,0,2.47,10,64.8,.31,.43)
  f.box(cream,0,11.97,10,65,.29,.48)
  for(const side of sides) {
    for(const [x,d,w] of [[27,11.79,7.8],[12.2,9.94,4.7],[18.25,9.94,4.7]]) {
      for(const [y,h] of [[.86,1.36],[3.51,3.47],[8.05,3.45]]) {
        pane(f,glass,trim,side*x,y,d,w,h,Math.round(w/.96),h>2?3:1)
        f.box(cream,side*x,y-.14,d,w+.25,.17,.35)
      }
    }
    const end=frame(f,side*pi/2,side*32.63,0)
    for(const x of [-6.9,0,6.9]) for(const y of [3.5,8.05]) pane(end,glass,cream,x,y,0,4.2,3.47,4,3)
  }
  // Three bays and the paired outer columns of the portico.
  f.box(cream,0,2.4,13.4,15.96,.41,3.6)
  steps(f,cream,0,.03,21.46,15.4,2.78,6.5,k.steps(8,17))
  for(const side of sides) {
    const rail=frame(f,pi/2,side*7.77,0)
    rail.face(stone,[[-21.43,.04],[-21.43,.75],[-15.14,3.58],[-14.56,3.58],[-14.56,.04]],-.29,.58)
    f.box(cream,side*7.77,.07,21,.91,1,.86)
  }
  for(const x of [-6.9,-5.58,-1.87,1.87,5.58,6.9]) {
    f.box(cream,x,2.77,14.18,1.1,.45,1.1)
    f.cylinder(cream,x,3.17,14.18,.5,.413,8.7,k.steps(8,20))
    f.cylinder(sill,x,11.71,14.18,.43,.65,.37,12)
    f.box(cream,x,11.98,14.18,1.32,.28,1.23)
    if(k.fine) {
      for(const side of sides) {
        const c=frame(f,0,x+side*.44,14.73)
        c.add(new k.T.TorusGeometry(.195,.066,5,16),cream,[0,11.87,0])
        c.add(new k.T.CylinderGeometry(.14,.14,.08,12).rotateX(pi/2),sill,[0,11.87,.035])
      }
      for(const y of [3.3,11.55]) f.cylinder(sill,x,y,14.18,.51,.51,.1,18)
    }
  }
  for (const x of [-3.74,0,3.74]) {
    pane(f,glass,trim,x,8.11,11.83,1.44,3.01,2,4)
    if(x) pane(f,glass,trim,x,3.48,11.83,1.47,3.56,2,4)
  }
  f.box(cream,0,2.75,11.88,2.85,4.48,.24)
  pane(f,door,iron,0,2.78,12.08,2.19,3.91,2,2,.18)
  f.box(sill,0,7.15,12.1,3.26,.32,.59)
  f.box(sill,0,12.14,13.33,16.3,.51,3.9)
  f.box(cream,0,12.6,13.33,16.85,.51,4.15)
  f.box(trim,0,13.1,13.33,16.92,.28,4.22)
  f.face(brick,[[-8.23,13.32],[-8.23,14.36],[-5,14.36],[-5,14.84],[-1.1,14.84],[-.86,15.66],[0,16.04],[.86,15.66],[1.1,14.84],[5,14.84],[5,14.36],[8.23,14.36],[8.23,13.32]],11.52,3.1)
  f.add(new k.T.CylinderGeometry(.54,.54,.15,16).rotateX(pi/2),cream,[0,15.11,14.68])
  if(k.fine) for(let i=-14;i<=14;i++) f.box(sill,i*.55,12.89,15.45,.24,.22,.27)
}

function torre(k) {
  const [white,stucco,clay,iron,glass,tile,ochre,stone,sand,support] = paint(
    ['Estuco',0xfff5d9],['Alero',0xded0ac],['Teja',0x7e4933],['Herrería',0x302e2f,.38],
    ['Ventanas',0x39505b,.16],['Mosaico',0x395c60],['Ocre',0xb97d34],['Base',0xbda177],['Friso',0xeac083],['Apoyos',0xfff5d9])
  const ring=planFor('tijuana','torre-agua-caliente')('w972113425')
  const {turn,supports}=towerArms(ring)
  const f=frame(k,turn)
  f.cylinder(stone,0,0,0,13.3,13.3,.19,k.steps(16,48))
  f.cylinder(stucco,0,.16,0,12.8,12.8,.19,k.steps(16,48))
  // A square lantern turned diagonally to the compass, with four open arches.
  f.box(white,0,6.31,0,9.58,7.8,9.58)
  for(let j=0;j<4;j++) {
    const front=frame(f,pi*j/2)
    const arch=[[-4.8,.35],[-4.8,6.74],[4.8,6.74],[4.8,.35],[3.51,.35]]
    const n=k.steps(11,27)
    for(let i=0;i<=n;i++) arch.push([3.51*Math.cos(pi*i/n),.49+5.16*Math.sin(pi*i/n)])
    arch.push([-3.51,.35])
    front.face(white,arch,3.53,1.27)
    for(const side of sides) {
      front.face(ochre,[[side*1.61,13.81],[side*3.77,13.81],[side*2.69,11.45]],4.805,.04)
      front.face(tile,[[side*1.97,13.76],[side*3.46,13.76],[side*2.69,11.98]],4.85,.034)
      front.box(sand,side*2.69,12.88,4.93,.68,.79,.14)
      front.box(iron,side*1.23,10.25,5.35,.085,1.16,.085)
      for(const [w,y] of [[7.93,14.78],[6.16,17.14]]) {
        pane(front,glass,stucco,side*w*.29,y,w/2+.055,.78,1.32,2,2)
      }
    }
    pane(front,glass,stucco,0,10.31,4.83,1.03,2.39,2,3)
    pane(front,glass,stucco,0,14.77,4,1.03,1.53,2,3)
    front.box(iron,0,10.1,5.23,2.67,.17,1.14)
    front.box(iron,0,11.19,5.74,2.65,.09,.09)
    const rail=k.steps(5,13)
    for(let r=0;r<=rail;r++) front.box(iron,2.49*(r/rail-.5),10.24,5.74,.048,.92,.051)
    if(k.fine) {
      for(const side of sides) {
        front.beam(iron,[side*1.19,9.22,4.8],[side*1.19,10.13,5.66],.087)
        front.box(iron,side*1.24,11.17,5.27,.094,.09,.93)
      }
      for(let r=-7;r<=7;r++) {
        const x=r*.606
        front.face(tile,[[x-.29,14.04],[x+.29,14.04],[x,13.55]],4.96,.07)
      }
      front.add(new k.T.CylinderGeometry(.415,.415,.1,16).rotateX(pi/2),ochre,[0,6.09,4.88])
    }
  }
  // The four curved feet have different plan bearings and widths. Preserve
  // the continuous inner arch and use each mapped end for its outside edge.
  for(const {start,turn,length,width} of supports) {
    const foot=frame(k,turn,...start)
    const profile=[[0,.35],[0,8.2],[1.33,8.2]]
    const n=k.steps(11,27)
    for(let i=1;i<=n;i++) {
      const t=i*pi/(2*n)
      profile.push([1.33+(length-1.33)*(1-Math.cos(t)),8.2-6.49*Math.sin(t)])
    }
    profile.push([length,.35])
    foot.face(support,profile,-width/2,width)
  }
  for(const [y,w,d] of [[13.99,10.88,7.93],[16.44,9.43,6.16],[18.75,7.14,0]]) {
    f.box(stucco,0,y-.12,0,w-.34,.3,w-.34)
    f.box(clay,0,y+.18,0,w,.23,w)
    f.cylinder(clay,0,y+.4,0,w/Math.SQRT2,(w-1.22)/Math.SQRT2,.43,4,pi/4)
    if(d) f.box(white,0,y+.55,0,d,2.04,d)
    if(k.fine) for(let i=0;i<4;i++) {
      const side=frame(f,i*pi/2)
      for(let j=-9;j<=9;j++) side.beam(clay,[j*w/19,y+.38,w/2+.11],[j*(w-1.12)/19,y+.88,w/2-.51],.097)
    }
  }
  f.cylinder(white,0,19.44,0,.65,.65,1.24,8,pi/8)
  f.cylinder(stucco,0,20.66,0,.77,.43,.32,8,pi/8)
  f.cylinder(white,0,20.84,0,.15,.14,.65,8)
  f.sphere(white,0,21.5,0,.2,.25,.2,10)
}

function torres(k) {
  const [paneA,paneB,fin,pier,shadow,paving,base,glass,cap] = paint(
    ['Cristal azul',0x57879d,.27,.3],['Cristal plata',0x83aabd,.26,.34],
    ['Montante',0xc4d5d4,.35,.5],['Esquinas',0x526677,.15],['Juntas',0x274859,.11],
    ['Concreto',0xe1cfb8],['Podio',0xb99e87],['Vestíbulo',0x264655,.19,.42],['Corona',0xc0ced0,.31])
  // The origin of both levels is the middle of the shared foundation bounds.
  const f=frame(k,0,-48.75,-10.5)
  const footprint=[[-81.5,-3.5],[-71.5,-42.5],[-67.5,-44.5],[179,8],[165.5,65.5],[-79.5,.5]]
  f.prism(base,footprint,0,19.25)
  f.prism(paving,footprint,19.24,.76)
  for(let m=0;m<footprint.length;m++) {
    const [a,b]=footprint[m], [x,z]=footprint[(m+1)%footprint.length]
    const w=Math.hypot(x-a,z-b)
    if(w<16) continue
    const side=frame(f,-Math.atan2(z-b,x-a),(a+x)/2,(b+z)/2)
    for(const y of [1.1,6.9,12.9]) side.box(glass,0,y,0,w-.25,4.21,.42)
    const num=Math.ceil(w/k.steps(16,6.7))
    for(let i=0;i<num;i++) side.box(paving,(i/num-.5)*w,.15,0,.56,18.95,.68)
    if(k.fine) for(let j=1;j<4;j++) side.box(paving,0,6*j-.33,0,w,.57,.84)
  }
  const outline=[[-14.35,-11.65],[-11.65,-14.35],[11.65,-14.35],[14.35,-11.65],
    [14.35,11.65],[11.65,14.35],[-11.65,14.35],[-14.35,11.65]]
  for(const [x,z] of [[0,0],[90.25,22.25]]) {
    const t=frame(f,rad(36),x,z)
    t.prism(pier,outline,0,86.47)
    const top=outline.map(([x,z])=>[x*.841,z*.841])
    t.prism(cap,top,89.6,.3)
    for(let j=0;j<4;j++) {
      const face=frame(t,j*pi/2)
      const n=k.steps(7,19)
      face.box(j%2?paneA:paneB,0,19.88,14.36,23.31,66.51,.09)
      for(let i=0;i<=n;i++) {
        const x=23.28*(i/n-.5)
        face.box(i%3?shadow:fin,x,19.8,14.5,.15,66.64,.32)
        if(k.fine) {
          face.box(fin,x+.116,19.8,14.6,.064,66.62,.17)
          if(i%6===0 && i<n) face.box(paneB,x+.55,19.83,14.425,.92,66.48,.053)
        }
        face.beam(fin,[x,86.38,14.47],[x*.84,89.81,12.09],.13,.13)
      }
      if(k.fine) for(let i=0;i<20;i++) face.box(pier,0,20+i*3.31,14.46,23.3,.113,.068)
      // Inclined silver cap on the 8 facets of each tower.
      for(let i=0;i<2;i++) {
        const a=outline[i], b=outline[i+1], c=top[i+1], d=top[i]
        const low=([x,z])=>[x,86.43,z], high=([x,z])=>[x,89.88,z]
        const g=new k.T.BufferGeometry()
        const pts=[low(a),high(c),low(b),low(a),high(d),high(c)]
        g.setAttribute('position',new k.T.Float32BufferAttribute(pts.flat(),3))
        g.computeVertexNormals()
        face.add(g,i?paneB:pier)
      }
      face.box(pier,0,86.41,14.27,23.3,.12,.59)
    }
  }
}

function estadio(k) {
  const [grass,grassB,white,track,masonry,shade,red,burgundy,steel,screen,gallery] = paint(
    ['Cancha',0x418157],['Césped',0x488c57],['Líneas',0xfffee1],['Banda',0x315841],
    ['Concreto',0xc3b4a3],['Palcos',0x30383d,.16],['Gradas',0xc73938],['Gradas oscuras',0x84222c],
    ['Estructura',0x878e8b,.27],['Pantalla',0x223543,.11],['Cubiertas laterales',0x878e8b,.27])
  const { fine, T }=k
  const f=frame(k,rad(-.48),10.75,21.25)
  const w=68.5, d=106.5
  f.box(track,0,0,0,85,.27,121)
  f.box(grass,0,.25,0,w,.09,d)
  if(fine) for(let i=0;i<12;i+=2) f.box(grassB,0,.338,(i-5.5)*d/12,w,.01,d/12)
  const line=(x,z,l,h)=>f.box(white,x,.35,z,l,.07,h)
  line(0,0,w,.22)
  f.ring(white,0,.395,0,9.15,.099,0,pi*2,k.steps(22,54))
  f.cylinder(white,0,.35,0,.28,.28,.07,10)
  for(const side of sides) {
    line(0,side*d/2,w,.24)
    line(side*w/2,0,.24,d)
    for(const [width,l] of [[40.32,16.5],[18.32,5.5]]) {
      line(0,side*(d/2-l),width,.22)
      for(const s of sides) line(s*width/2,side*(d-l)/2,.22,l)
    }
    f.cylinder(white,0,.35,side*(d/2-11),.21,.21,.07,8)
    for(const s of sides) f.box(white,s*3.66,.35,side*d/2,.2,2.44,.2)
    f.box(white,0,2.77,side*d/2,7.52,.2,.2)
    if(fine) f.ring(white,0,.394,side*(d/2-11),9.15,.099,side>0?.647:pi+.647,pi-1.294,22)
  }
  // Seating follows the asymmetric outline. The field lies south of its centre.
  const inner=[[-40,-45],[-37,-56],[-29,-60],[29,-60],[37,-56],[40,-45],
    [40,44],[37,55],[29,59],[-29,59],[-37,55],[-40,44]]
  const outer=[[-76,-66],[-64,-92],[-43,-82],[44,-82],[56,-78],[64,-54],
    [64,45],[59,64],[42,76],[-39,76],[-58,69],[-76,42]]
  const v=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t)
  const strip=(mat,a,b,c,d)=>{
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute([a,b,c,a,c,d].flat(),3))
    g.computeVertexNormals()
    f.add(g,mat)
  }
  for(let i=0;i<inner.length;i++) {
    const next=(i+1)%inner.length
    const a=inner[i],b=inner[next],c=outer[next],d=outer[i]
    const high=i===8?12:i===2?16:18
    const point=(a,b,t,y)=>[v(a,b,t)[0],y,v(a,b,t)[1]]
    const rail=(t,y,p=a,q=d)=>point(p,q,t,y)
    const band=(u,z,y,h,mat)=>strip(mat,rail(u,y),rail(u,y,b,c),rail(z,h,b,c),rail(z,h))
    const n=k.steps(5,24)
    band(0,0,.24,1.52,shade)
    for(let j=0;j<n;j++) {
      const t=j/n,r=(j+1)/n,y=1.52+high*t
      band(t,r,y,y+(fine?.09:high/n),j===Math.floor(n*.6)?masonry:(j%4?red:burgundy))
      if(fine) band(r,r,y+.09,1.52+high*r,burgundy)
    }
    band(1,1,1.52+high,0,masonry)
    const columns=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/17)
    for(let j=0;j<columns;j++) {
      const start=v(a,b,j/columns),end=v(d,c,j/columns)
      f.beam(masonry,[start[0],1.56,start[1]],[end[0],high+1.74,end[1]],1.25,.58)
      if(fine) f.box(steel,end[0],0,end[1],.81,high+1.56,.81)
    }
  }
  // A second north bank with a curved back edge, and an elongated east gallery.
  for(let i=-4;i<=4;i++) {
    const panel=frame(f,rad(-i*6.35),i*11,-97+Math.abs(i)**2*.65)
    panel.box(masonry,0,0,0,11.44,15.1,31)
    for(let j=0;j<k.steps(3,12);j++) {
      const t=j/k.steps(3,12)
      panel.box(j%4?red:burgundy,0,15.1,12.3-t*30,11.7,2.6+t*13,30/k.steps(3,12))
    }
  }
  // These three outlines are relative to the stadium anchor, not the shifted
  // pitch frame. Share their horizontal positions across both levels of detail.
  const plan=planFor('tijuana','estadio-caliente')
  for(const [key,h] of [['w685700132',26],['w1067732004',18],['w1067732003',18]]) {
    const ring=plan(key)
    k.prism(masonry,ring,0,h-6.75)
    k.prism(shade,ring,h-6.75,5.62)
    k.prism(masonry,ring,h-1.13,1.13)
    k.prism(gallery,ring,h,1.12)
    if(fine) for(let i=0;i<ring.length;i++) {
      const [x,z]=ring[i], [x1,z1]=ring[(i+1)%ring.length]
      const dx=x1-x, dz=z1-z
      const n=Math.floor(Math.hypot(dx,dz)/4.5)
      for(let j=0;j<n;j++) {
        const t=(j+.5)/n
        k.box(masonry,x+dx*t,h-6.76,z+dz*t,.31,5.64,.44,Math.atan2(-dz,dx))
      }
    }
  }
  f.box(shade,0,15,-101,26,21,2)
  f.box(screen,0,22,-99.83,24,13.1,.4)
  for(const x of [-62,53]) for(const z of [-83,61]) {
    f.cylinder(steel,x,0,z,1.22,.79,37,8)
    const m=frame(f,z<0?0:pi,x,z)
    m.box(steel,0,36,0,10.5,4.5,1.25)
    m.box(white,0,36.25,.73,9.8,4,.26)
    if(fine) {
      for(let j=-4;j<=4;j++) m.box(steel,j,36,.91,.098,4.5,.13)
      for(let j=0;j<3;j++) m.box(steel,0,37+j,.91,10.5,.12,.13)
    }
  }
}

export default { cecut, "casa-de-la-cultura": casa, "torre-agua-caliente": torre, "las-torres": torres, "estadio-caliente": estadio }
