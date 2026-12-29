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
  wing(-36.1,-7.2,40.8,29.6,7.77)
  // The octagonal Salón Casino corresponds to the nested OSM way.
  const salon=frame(f,0,-33.88,1.55)
  salon.cylinder(lime,0,0,0,13.06,13.06,12.02,8,pi/8)
  salon.cylinder(stone,0,11.7,0,13.35,13.35,.34,8,pi/8)
  salon.cylinder(roof,0,12.04,0,13.46,2.54,3.14,8,pi/8)
  salon.cylinder(lime,0,15.18,0,2.61,2.61,.79,8,pi/8)
  salon.cylinder(roof,0,15.97,0,2.83,.12,.67,8,pi/8)
  if(fine)for(let i=0;i<8;i++) {
    const q=frame(salon,i*pi/4)
    for(const x of [-2.9,0,2.9])q.box(iron,x,9.22,12.07,1.02,1.76,.22)
    const r=frame(salon,pi/8+i*pi/4)
    r.beam(rust,[0,12.11,13.43],[0,15.21,2.51],.14)
  }
  wing(-8,-6,13.8,31.3,7.1)
  wing(6.7,-3,15.8,27.4,6.4,1.74)
  wing(-34.35,15.2,13.1,22.2,11.5,3.4)
  wing(-47.45,13.7,13.6,21.1,8.38)
  wing(-20.8,12.8,13.9,19.9,8.5)
  wing(-8.5,18.1,11.45,22.6,7.43,1.78)
  wing(7.3,17.8,20,17.6,9.13)
  wing(1.29,11.69,26.61,19.53,10.07,2.92)
  wing(46.07,-1.43,3.59,4.63,8.02,1.25)
  wing(24.4,11.7,16.2,28.9,6.3)
  wing(24.8,-9.9,9.5,16.1,5.9,1.5)
  wing(17.1,-8.2,7,16.7,6.65)
  wing(38.5,0,14.2,11.1,5.5,1.8)
  wing(49.7,-11.7,9.1,24.1,6.02)
  wing(61.5,-.8,17.2,16.9,7.06,2.42)
  wing(49.9,2.7,8.8,6.7,5.7,1.4)
  f.cylinder(lime,22.25,.04,24,7.58,7.58,6.32,6,pi/6)
  f.cylinder(roof,22.25,6.3,24,8,.5,2.43,6,pi/6)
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
  for(const [i,mat] of [ochre,lime,clay].entries()) {
    const r=2.25+i*.227
    arch(f,mat,-34.37,3.71,28.45+i*.145,r,.248,.34)
    for(const s of sides)f.box(mat,-34.37+s*(r+.123),.72,28.62+i*.145,.25,3.05,.34)
  }
  if(fine)for(let j=0;j<=26;j++){
    const a=pi*j/26
    f.box(j%2?glass:stone,-34.37+Math.cos(a)*2.82,3.66+Math.sin(a)*2.82,29.09,.14,.14,.064)
  }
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

