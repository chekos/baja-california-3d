import {frame, paint, sides, pi, rad, steps, pane} from './tools.mjs'
import {arch, opening, spandrel, line, letters} from './facade.mjs'
import {hip} from './roof.mjs'

// Palms in the modeled gardens are symbolic. No points are added to the tree data.
function palm(f,stem,green,x,z,h,seed) {
  const q=frame(f,seed,x,z)
  q.cylinder(stem,0,0,0,.35,.2,h,7)
  q.cylinder(green,0,h-.79,0,.39,.5,.96,7)
  const fronds=k=>k.steps(5,10)
  const crown=[]
  for(let i=0;i<fronds(q);i++) {
    const a=i*2*pi/fronds(q),r=h*.38*(1+.13*Math.cos(i*4))
    const p=(d,w,dh)=>[r*d*Math.sin(a)+w*Math.cos(a),dh,r*d*Math.cos(a)-w*Math.sin(a)]
    const tip=p(1,0,i%2?-.52:.59),b=p(.55,.48,.74+i%2*.54),c=p(.55,-.48,.76+i%2*.54)
    const m=p(.57,0,1.16+i%2*.54),o=[0,0,0]
    crown.push(o,b,m,o,m,c,b,tip,m,m,tip,c)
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
export default {hotel, mercado}
