import {frame, paint, sides, pi, rad, steps, pane} from './tools.mjs'
import {arch, opening, spandrel, line, letters} from './facade.mjs'
import {hip} from './roof.mjs'

// Palms in the modeled gardens are symbolic. No points are added to the tree data.
function palm(f,stem,green,x,z,h,seed) {
  const q=frame(f,seed,x,z)
  q.cylinder(stem,0,0,0,.35,.2,h,7)
  q.cylinder(green,0,h-.79,0,.39,.5,.96,7)
  const fronds=k=>k.steps(7,15)
  const crown=[]
  for(let i=0;i<fronds(q);i++) {
    const a=i*2*pi/fronds(q),r=h*.43*(1+.19*Math.cos(i*4))
    const p=(d,w,dh)=>[r*d*Math.sin(a)+w*Math.cos(a),dh,r*d*Math.cos(a)-w*Math.sin(a)]
    const tip=p(1,0,i%2?-.52:.59),b=p(.55,.56,.74+i%2*.54),c=p(.55,-.56,.76+i%2*.54)
    const m=p(.57,0,1.16+i%2*.54),o=[0,0,0]
    // Both faces remain visible from a plaza and from above.
    crown.push(o,b,m,o,m,c,b,tip,m,m,tip,c, o,m,b,o,c,m,b,m,tip,m,c,tip)
  }
  const g=new q.T.BufferGeometry()
  g.setAttribute('position',new q.T.Float32BufferAttribute(crown.flat(),3))
  g.computeVertexNormals()
  q.add(g,green,[0,h,0])
}