// Approximation of the stepped seafront elevations. Local X runs from
// the curved northwestern end toward the large halls at the southeast.
function caracol(k) {
  const [concrete,white,deck,glass,deep,reflect,frameMat,silver,steel,light,screen]=paint(
    ['Concreto',0xbeb9ac],['Revestimiento',0xf2eee5],['Explanada',0xc7bfb1],['Cristal',0x44849a,.22,.5],
    ['Vidrio oscuro',0x285569,.11,.48],['Reflejo',0x75afbd,.27,.48],['Estructura',0xc9d2d2,.3,.6],
    ['Lámina',0x919c9f,.31,.56],['Acero',0x445962,.4,.49],['Plafón',0xe8e4d8],['Celosía',0x829899,.32])
  const f=frame(k,rad(-54)),fine=k.fine
  function face(a,b,y,h,skin=glass,columns=true) {
    const dx=b[0]-a[0],dz=b[1]-a[1],w=Math.hypot(dx,dz)
    const q=frame(f,-Math.atan2(dz,dx),.5*(a[0]+b[0]),.5*(a[1]+b[1]),y)
    q.box(skin,0,0,0,w+.08,h,.27)
    q.box(frameMat,0,h-.33,.09,w+.26,.33,.47)
    const n=Math.ceil(w/(fine?2.5:6.8))
    for(let j=0;j<=n;j++) {
      const x=w*(j/n-.5)
      q.box(frameMat,x,0,.19,.14,h,.27)
      if(columns&&j%3===0)q.box(white,x,0,.39,.28,h,.41)
      if(j===n||!fine)continue
      const panel=[deep,glass,reflect,glass,deep,glass][j%6]
      q.box(panel,x+w/(2*n),.08,.147,w/n-.11,h-.18,.028)
      q.box(deep,x+w/(2*n),.1,.166,w/n-.07,Math.min(h*.3,3.36),.06)
    }
    for(let j=3.1;j<h-.6;j+=3.57)q.box(frameMat,0,j,.205,w,.13,.13)
    return q
  }
  function volume(poly,h,mat=concrete) {
    f.prism(mat,poly,0,h)
    f.prism(silver,poly,h,.29)
    for(let j=0;j<poly.length&&fine;j++) {
      const [x,z]=poly[j], [a,b]=poly[(j+1)%poly.length]
      f.beam(white,[x,h+.28,z],[a,h+.28,b],.27,.31)
    }
  }
  const left=[[-102.45,-6.3],[-102.2,-3.6],[-100.2,.28],[-97.6,2.58],[-95.4,3.23],
    [-82.42,5.97],[-71.8,8.25],[-64.92,9],[-50.8,9.81],[-41.2,8.83],[-27.6,6],[-3.37,2.48]]
  volume([...left.slice(0,7),[-71.8,-11.8],[-76,-7.29],[-76,-6.27],[-89,-6.27],[-89,-9.75],[-101.15,-9.75]],12.21,white)
  volume([...left.slice(6,10),[-41.2,-9.89],[-54.4,-10.57],[-54.4,-12.43],[-71.8,-11.8]],9.43)
  volume([...left.slice(9),[-3.32,-12.33],[-39.85,-12.4],[-39.89,-9.86],[-41.21,-9.86]],10.5)
  for(let j=0;j<11;j++) {
    const h=j<6?12.21:j<9?9.43:10.5
    face(left[j],left[j+1],2.74,h-2.74,glass,j>=4)
  }
  f.box(white,-61.5,9.72,-3.72,15.17,1.81,10.79)
  f.box(silver,-61.5,11.5,-3.72,15.65,.19,11.09)
  // Central hall, broad stair and recessed lobby.
  volume([[-3.47,-12.4],[-3.47,-.2],[9.12,-.2],[9.12,-12.38]],11.64)
  const hall=face([-3.5,.02],[9.23,.02],3.2,8.44,deep)
  for(const x of [-3.69,0,3.69])pane(hall,frameMat,steel,x,0,.51,3.44,3.1,2,1,.08)
  const arc=[[9.05,-.26],[9,1.9],[7.38,4.33],[4.08,9.06],[.08,12.97],[-1.93,14.24]]
  f.prism(deck,[[.1,-.74],...arc,[-3.02,14.11],[-3.36,1.04]],0,3.25)
  f.box(deck,-8.37,0,7.37,12.98,3.26,12.6)
  f.box(deck,1.75,0,2.51,11.62,3.27,4.6)
  steps(f,concrete,-8.4,0,21.27,12.63,3.28,8.73,k.steps(9,21))
  if(fine)for(const x of [-14.58,-8.4,-2.22]) {
    f.beam(steel,[x,1.09,21.31],[x,4.33,12.57],.091)
    for(let i=0;i<=6;i++)f.box(steel,x,.19+3.19*i/6,21.16-8.6*i/6,.093,1,.09)
  }
  f.box(light,0,10.8,5.81,19.4,.48,11.84)
  f.box(silver,0,11.26,5.81,19.73,.22,12.05)
  for(const x of [-8.86,-.86]) {
    f.cylinder(steel,x,2.81,10.34,.31,.32,8.05,12)
    for(const s of sides)f.beam(steel,[x,7,10.34],[x+s*1.57,10.86,10.34],.21)
  }
  // The longer hall wing has a sloping seaward wall and several roof levels.
  volume([[-1.7,14],[-1.7,20.42],[10,21.8],[32,25.12],[32,-12.51],[9,-12.51],[9,.02],
    [6.65,5.47],[.05,12.84]],12.64,white)
  volume([[32,-12.46],[32,25.12],[63.38,29.94],[63.28,-12.43]],15.1,white)
  volume([[63.29,29.94],[84.41,33],[84.34,13.74],[74.98,13.72],[74.98,.17],[84.36,-.99],
    [84.36,-12.45],[63.24,-12.45]],12.87)
  face([9.91,21.86],[31.98,25.19],2.11,10.45,glass)
  const screenwall=face([32.07,25.23],[63.32,30.04],2.31,12.72,deep)
  face([63.27,30.03],[84.29,33.07],2.14,10.6,glass)
  face([84.33,33.06],[84.32,13.73],3.15,9.7,glass)
  face([84.36,-.94],[84.36,-12.41],2.54,10.21,glass)
  face([84,-12.52],[63.3,-12.52],2.1,10.68,deep)
  face([63.19,-12.52],[32.06,-12.52],2.25,12.7,glass)
  face([31.97,-12.52],[9,-12.52],3.07,9.51,glass)
  face([-3,-12.53],[-39.75,-12.53],3.01,7.4,glass)
  if(fine) {
    for(let i=0;i<=36;i++)screenwall.box(screen,-15.67+i*.869,0,.8,.124,12.67,.57,.25)
    for(let i=0;i<5;i++)screenwall.box(white,0,i*2.99,.93,31.42,.121,.21)
    for(let i=0;i<7;i++) {
      f.box(frameMat,38+3.27*i,15.43,4.18,2.12,.32,9.73)
      f.box(steel,38+3.27*i,15.78,4.18,1.85,.08,9.48)
    }
  }
  // The approach addresses Club Rotario on the southwestern side.
  const terrace=frame(f,0,-30.2,10.38)
  terrace.box(deck,0,0,0,35.29,.12,11.47)
  terrace.add(new k.T.BoxGeometry(33.1,.62,3.12).rotateZ(.0755),concrete,[1.44,1.655,.27],.059)
  for(const side of sides) {
    terrace.beam(steel,[-15,1.75,1.24+side*1.45],[17.88,4.24,-.7+side*1.45],.09)
    for(let j=0;j<=11;j++)terrace.box(steel,-15+j*2.99,.74+j*.226,1.24-.177*j+side*1.45,.085,1.04,.085)
  }
}

