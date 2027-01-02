// Original architectural vocabulary. All dimensions are in metres, model
// heights are visual estimates. Local +Z points from the nave to the street.
import {frame,paint,pi,sides} from './tools.mjs'
import {arch,opening,spandrel,cross} from './facade.mjs'

export const [ash,rose,pale,cream,red,brick,sand,gold,dusk,iron,oak,bronze,green,leaf,wood,white,grey,blue]=paint(
  ['Sillar',0xbe957a],['Cantera rosa',0xd59179],['Piedra clara',0xe6c49c],['Cal',0xfff3d8],
  ['Almagre',0x9f3e2a],['Ladrillo',0xb75536],['Albero',0xe6b16d],['Ocre',0xf0af40],
  ['Vano',0x33282a],['Hierro',0x243638,.37],['Madera',0x75422b],['Bronce',0xb7843a,.42],
  ['Ciprés',0x3a6347],['Jardín',0x779452],['Tronco',0x79533a],['Estuco',0xfffbec],
  ['Recinto',0x86766c],['Azulejo',0x32808b])
export function bench(k,x,z,turn=0) {
  const t=frame(k,turn,x,z)
  for(const s of sides)t.box(iron,s*.73,0,0,.1,.51,.49)
  t.box(oak,0,.48,0,1.94,.1,.51)
  t.box(oak,0,.7,-.21,1.94,.29,.09)
}
export function cypress(k,x,z,h=5) {
  k.cylinder(wood,x,0,z,.16,.12,h*.34,7)
  k.sphere(green,x,h*.59,z,h*.146,h*.41,h*.146,k.steps(6,10))
}
export function base(k,m,x,y,z,w,h,d,trim=pale) {
  k.box(m,x,y,z,w,h,d)
  k.box(trim,x,y+h-.25,z,w+.34,.29,d+.34)
  if(k.fine)k.box(ash,x,y+h-.42,z,w+.17,.16,d+.17)
}
export function bay(k,x,y,z,w,h,trim=pale,fill=dusk,t=.24) {
  if(!k.fine) {
    if(w>=2.65)opening(k,fill,x,y,z,w,h,.13)
    else k.box(fill,x,y,z+.065,w,h-.15,.13)
    if(w>=2.65)for(const s of sides)k.box(trim,x+s*(w+t)/2,y,z+.14,t,h-w/2,.25)
    return
  }
  opening(k,fill,x,y,z,w,h,.12)
  arch(k,trim,x,y+h-w/2,z+.02,w/2,t,.24)
  for(const side of sides)k.box(trim,x+side*(w+t)/2,y,z+.14,t,h-w/2,.25)
  if(k.fine) {
    k.box(trim,x,y+h-.1,z+.2,.8*t,1.5*t,.21)
    for(const s of sides)k.box(trim,x+s*(w+t)/2,y+h-w/2-.09,z+.19,1.6*t,.19,.31)
    if(fill===oak) {
      k.box(dusk,x,y,z+.134,.06,h,.045)
      for(const s of sides)for(let i=0;i<3;i++){
        k.box(dusk,s*w*.24+x,y+h*(.05+i*.222),z+.145,w*.385,h*.182,.048)
        k.box(oak,s*w*.24+x,y+.065+h*(.05+i*.222),z+.175,w*.34,h*.152,.045)
      }
    }
  }
}
export function clock(k,x,y,z,r) {
  const face=(m,radius,d)=>k.add(new k.T.CylinderGeometry(radius,radius,.11,k.steps(12,32)).rotateX(pi/2),m,[x,y,z+d])
  face(iron,r+.15,0);face(white,r,.09)
  if(k.fine)for(let i=0;i<12;i++){
    const a=i*pi/6
    k.beam(iron,[x+Math.sin(a)*r*.73,y+Math.cos(a)*r*.73,z+.16],[x+Math.sin(a)*r*.9,y+Math.cos(a)*r*.9,z+.16],.06)
  }
  k.beam(iron,[x-r*.4,y+r*.34,z+.18],[x,y,z+.18],.082)
  k.beam(iron,[x,y,z+.18],[x+r*.41,y+r*.6,z+.18],.072)
}
export function column(k,m,x,y,z,h,r,trim=pale) {
  k.cylinder(m,x,y,z,r,r*.85,h,k.steps(6,14))
  for(const yy of [y,y+h-.2]){
    k.box(trim,x,yy,z,r*2.95,.2,r*2.95)
    if(k.fine)k.cylinder(trim,x,yy+(yy===y?.2:-.14),z,r*1.33,r*1.33,.14,12)
  }
}
export function rail(k,x,y,z,w,h=1,m=iron) {
  k.box(m,x,y+h-.07,z,w,.095,.09)
  if(!k.fine)return
  k.box(m,x,y+.16,z,w,.07,.07)
  const n=Math.ceil(w/.225)
  for(let i=0;i<=n;i++)k.box(m,x+w*(i/n-.5),y,z,.042,h,.042)
}
export function pilaster(k,x,y,z,h,w=.6,m=pale) {
  k.box(m,x,y,z,w,h,.43)
  for(const yy of [y,y+h-.4])k.box(m,x,yy,z+.03,w*1.36,.4,.57)
  if(k.fine) k.box(cream,x,y+.46,z+.22,w*.28,h-.92,.055)
}
export function pediment(k,m,x,y,z,w,h,t=.38,trim=pale) {
  k.face(m,[[x-w/2,y],[x+w/2,y],[x,y+h]],z-t,t)
  for(const s of sides)k.beam(trim,[x+s*(w/2+.14),y,z],[x,y+h,z],.3,.44)
  k.box(trim,x,y,z,w+.4,.3,.4)
}