function hotel(k) {
  const [lime,stucco,eave,roof,sand,shade,glass,iron,blue,tile,lawn,leaf,wood,straw]=paint(
    ['Cal',0xfff8e9],['Estuco',0xe3d8c4],['Cornisa',0xd8c3aa],['Teja',0xb75739],
    ['Piedra',0xd6b99b],['Sombra',0x32414b],['Cristal',0x577989,.14,.3],
    ['Balcón',0x45535a,.3,.42],['Alberca',0x559ba8],['Terraza',0xe4ceae],
    ['Jardín',0x809454],['Hojas',0x536d42],['Madera',0x875a3d],['Palapa',0xc89654])
  const f=frame(k,rad(-68)),fine=k.fine
  // Lifted glass strips beneath each slab and recessed rails give the grid depth.
  function facade(x1,z1,x2,z2,floors,n,story,arched=true,wall=lime) {
    const w=Math.hypot(x2-x1,z2-z1),q=frame(f,-Math.atan2(z2-z1,x2-x1),(x1+x2)/2,(z1+z2)/2)
    const h=floors*story,gap=w/n
    const panel=(mat,x,y,z,w,h)=>q.add(new k.T.PlaneGeometry(w,h),mat,[x,y+h/2,z])
    q.box(shade,0,.15,.04,w,h-.15,.14)
    for(let j=0;j<floors;j++) {
      const y=j*story
      q.box(wall,0,y,.48,w+.14,.37,1.23)
      if(fine) {
        panel(glass,0,y+.46,.23,w,story*.67)
        panel(iron,0,y+1.39,1.01,w,.096)
        panel(glass,0,y+.37,.97,w,.9)
      }
    }
    for(let i=0;i<=n;i++) {
      const x=i*gap-w/2
      q.box(wall,x,0,.43,.45,h,.89)
      if(i===n)continue
      if(fine) {
        panel(iron,x+gap*.5,.38,.28,.088,h-.46)
        for(let j=0;j<floors;j++)panel(iron,x+gap*.5,j*story+.4,1.03,.078,.99)
      }
      if(arched&&fine) {
        // A forward arch profile with a recessed dark tympanum.
        const r=gap*.397,y=h-r-.13
        const verts=[]
        for(let step=0;step<8;step++) {
          const a=step*pi/8,b=(step+1)*pi/8
          const ax=x+gap*.5-r*Math.cos(a),bx=x+gap*.5-r*Math.cos(b)
          const ay=y+r*Math.sin(a),by=y+r*Math.sin(b)
          verts.push(ax,ay,0,bx,by,0,bx,h,0,ax,ay,0,bx,h,0,ax,h,0)
        }
        const g=new k.T.BufferGeometry()
        g.setAttribute('position',new k.T.Float32BufferAttribute(verts,3))
        g.computeVertexNormals()
        q.add(g,wall,[0,0,1.09])
      }
    }
    q.box(wall,0,h-.16,.48,w+.4,.63,1.31)
  }

  // The long wing and return of Torre Pacífico follow w563942707.
  const pac=[[46.2,19.2],[30.7,18.9],[30.6,-23.8],[42.5,-41.1],[117.7,-40.4],
    [117.1,-22.8],[55.5,-26.6],[46.2,-14.2]]
  const high=17*3.31
  f.prism(lime,pac,0,high)
  f.prism(stucco,pac,high,.57)
  facade(30.7,18.9,46.2,19.2,17,4,3.31)
  facade(46.2,19.2,46.2,-14.2,17,8,3.31)
  facade(46.2,-14.2,55.5,-26.6,17,4,3.31)
  facade(55.5,-26.6,117.1,-22.8,17,16,3.31)
  if(fine) {
    facade(117.7,-40.4,42.5,-41.1,17,21,3.31,false,stucco)
    facade(30.6,-23.8,30.7,18.9,17,12,3.31,false,stucco)
    for(let j=0;j<17;j++)f.box(shade,117.68,1+j*3.31,-30.54,.31,.83,1.37)
  }
  f.box(lime,56,high+.55,-34.4,22.5,3.34,11.47)
  hip(f,roof,56,high+3.91,-34.4,23.5,12.05,1.63)
  for(const x of [50,54,58,62])opening(f,shade,x,high+.58,-28.62,2.9,3.01)
  f.box(lime,38.2,high+.39,-1.66,15.9,.84,43.07)
  f.box(blue,38.28,high+1.24,-2,8.87,.17,23.87)
  f.box(eave,91,high+.56,-32.37,51,.38,14.2)
  hip(f,roof,105.3,high+1,-32.37,24.3,15.84,1.48)

  // Two low wings on either side of a narrow court, three stories each.
  for(const z of [30.5,50]) {
    f.box(stucco,73.81,0,z,84.1,10.08,12.2)
    facade(31.8,z+6.1,115.84,z+6.1,3,20,3.36,false)
    hip(f,roof,73.8,10.41,z,85.42,14.56,2.03)
    f.box(lime,73.8,9.5,z+6.72,85.3,.8,1.23)
  }

  // Torre Coronado rises in three steps, with tall arched openings along the roof.
  for(let i=0;i<3;i++) {
    const x=-106.5+26.15*i,z=19.5+2*i,h=26.4
    f.box(lime,x,0,z,26.2,h,21.6)
    facade(x-13.05,z+10.81,x+13.05,z+10.81,8,6,3.3)
    if(fine)facade(x+13.05,z-10.81,x-13.05,z-10.81,8,6,3.3,false)
    f.box(lime,x,h,z,26.5,.65,21.95)
    f.box(stucco,x,h+.66,z-1,24.6,.24,18.3)
    for(let j=0;j<3;j++) {
      const cx=x-8.7+8.7*j
      f.box(lime,cx,25.96,z+11.09,7.57,1.93,1.66)
      f.box(roof,cx,27.85,z+11.07,7.96,.21,1.88)
      if(fine)for(const sign of sides)opening(f,shade,cx+sign*1.72,25.61,z+11.95,2.83,2.13)
    }
  }
  if(fine)for(let j=0;j<8;j++)for(const z of [16,25])
    f.box(shade,-40.87,.87+j*3.29,z,.18,2.07,5.24)
  // The street wing and old foyer face the boulevard at the back.
  f.box(stucco,-12.1,0,-99.1,99.2,8.43,24.7)
  hip(f,roof,-12.1,8.57,-99,101.5,26.5,2.82)
  f.box(lime,-12,0,-73,15.77,7.34,28)
  f.box(stucco,-12.14,0,-11,8.46,4.61,97)
  f.box(lime,-8.14,0,47.75,62,7.65,14.49)
  hip(f,roof,-8.14,7.75,47.75,63.1,15.65,1.87)
  if(fine) {
    for(let j=0;j<14;j++)opening(f,glass,-36+4.28*j,2.14,55,3.28,4.87)
    for(let i=0;i<18;i++)for(let j=0;j<2;j++)f.box(glass,-57+5.2*i,.85+j*3.89,-86.6,3.4,2.38,.39)
  }
  // Garden, pool and round palapa are landmarks in the waterfront photographs.
  f.box(lawn,-68.2,0,65.8,100,.13,57)
  f.box(lawn,72,0,75.5,85,.15,33.36)
  f.box(tile,-81.53,.13,53.48,46,.13,29.8)
  f.box(blue,-81.53,.26,53.48,39.37,.09,23.91)
  f.box(tile,-4,0,85,58,.18,10)
  f.box(tile,17,0,73.6,7,.17,39.32)
  f.cylinder(tile,-36,.12,70,6.15,6.15,.49,16)
  for(let i=0;i<10;i++) {
    const a=i*pi/5
    f.cylinder(wood,-36+Math.sin(a)*5,.61,70+Math.cos(a)*5,.17,.16,4.42,7)
  }
  f.cylinder(straw,-36,5,70,7,.13,4.21,k.steps(12,28))
  if(fine) {
    for(const [i,x] of [-112,-102,-92,-81,-68,-52,-42,-15,30,56,87,107].entries())
      palm(f,wood,leaf,x,79.34+Math.sin(i*2.3)*3,8+Math.cos(i)*1.99,i)
    for(let j=0;j<7;j++) {
      const x=-103+6.3*j
      f.cylinder(wood,x,.12,72,.046,.047,2.8,5)
      f.cylinder(lime,x,2.88,72,2.55,.12,.91,10)
      for(const s of sides)f.box(lime,x+s*1.38,.14,72.1,1.04,.23,2.83)
    }
    const gate=frame(f,0,-4.7,92)
    for(const s of sides)gate.box(lime,s*3.2,0,0,1.24,3.15,1.51)
    spandrel(gate,lime,0,3.01,-.72,7.64,2.59,.56,1.44)
    hip(gate,roof,0,6.22,0,8.79,3,1.13)
  }
}
// The pedestrian ways give the stall grid. Keep their crossings open.
function mercado(k) {
  const [pave,white,ochre,teja,green,blue,leaf,wood,beam,ink,clay,amber,straw,light]=paint(
    ['Adoquín',0xc6ac8c],['Lona',0xffedce],['Calabaza',0xf3b34b],['Barro rojo',0xc96549],
    ['Jade',0x409387],['Añil',0x2b5d84],['Salvia',0x859c5c],['Pino',0xaf7547],
    ['Viga',0x674636],['Fondo',0x453c3a],['Arcilla',0xbc5731],['Miel',0xe28c3c],
    ['Palma tejida',0xe2bc79],['Lucernario',0xe4dfcb])
  const f=frame(k,rad(25)),fine=k.fine
  const colors=[teja,ochre,green,blue,white,leaf]
  f.box(pave,0,0,-12,66,.088,90)
  // The rows in the interior sit between the mapped east–west and north–south lanes.
  function block(x1,x2,z1,z2,i) {
    const x=(x1+x2)/2,z=(z1+z2)/2,w=x2-x1,d=z2-z1
    const h=3.44+.19*(i%3),color=colors[i%6]
    const front=z2===-18.54,back=z1===-13.24
    const shift=front ? -.58 : back ? .58 : 0
    f.box(color,x,.08,z+shift,w,h,d-2*Math.abs(shift))
    f.box(i%4===0?pave:light,x,h+.07,z,w+.34,.17,d+.34)
    if(fine) {
      for(let j=1;j<w/1.81;j++)f.box(white,x1+j*1.81,h+.23,z,.057,.055,d+.29)
      for(const sign of sides) {
        const end=z+sign*d/2
        f.box(beam,x,h-.32,end,w+.33,.25,.32)
        if(sign===1?front:back)continue
        f.box(ink,x,.36,end,w-.55,2.58,.11)
        f.box(color,x,2.77,end+sign*.23,w+.16,.27,.64)
        for(let j=0;j<=Math.ceil(w/3.8);j++)
          f.box(white,x1+w*j/Math.ceil(w/3.8),.07,end,.19,3.15,.27)
      }
    }
    if(front||back) {
      const end=frame(f,front?0:pi,x,front?z2:z1)
      end.box(ink,0,.11,-1.17,w-.22,3.12,.14)
      end.box(wood,0,.1,-.29,w-.41,.83,.85)
      end.box(white,0,.91,-.29,w-.33,.15,.97)
      for(const sign of sides)end.box(beam,sign*(w/2-.16),.086,.08,.18,3.19,.2)
      end.box(beam,0,3.12,0,w+.37,.26,.44)
      const n=fine?Math.ceil(w/.83):2
      for(let j=0;j<n;j++) {
        const span=w/n,u=(j+.5)*span-w/2,cloth=j%2?white:colors[(i+1)%4]
        end.add(new k.T.BoxGeometry(span,.12,1.66).rotateX(.22),cloth,[u,3.12,.55])
        if(fine)end.box(cloth,u,2.63,1.34,span,.36,.1)
      }
      if(!fine)return
      const goods=Math.floor((w-.51)/1.64)
      for(let j=0;j<goods;j++) {
        const u=(j+.5)*w/goods-w/2,c=colors[(i+j)%4]
        // Blankets on the rear rail. Color comes entirely from geometry.
        end.box(c,u,1.23,-1.02,1.15,1.71,.09)
        for(let n=0;n<4;n++)end.box(colors[(i+n+j+1)%6],u,1.42+.36*n,-.955,1.14,n%2?.12:.064,.051)
        if((j+i)%3===0) {
          end.cylinder(straw,u,1.08,-.22,.43,.46,.053,12)
          end.cylinder(straw,u,1.13,-.22,.24,.16,.27,10)
          end.cylinder(teja,u,1.14,-.22,.247,.239,.067,10)
        } else {
          const pot=(j+i)%2?clay:amber
          end.cylinder(pot,u,1.07,-.24,.16,.295,.24,10)
          end.cylinder(pot,u,1.31,-.24,.295,.17,.25,10)
          end.cylinder(white,u,1.39,-.24,.269,.242,.05,10)
          end.cylinder(pot,u,1.55,-.24,.18,.198,.084,10)
          end.cylinder(ink,u,1.63,-.24,.14,.147,.012,9)
        }
      }
    }
  }
  let k0=0
  for(const [z1,z2] of [[-58,-47.89],[-44.47,-33.32],[-29.42,-18.54],[-13.24,-3.01],[.18,9.95],[14.1,23.21]]) {
    const across=z1===-58||z1===14.1?[[-33.2,-15.47],[-14.78,8.82],[9.37,32.8]]:
      [[-33.2,-25.31],[-22.03,-16.5],[-13.15,-6.18],[-2.82,9.15],[12.25,22.12],[25.44,34.15]]
    for(const [a,b] of across)block(a,b,z1,z2,k0++)
  }
  // The east passage connects to the boulevard.
  const portal=frame(f,pi/2,34.24,-15.65)
  portal.box(blue,0,3.98,0,10.14,1.91,.38)
  portal.box(ochre,0,5.84,0,10.72,.27,.81)
  if(fine)letters(portal,white,'ARTESANIAS',0,4.39,.25,9.31,1.17,.113)
  for(const sign of sides)portal.box(ochre,sign*3.98,.08,0,.69,4,.71)
}