// The esplanade's mast without a flag, as seen from the pier in May 2014.
// The authority gives the height, not the nominal diameters or joint spacing.
function asta(k) {
  const [steel,glint,seam,wire,base,pavers,course,lip]=paint(
    ['Acero',0x939c9d,.53,.4],['Coronación',0xd0cdc3,.36,.5],['Anillos',0x6f7b7b,.53,.66],
    ['Driza',0x514f41,.25],['Pedestal',0xb7ab9a],['Explanada',0xd5b89b],
    ['Cintas',0xb77860],['Loseta',0xe4d1b6])
  const f=frame(k,rad(-35)),fine=k.fine
  f.box(pavers,0,0,0,27,.1,29)
  for(const z of [-12.7,-7.8,7.8,12.7]) {
    f.box(course,0,.1,z,26.99,.016,1.3)
    if(fine)for(const side of sides)f.box(lip,0,.11,z+side*.74,26.98,.012,.09)
  }
  f.cylinder(base,0,.1,0,3.22,3.08,.28,k.steps(16,48))
  f.cylinder(glint,0,.37,0,1.82,1.85,.15,k.steps(12,44))
  // The centerline has no modeled offset. Crown and finial terminate at 105 m.
  const n=k.steps(12,32)
  for(const [i,[bottom,top,r1,r2]] of [
    [.52,9.4,1.31,1.21],[9.4,20,1.21,1.095],[20,31.3,1.095,.978],
    [31.3,42,.978,.865],[42,52.3,.865,.752],[52.3,63,.752,.65],
    [63,73.5,.65,.544],[73.5,84,.544,.443],[84,94.5,.443,.342],[94.5,104.12,.342,.249]
  ].entries()) {
    f.cylinder(steel,0,bottom,0,r1,r2,top-bottom,n)
    if(fine||i===0)f.cylinder(seam,0,bottom,0,r1+.049,r1+.047,i===0?.31:.1,n)
  }
  f.cylinder(seam,0,104.1,0,.31,.318,.24,n)
  f.cylinder(glint,0,104.34,0,.24,.07,.66,n)
  if(fine) {
    for(let i=0;i<28;i++) {
      const a=i*pi/14
      f.cylinder(seam,Math.sin(a)*1.65,.52,Math.cos(a)*1.65,.078,.077,.136,6)
    }
    for(const side of sides)f.beam(wire,[side*.15,104,-.41],[side*.23,2.6,-1.42],.044)
    f.box(seam,0,1.88,-1.27,.72,.98,.19)
    f.box(glint,0,2.1,-1.376,.55,.53,.053)
    f.box(glint,0,103.88,-.31,.52,.154,.58)
  }
}

