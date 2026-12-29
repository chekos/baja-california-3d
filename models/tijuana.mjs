import { frame, paint, pi, rad, sides, steps, pane } from './tools.mjs'

// All measurements are model parameters. See places/tijuana.json for observations,
// mapped footprints, published heights, and the distinction between them.
function cecut(k) {
  const [shell,concrete,sand,stone,bronze,glazing,pool,red,screen,trim,verdure,door,pavers] = paint(
    ['Domo',0xd89854,0,.93],['Concreto',0xd9b485],['Piedra clara',0xefdbba],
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

export default { cecut }