// Park paths follow w561346038 through w561346049. This is the earlier site arrangement.
function parque(k) {
  const [plaza,bed,turf,leaf,green,pine,wood,cream,stone,metal,tiles,teal,blue,glass,shade]=paint(
    ['Andador',0xe5d4bb],['Orilla',0xcab296],['Césped',0x92ac64],
    ['Jardín',0x617f4a],['Follaje',0x7e9f55],['Palma',0x4b6a3f],['Tronco',0x926142],
    ['Estuco',0xfff0ce],['Cantera',0xc58a59],['Barandal',0x414f4b,.28,.52],['Cubierta',0xb5573b],
    ['Marquesina',0x3a797a],['Escenario',0x2c5561],['Ventana',0x45626b,.15,.31],['Bambalinas',0x26383c])
  const q=frame(k,rad(25))
  q.prism(plaza,[[-43.9,-44.2],[47.6,-44],[42.5,39],[42.5,47.4],[-44.4,45.5]],0,.1)
  for(const p of [
    [[-42,-42],[-38,-42],[-31,-38],[-31,-19],[-24,-17],[-24,32],[-27,38],[-42,43]],
    [[-21.1,11.3],[-3.2,11.7],[-21.7,30.2]],
    [[-20.4,31.9],[0,12],[6.6,12.3],[6.2,33]],
    [[9.6,12.4],[16.6,12.7],[35.4,34],[9.1,33.1]],
    [[19,4.1],[37.3,4.6],[36.7,31.8],[18.8,10.9]],
    [[19,-5.5],[37.4,-4.7],[37.3,1.8],[18.9,1.4]],
    [[-20,-24.6],[-14,-23],[-8.7,-11],[-6,-10],[-20.5,-10]],
    [[-24,40],[-22.3,35.4],[37.6,37.3],[40.8,40],[40.8,45],[-26,43.4]]
  ]) {
    q.prism(bed,p,.09,.19)
    const u=p.reduce((a,t)=>a+t[0],0)/p.length,v=p.reduce((a,t)=>a+t[1],0)/p.length
    q.prism(turf,p.map(([x,z])=>[.95*x+.05*u,.95*z+.05*v]),.27,.05)
  }
  // Built volumes at the north side. The western outbuilding remains in the base data.
  const wing=[[-4.4,-22.5],[-4.4,-13.1],[1.7,-13],[1.5,-10.3],[29.1,-9.1],
    [29.5,-18.3],[34.4,-18.2],[34.8,-27.3],[8,-27.7],[7.4,-24.1],[3.1,-24.5],[3.2,-22.2]]
  q.prism(cream,wing,0,5.1)
  q.prism(stone,wing,5.1,.21)
  q.box(cream,-9,0,-33,33.5,3.9,9.24)
  hip(q,tiles,-9,4.02,-33,34,10.1,1.36)
  const f=frame(q,-.042,15,-9.61)
  f.box(stone,0,.1,0,27.6,.53,.24)
  f.box(teal,0,3.89,.2,27.9,.34,1.73)
  f.box(blue,0,.11,.14,7.3,4.41,.84)
  pane(f,glass,cream,0,.11,.6,5,3.12,4,2)
  for(const s of sides)for(let i=0;i<3;i++) {
    pane(f,glass,cream,s*(5.49+i*3.1),1.01,.17,2.44,2.29,3,2)
    f.box(stone,s*(6.93+i*3.1),.13,.26,.24,3.78,.44)
  }
  if(k.fine) {
    letters(f,cream,'CEMAC',0,3.54,.62,4.3,.7,.067)
    for(let i=0;i<6;i++)pane(q,glass,stone,-23.4+i*3.62,1,-28.35,2.6,1.91,3,1)
  }
  // Small open-front theater and apron, in the square mapped outline.
  const t=frame(q,-.054,-11.8,1.2)
  t.box(stone,0,0,0,14.3,1.02,13.2)
  t.box(cream,0,1,-5.38,14.2,5.54,2.14)
  t.box(shade,0,1,-4.28,11.8,5.43,.25)
  t.box(wood,0,1,1,13.71,.13,10.44)
  steps(t,bed,0,.1,8.17,8.9,1.03,1.96,6)
  for(const s of sides) {
    t.box(cream,s*6.62,1,0,.96,5.69,12.9)
    t.box(blue,s*5.81,1.1,5.7,1.73,5.47,1.22)
    t.box(teal,s*6.15,1.1,6.34,.4,5.61,.2)
  }
  t.box(teal,0,5.53,5.68,13,1.15,1.48)
  t.box(cream,0,6.59,0,14.71,.39,13.57)
  hip(t,tiles,0,7.07,0,15,13.9,1.72)
  if(k.fine)letters(t,cream,'TEATRO DEL PUEBLO',0,5.87,6.47,9.4,.58,.062)
  const trees=[[-38,-31],[-34,-9],[-39,1],[-35,15],[-36,30],[-16,15],[-1,27],[15,26],
    [32,13],[30,-2],[-16,-17],[0,40],[29,41],[-38,-18],[-27,4],[-39,21],[-34,38],[-12,27],
    [3,18],[19,30],[34,23],[24,7],[22,-3],[-9,38],[17,42],[-18,39],[-37,7]]
  for(const [i,[x,z]] of trees.slice(0,k.steps(13,trees.length)).entries()) {
    const h=5.8+Math.abs(3.9*Math.sin(11*i))
    if(i%3===0) palm(q,wood,pine,x,z,h+1.45,i)
    else {
      q.cylinder(wood,x,0,z,.38,.26,h*.71,6)
      q.sphere(i%2?leaf:green,x,h*.71,z,h*.39,h*.46,h*.39,k.steps(6,10))
      if(k.fine)q.sphere(i%2?green:leaf,x+1.6,h*.72,z-1,h*.22,h*.29,h*.26,8)
    }
  }
  if(k.fine)for(const [x,z,a] of [[-15,12,0],[-8,12,0],[11,13,0],[30,5,0],[4,32,180],
    [-15,31,180],[24,32,180],[29,32,180],[10,21,-90],[6,21,90],[-20,21,-90],[19,8,-90]]) {
    const b=frame(q,rad(a),x,z,.28)
    b.box(wood,0,.4,0,2.38,.16,.57)
    b.box(wood,0,.7,-.29,2.38,.45,.11)
    for(const s of sides) b.box(metal,s*.85,0,0,.15,.44,.46)
  }
}