// The market aisle is deliberately open. Stalls and crates are generic
// context for a hand-built study, never a directory of current vendors.
function mercado(k) {
  const [blue,yellow,white,roof,iron,rib,wood,shadow,steel,ice,terra,green,red,silver]=paint(
    ['Revoco azul',0x75b6d7],['Zoclo',0xf4c035],['Yeso',0xfff7df],['Lámina',0xa89783,.25,.73],
    ['Cerchas',0x874335],['Bordes',0x3b666c,.26,.71],['Tablas',0x88502f],['Fondo',0x213838],
    ['Acero',0x8a9d9b,.54,.44],['Hielo',0xe7efdf],['Explanada',0xc89071],['Cajas',0x32715b],
    ['Producto',0xc06949],['Escamas',0x859eac,.28,.49])
  const f=frame(k,rad(-18)),fine=k.fine
  f.box(terra,0,0,0,16,.15,30.2)
  for(const s of sides) {
    f.box(blue,s*7.76,0,0,.32,4.45,29.85)
    f.box(yellow,s*7.76,0,0,.38,.74,29.86)
    f.box(white,s*7.55,.74,0,.12,3.34,29.8)
    // Split roof sheets at the central opening to admit light to the aisle.
    const span=Math.hypot(7.44,1.29)
    f.add(new k.T.BoxGeometry(span,.19,30.68).rotateZ(-s*.172),roof,[s*4.53,5.06,0])
    f.box(rib,8.18*s,4.27,0,.17,.28,30.7)
    if(fine)for(let j=0;j<=32;j++) {
      const z=-15.2+.95*j
      f.beam(steel,[s*.82,5.84,z],[s*8.23,4.55,z],.066,.086)
    }
    // Two public entrances share the blue and ochre finish in the 2010 view.
    const q=frame(f,s>0?0:pi)
    for(const d of sides) {
      q.box(blue,d*4.67,0,14.81,6.49,4.39,.43)
      q.box(yellow,d*4.67,0,14.82,6.54,.78,.46)
      q.box(white,d*1.44,.08,15.06,.22,3.23,.39)
      q.box(white,d*7.73,0,15.04,.35,4.43,.28)
    }
    q.box(blue,0,3.24,14.8,3.22,1.11,.45)
    q.face(blue,[[-7.87,4.36],[0,5.75],[7.87,4.36]],14.57,.48)
    q.box(wood,0,3.13,15.32,3.16,.41,.43)
    q.box(yellow,0,2.8,15.1,2.77,.28,.11)
    q.box(white,0,2.72,15.11,2.78,.08,.13)
    if(fine) {
      q.box(white,-3.19,1.44,15.1,1.56,1,.085)
      for(let i=0;i<5;i++)q.box(rib,-3.16,1.63+.138*i,15.15,1.24,.044,.04)
      for(let i=0;i<4;i++)q.box(rib,0,2.89+i*.052,15.19,2.7,.011,.04)
    }
  }
  for(let i=0;i<7;i++) {
    const z=-14.07+i*4.68
    f.box(iron,0,4.06,z,15.25,.17,.17)
    for(const s of sides) {
      f.box(iron,s*6.82,.08,z,.18,4.11,.18)
      f.beam(iron,[s*7.63,4.22,z],[0,5.6,z],.19)
      if(fine) {
        f.beam(iron,[s*4.9,4.32,z],[s*2.54,5.09,z],.1)
        f.box(steel,s*1.95,3.12,z,.19,.16,2.94)
        f.box(white,s*1.95,3.07,z,.17,.05,2.9)
        f.box(iron,s*3.98,.08,z,.14,3.21,.14)
        f.box(white,s*4.95,.15,z,5.21,2.32,.07)
      }
    }
  }
  for(let i=0;i<6;i++)for(const s of sides) {
    const z=-11.73+i*4.68
    f.box(white,s*3.09,.17,z,1.64,1.01,4.56)
    f.box(steel,s*2.99,1.13,z,2.1,.14,4.61)
    f.box(ice,s*2.94,1.26,z,1.79,.11,4.31)
    f.box(blue,s*3.46,2.62,z,.13,.66,4.46)
    if(!fine)continue
    for(const off of [-1.5,0,1.5]) {
      f.box(i%2===0?green:shadow,s*2.15,.17,z+off,.66,.37,1.29)
      f.box(iron,s*2.92,1.25,z+off+.69,1.81,.18,.05)
      for(let a=0;a<3;a++) {
        const cx=s*(2.35+a*.51)
        f.sphere((a+i)%4===0?red:silver,cx,1.43,z+off,.17,.103,.51,7)
        f.box(white,cx,1.5,z+off-.39,.25,.18,.025)
      }
    }
  }
  for(const side of sides)f.box(rib,side*.83,5.62,0,.15,.32,30.16)
  f.box(white,0,5.92,0,2.16,.13,30.48)
}