// An open bell chamber with masonry corner piers. The arch soffits are
// extruded, so the sky and suspended bell are visible through the tower.
export function chamber(k,m,x,y,z,w,h,trim=pale,bell=true) {
  const u=frame(k,0,x,z,y), r=w*.272, d=(w-2*r)*.5
  const start=h-r-.52
  u.box(trim,0,0,0,w+.38,.27,w+.38)
  for(const a of sides)for(const b of sides)u.box(m,a*(w-d)/2,.22,b*(w-d)/2,d,start-.22+(k.fine?0:r*.55),d)
  for(let i=0;i<4;i++) {
    const f=frame(u,i*pi/2)
    if(!k.fine)f.box(m,0,start+r*.55,w/2-d/2,w,r*.45+.52,d)
    else spandrel(f,m,0,start,w/2-d,w,r,.52,d)
    if(k.fine) {
      arch(f,trim,0,start,w/2-.02,r,.2,.19)
      for(const s of sides)pilaster(f,s*(w-d)/2,.24,w/2,start-.24,d*.56,trim)
    }
  }
  u.box(trim,0,h-.2,0,w+.44,.27,w+.44)
  if(k.fine) {
    u.box(trim,0,h-.52,0,w+.17,.11,w+.17)
    if(bell) {
      u.box(oak,0,start-.14,0,w-.26,.2,.24)
      u.cylinder(bronze,0,start-1.32,0,r*.66,r*.34,1.12,14)
      u.cylinder(bronze,0,start-1.38,0,r*.78,r*.66,.18,14)
      u.sphere(iron,0,start-1.47,0,.155,.18,.155,10)
    }
  }
}
export function dome(k,m,x,y,z,r,h,trim=pale,ribs=8) {
  k.sphere(m,x,y,z,r,h,r,k.steps(12,32),0,pi/2)
  k.cylinder(trim,x,y-.22,z,r+.15,r+.15,.31,k.steps(12,32))
  if(k.fine)for(let i=0;i<ribs;i++){
    const f=frame(k,i*2*pi/ribs,x,z,y)
    const p=j=>[0,h*Math.sin(j*pi/20),r*Math.cos(j*pi/20)]
    for(let j=0;j<10;j++)f.beam(trim,p(j),p(j+1),Math.min(.22,r*.05))
  }
}
export function lantern(k,x,y,z,r) {
  k.cylinder(pale,x,y,z,r,r,.55,8)
  k.cylinder(ash,x,y+.55,z,r*.76,r*.76,r*1.24,8)
  if(k.fine)for(let i=0;i<8;i++) {
    const q=frame(k,i*pi/4,x,z)
    q.box(dusk,0,y+.65,r*.71,r*.34,r*.91,.09)
  }
  k.cylinder(pale,x,y+.47+r*1.24,z,r*.95,r*.95,.23,8)
  k.cylinder(cream,x,y+.7+r*1.24,z,r*.88,.13,r*.86,8)
  cross(k,iron,x,y+.7+r*2.1,z,1.1,1.8,.13)
}
export function espadaña(k,x,y,z,m,trim=pale,unit=1) {
  const f=frame(k,0,x,z,y),w=2.1*unit,r=.62*unit,d=.65*unit
  for(let tier=0;tier<2;tier++){
    const n=2-tier, yy=tier*2.54*unit
    for(let i=0;i<n;i++){
      const u=(i-(n-1)/2)*w
      spandrel(f,m,u,yy+1.52*unit,-d/2,w,r,.4*unit,d)
      for(const s of sides)f.box(m,u+s*(r+w/2)/2,yy,0,w/2-r,1.52*unit,d)
      if(k.fine){
        arch(f,trim,u,yy+1.52*unit,d/2,r,.14,.12)
        f.cylinder(bronze,u,yy+.7*unit,0,.39*unit,.2*unit,.65*unit,10)
        f.box(iron,u,yy+1.33*unit,0,.055,.82*unit,.055)
      }
    }
    f.box(trim,0,yy+2.42*unit,0,n*w+.33,.2*unit,d+.2)
  }
  pediment(f,m,0,5.12*unit,d/2,2.33*unit,.64*unit,d,trim)
  cross(f,iron,0,5.76*unit,0,.79*unit,1.31*unit,.09)
}