// Casa Municipal. Six shallow bays, narrower lights in the side wings, bell parapet.
function palacio(k) {
  const [white,cream,wine,maroon,sand,shadow,blue,trim,gold,metal,wood,lawn,leaf]=paint(
    ['Estuco',0xfff8eb],['Cal',0xf4e6ce],['Vino',0x88373a],['Moldura',0x612f32],
    ['Plaza',0xd7be99],['Sombra',0x323a41],['Cristal',0x44758c,.18,.23],
    ['Aluminio',0xb4c1ba,.25,.44],['Bronce',0xcb9b51,.41,.39],['Acero',0x556264,.4,.41],
    ['Tronco',0x7c563b],['Jardín',0x7c944b],['Palma',0x517043])
  const q=frame(k,rad(-171),.47,-.08)
  q.box(cream,0,0,-.36,31.4,12.17,50.94)
  q.box(white,0,0,-.42,48.2,11.49,39.05)
  q.box(sand,0,11.49,-.42,48.32,.21,39.15)
  q.box(wine,0,11.66,-.42,48.51,.32,39.35)
  q.box(cream,0,11.94,-.36,31.6,.76,51.14)
  q.box(wine,0,12.64,-.36,31.85,.26,51.43)
  q.box(sand,0,12.9,-.36,30.96,.03,50.32)
  q.box(sand,0,11.98,-.42,47.66,.03,38.3)
  const f=frame(q,0,0,25.2)
  f.box(wine,0,.03,-.07,31.47,12.84,.48)
  const light=(p,x,y,z,w,h)=>{
    p.box(maroon,x,y-.13,z,w+.47,h+.37,.22)
    p.box(blue,x,y,z+.13,w,h,.09)
    if(k.fine) {
      p.box(wine,x,y+h+.19,z+.031,w+.67,.13,.34)
      p.box(cream,x,y-.2,z+.049,w+.51,.13,.36)
      p.box(trim,x,y+.28*h,z+.18,w,.045,.047)
      p.box(trim,x,y,z+.18,.042,h,.047)
    }
  }
  for(let i=0;i<6;i++) {
    const x=(i-2.5)*5.16
    let poly=[[x-2.274,.27],[x+2.274,.27]]
    for(let j=0;j<=k.steps(6,18);j++) {
      const u=1-2*j/k.steps(6,18)
      poly.push([x+u*2.274,12.04-.76*u*u])
    }
    f.face(white,poly,.165,.09)
    if(i===3) {
      opening(f,maroon,x,3.71,.246,3.32,4.36,.21)
      opening(f,blue,x,3.88,.46,2.79,3.81,.052)
      f.box(shadow,x,.36,.28,3.9,3.11,.12)
      pane(f,blue,trim,x,.44,.41,3.51,2.96,4,2)
      if(k.fine){
        f.box(cream,x,3.52,.58,3.81,.27,1.32)
        f.box(metal,x,3.76,1.2,3.72,.07,.061)
        f.box(metal,x,4.59,1.2,3.72,.07,.061)
        for(let j=0;j<=18;j++)f.box(metal,x-1.82+j*.203,3.76,1.2,.037,.87,.041)
        f.box(trim,x,3.92,.52,.085,3.74,.045)
        f.box(trim,x,6.27,.52,2.78,.074,.045)
      }
      for(const [r,d,m] of [[1.28,.285,gold],[1.11,.329,cream]])
        f.add(new k.T.CircleGeometry(r,30),m,[x,10.02,d])
    } else {
      for(let j=0;j<3;j++)light(f,x,1.1+j*3.99,.34,1.48,1.59)
    }
  }
  f.box(wine,-5.99,7.22,.338,13.47,1.19,.35)
  if(k.fine)letters(f,white,'CASA MUNICIPAL',-5.99,7.48,.55,11.75,.67,.068)
  f.box(maroon,0,12.89,0,32.03,.18,.89)
  const crown=[[-3.29,12.83],[-3.29,13.43],[-2.94,13.61],[-2.51,13.62],[-2.08,13.81],
    [-1.68,14.29],[-1.52,14.98],[-1.52,15.32],[-.86,15.32],[-.59,15.71],[-.25,15.81],
    [-.21,16.21],[.21,16.21],[.25,15.81],[.59,15.71],[.86,15.32],[1.52,15.32],[1.52,14.98],
    [1.68,14.29],[2.08,13.81],[2.51,13.62],[2.94,13.61],[3.29,13.43],[3.29,12.83]]
  f.face(wine,crown,-.8,1.21)
  opening(f,shadow,0,12.41,.419,1.32,1.8)
  f.cylinder(gold,0,12.77,.56,.41,.18,.73,12)
  f.cylinder(gold,0,12.64,.56,.11,.11,.24,10)
  if(k.fine)line(f,maroon,crown,.48,.111)
  for(const s of sides) {
    f.box(wine,s*4.18,12.8,0,1.56,.77,.73)
    f.cylinder(maroon,s*4.18,13.56,0,.28,.16,.42,8)
    const wing=frame(q,s*pi/2,s*24.08,-.42)
    for(let j=0;j<3;j++) {
      for(let i=0;i<4;i++)light(q,s*(16.86+1.77*i),1.72+j*3.59,19.14,.94,.91)
      if(k.fine)for(let i=0;i<10;i++)light(wing,-16.4+3.65*i,1.25+j*3.59,.042,1.56,1.38)
      else wing.box(blue,0,1.34+j*3.59,.051,34.7,1.28,.15)
    }
    f.box(sand,s*17.88,0,3.9,9.1,.26,3.7)
    f.box(lawn,s*17.88,.24,3.9,8.81,.13,3.43)
    for(let i=0;i<2;i++)palm(f,wood,leaf,s*(15.84+i*4.09),3.76,7.9+i*2.38,i+s*.58)
  }
  const rear=frame(q,pi,0,-25.89)
  for(let i=0;i<3;i++)for(let j=0;j<6;j++)light(rear,(j-2.5)*5.11,1.26+i*3.93,0,1.71,1.59)
  f.box(cream,2.58,.02,1.47,6.02,.42,2.86)
  steps(f,sand,2.58,.02,3.89,5.98,.42,1.0,3)
  f.face(sand,[[-6.83,.02],[-.41,.02],[-.41,.44]],.75,1.93)
  for(const z of [.81,2.6]) {
    f.beam(metal,[-6.78,.89,z],[-.42,1.31,z],.072)
    for(let i=0;i<=4;i++)f.box(metal,-6.78+i*1.59,.03+i*.102,z,.067,.88,.067)
  }
}