// The outline encloses the site. The gabled timber house occupies only part.
// Local +Z looks downhill toward Avenida Ryerson and the paired stairs.
function aduana(k) {
  const [clap,trim,rail,base,slate,wood,paneMat,paneLight,iron,walk,brown]=paint(
    ['Tablas',0xfffcee],['Guardapolvos',0x28668a],['Torneados',0xfffefb],['Estuco',0xf3eadd],
    ['Tejamanil',0x514843],['Carpintería',0xe7dfca],['Ventanas',0x25424e,.16,.53],['Reflejos',0x6d8e91,.24,.51],
    ['Hierro',0x2b3837,.36],['Explanada',0xc4ac98],['Remate',0x9c4530])
  const f=frame(k,rad(69)),fine=k.fine
  // Retaining wall and level forecourt.
  f.box(base,0,0,-2.25,30.0,2.22,31.9)
  f.box(walk,0,2.18,-2.22,29.96,.12,31.85)
  f.box(base,0,0,14.93,4.8,2.26,2.54)
  f.box(walk,0,2.21,14.96,4.88,.09,2.5)
  for(const s of sides) {
    const stair=frame(f,s*pi/2,s*2.35,14.97)
    steps(stair,base,0,0,5.48,2.46,2.31,5.5,13)
    for(const i of sides) {
      stair.beam(base,[i*1.19,2.59,.08],[i*1.19,.31,5.44],.25,.43)
    }
    for(let j=0;j<3;j++) {
      const x=s*(4.43+j*4.20)
      const path=Array.from({length:11},(_,i)=>[x+4.23*(i/10-.5),3.83-.78*Math.sin(i*pi/10)])
      f.face(clap,[[x-2.115,2.13],...path,[x+2.115,2.13]],13.35,.4)
      if(fine)for(let i=1;i<path.length;i++)
        f.beam(brown,[...path[i-1],13.54],[...path[i],13.54],.11,.49)
      f.box(rail,x+s*2.1,2.2,13.53,.41,1.74,.62)
    }
    f.box(rail,s*2.25,2.12,13.53,.49,1.82,.62)
    f.box(rail,s*2.22,0,16.06,.48,3.47,.45)
    f.box(rail,s*2.22,3.4,16.06,.63,.18,.61)
  }
  f.box(iron,0,2.66,16,4.4,.08,.08)
  f.box(iron,0,3.26,16,4.4,.08,.08)
  if(fine)for(let i=-11;i<=11;i++)f.box(iron,.19*i,2.28,16,.044,1.04,.058)
  // Timber facade, porch and back rooms. The raised center is a cross gable.
  const u=frame(f,0,0,-1.56,2.29)
  u.box(walk,0,0,-.23,22.2,.72,15.55)
  u.box(clap,0,.72,-1.59,21.49,5.04,12.19)
  for(const s of sides)u.box(clap,s*8,.71,5.99,5.49,5.06,3.02)
  u.box(clap,-.36,.24,-11.54,13.54,4.12,8.81)
  gable(frame(u,pi/2,0,-.06),clap,slate,0,5.71,0,15.33,21.94,3.4,.53,wood)
  gable(u,clap,slate,0,4.32,-11.14,13.58,9.12,2.22,.44)
  u.box(clap,0,5.65,2.98,9.65,.86,8.99)
  gable(u,clap,slate,0,6.48,2.98,9.7,9.01,4.85,.38,trim)
  u.box(rail,0,5.53,7.57,22.57,.24,.45)
  u.box(trim,0,5.75,7.72,22.6,.13,.29)
  // Sash windows and horizontal weatherboards, including the attic.
  function sash(q,x,y,z,w,h) {
    q.box(trim,x,y-.16,z,w+.46,h+.37,.22)
    pane(q,paneMat,rail,x,y,z+.18,w,h,3,3,.11)
    q.box(wood,x,y-.23,z+.03,w+.58,.18,.49)
    if(fine)q.box(paneLight,x,y+h*.694,z+.25,w*.265,h*.26,.025)
  }
  for(const s of sides) {
    sash(u,s*8.03,1.48,7.52,1.74,3.19)
    sash(u,s*3.64,1.59,4.53,1.43,2.89)
    const side=frame(u,s*pi/2)
    for(const x of [-4.99,0,5])sash(side,x,1.59,10.76,1.37,2.89)
    u.box(rail,s*1.94,.68,7.29,.27,4.92,.28)
    for(const h of [.68,1.07,1.94,5.18,5.39])u.box(rail,s*1.94,h,7.29,.43,.19,.42)
    for(const x of [s*10.63,s*5.31])u.box(rail,x,.65,7.54,.19,4.9,.13)
    for(const y of [1.01,1.89])u.box(rail,s*3.61,y,7.39,3.29,.1,.16)
    if(fine)for(let j=0;j<16;j++)u.box(rail,s*(2.04+j*.199),.74,7.39,.06,1.19,.07)
  }
  sash(u,0,6.03,7.54,2.84,2.05)
  u.box(wood,0,.66,4.58,2.67,4.28,.35)
  u.box(paneMat,0,.73,4.81,2.19,3.76,.21)
  pane(u,paneLight,trim,0,4.13,4.98,2.13,.45,3,1)
  for(const s of sides)u.box(wood,s*.54,.72,4.96,.97,3.25,.13)
  steps(u,rail,0,0,9.03,3.62,.72,1.67,4)
  u.box(walk,0,.02,10.66,3.72,.04,3.4)
  if(fine) {
    for(let i=0;i<20;i++)for(const s of sides) {
      u.box(wood,s*8,.88+i*.234,7.505,5.47,.021,.024)
      u.box(wood,s*10.75,.88+i*.234,-.05,.024,.021,15)
    }
    for(let j=1;j<20;j++)u.box(wood,0,6.48+j*.23,7.49,9.7-j*.46,.023,.036)
    for(let j=1;j<15;j++)for(const s of sides) {
      const q=frame(u,0,s*(j*.335),7.86)
      q.box(wood,0,10.89-j*.335,0,.063,.23,.06)
    }
  }
}

export default {riviera, caracol, asta, mercado, aduana}