// Aquatics hall. The long pool is 25 m. Internal placement and the roof profile are estimates.
function acuatico(k) {
  const [wall,silver,slate,sky,tiles,deep,blue,water,shade,pale,steel,yellow,orange,teal]=paint(
    ['Acabado',0xe7ebdf],['Lámina',0x99aeb6,.13,.66],['Borde',0x4b707e],
    ['Tragaluz',0xd0edf2,.03,.3],['Mosaico',0x236889],['Fondo',0x145675],['Carril',0x1f65b0],
    ['Agua',0x48bed3,.08,.26],['Sombra',0x254457],['Blanco',0xfffbeb],
    ['Acero',0x6d848b,.25,.45],['Amarillo',0xffcc40],['Naranja',0xf26c37],['Vidrio',0x63abbd,.15,.28])
  const q=frame(k,rad(-1))
  const end=[[-34.5,.6],[-33.2,-13.4],[-29.9,-20.5],[-28.6,-20.5],[-28.6,20],
    [-29.7,20],[-33.2,18.1]]
  q.prism(tiles,end,0,2.87)
  q.prism(wall,end,2.87,3.48)
  q.prism(silver,end,6.35,.43)
  q.box(wall,29,0,0,10.7,6.21,39.98)
  q.box(tiles,29,0,0,10.81,1.84,40.13)
  q.box(silver,29,6.21,0,11.1,.43,40.27)
  q.box(wall,-2.5,0,0,52.7,.34,40)
  for(const s of sides) {
    const side=frame(q,s<0?pi:0,-2.5,s*19.74)
    side.box(tiles,0,.28,0,52.8,1.8,.52)
    side.box(wall,0,2.08,0,52.8,5.47,.52)
    side.box(teal,0,3.31,0,52.7,2.65,.69)
    side.box(slate,0,5.92,0,52.71,.21,.88)
    side.box(slate,0,3.15,0,52.71,.21,.88)
    if(k.fine)for(let i=-17;i<=17;i++)side.box(pale,1.49*i,3.26,0,.11,2.72,.77)
    const gate=frame(q,s*pi/2,s===1?23.69:-28.76,0)
    gate.box(tiles,0,.34,0,39.74,1.55,.4)
    gate.box(wall,0,1.89,0,39.74,5.55,.33)
    gate.face(silver,[[-20,7.28],[0,10.55],[20,7.28]],-.21,.42)
    gate.box(teal,0,3.38,0,34.4,2.34,.45)
    if(k.fine)for(let i=-11;i<=11;i++)gate.box(pale,1.46*i,3.32,0,.14,2.46,.53)
    for(let i=0;i<9;i++) {
      const x=-26.1+i*5.91
      const roof=frame(q,0,x,0)
      const g=new k.T.BoxGeometry(5.92,.24,20.78).rotateX(s*.156)
      roof.add(g,i%3===1?sky:silver,[0,9.04,s*10.21])
    }
  }
  for(let i=0;i<10;i++) {
    const x=-29.05+i*5.91
    for(const s of sides) {
      q.box(slate,x,0,s*19.44,.38,7.31,1.34)
      q.beam(steel,[x,10.45,0],[x,7.23,s*20.45],.34)
      q.beam(slate,[x,8.72,0],[x,5.58,s*19.4],.2)
      if(k.fine) for(let j=0;j<12;j++){
        const p=i=>[x,8.72-.261*i+(i%2?1.63:0),s*i*1.611]
        q.beam(steel,p(j),p(j+1),.11)
      }
    }
  }
  q.box(slate,-2.4,10.57,0,53.5,.27,.62)
  q.box(tiles,21.8,.3,20.25,12.6,5.65,.54)
  pane(q,shade,pale,21.84,.31,20.58,8.17,3.64,6,2)
  q.box(slate,21.8,4.04,21.38,13.1,.29,3.14)
  if(k.fine)letters(q,pale,'CENTRO ACUATICO',21.8,4.62,20.63,11,.85,.065)
  steps(q,wall,21.8,.01,22.11,9.19,.33,1.5,2)
  // Six lanes and a smaller teaching basin separated by a walking deck.
  for(const [x,w,d] of [[0,25,15],[-20.98,9.96,12.5]]) {
    q.box(tiles,x,.34,0,w+1.38,.18,d+1.38)
    q.box(pale,x,.52,0,w+.43,.088,d+.43)
    q.box(water,x,.608,0,w,.024,d)
    for(const s of sides){
      q.box(blue,x,.61,s*(d*.5+.181),w+.44,.044,.14)
      q.box(blue,x+s*(w*.5+.181),.61,0,.14,.044,d+.43)
    }
  }
  if(!k.fine)return
  for(let j=0;j<7;j++){
    const z=-7.5+j*2.5
    q.box(blue,0,.634,z,25,.079,.09)
    for(let n=0;n<50;n++) {
      const x=-12.25+.5*n
      const m=n<7||n>42?orange:n%2?blue:j%2?pale:yellow
      q.box(m,x,.628,z,.395,.139,.152)
    }
    if(j===6)continue
    const lane=z+1.25
    q.box(deep,0,.634,lane,21.08,.01,.188)
    for(const s of sides)q.box(deep,s*10.45,.634,lane,.18,.011,1.05)
    q.box(steel,12.9,.61,lane,.3,.51,.44)
    q.box(pale,12.86,1.11,lane,.83,.14,.65)
    q.box(blue,12.86,1.25,lane,.8,.034,.61)
    for(const s of sides)q.box(steel,12.65,.87,lane+s*.27,.24,.091,.052)
  }
  for(const s of sides) {
    const u=frame(q,s*pi/2,7.5*s,0)
    for(const t of sides)u.cylinder(steel,t*8.77,.32,0,.075,.075,3.17,7)
    const top=x=>3.14+.21*(x/8.7)**2
    for(let j=0;j<34;j++) {
      const x=j*.51-8.66
      u.beam(shade,[x,top(x),0],[x+.51,top(x+.51),0],.021)
      u.face([yellow,orange,pale,blue][j%4],[[x+.046,top(x)],[x+.46,top(x+.51)],[x+.255,top(x)-.4]],-.018,.037)
    }
  }
  for(let j=0;j<6;j++){
    q.box(silver,-.7,.34,-12.5-j*1.06,34,.45+j*.43,1.1)
    q.box(j%2?sky:blue,-.7,.78+j*.43,-12.71-j*1.06,34,.08,.49)
  }
  for(let i=-13;i<=11;i++)q.box(silver,i*2,.339,4.8,.025,.01,27)
  for(let i=-9;i<10;i++)q.box(silver,-2,.339,i*1.9,52,.01,.025)
  for(const z of [-13,-8,8,13])q.box(pale,-2,6.18,z,49,.143,.39)
}

export default {hotel, mercado, parque, palacio, acuatico}
