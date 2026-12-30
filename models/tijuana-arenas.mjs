// Rotational studies. The two sites have different plans, structural systems and dates.
import { frame, paint, pi } from './tools.mjs'
const [sand, barrier, aisle, seats, frameSteel, rim, entry, red, bronze, patina, earth] = paint(
  ['Arena',0xd9b88d], ['Barrera',0x8d322a], ['Pasillos',0xc4b291],
  ['Graderío',0xe3dac9], ['Estructura',0x89857a,.37], ['Pretil',0xb5aa94],
  ['Acceso',0x4c4844], ['Canto',0xac5d43], ['Metal histórico',0x8b6449,.28],
  ['Gradas históricas',0xc49767], ['Albero histórico',0xe4c07c]
)

function lathe(k, material, profile, segments=k.steps(42,96)) {
  const points=profile.map(([x,y]) => new k.T.Vector2(x,y))
  k.add(new k.T.LatheGeometry(points,segments),material)
}

function tier(k, material, a, b, y, h, rows) {
  // Folded plate top and an exposed underside, rather than a filled cone.
  const n=k.steps(4,rows), profile=[[a,y-.85],[b,y+h-.85],[b,y+h]]
  for(let i=n-1;i>=0;i--) {
    profile.push([a+(b-a)*i/n,y+h*(i+1)/n],[a+(b-a)*i/n,y+h*i/n])
  }
  profile.push([a,y-.85])
  lathe(k, material,profile)
}

function arena(k, historic) {
  const r=historic?43:54.36, inner=historic?19.5:21, steel=historic?bronze:frameSteel
  const bench=historic?patina:seats, top=historic?14.7:18.1
  const n=historic?32:40
  k.cylinder(historic?earth:sand,0,0,0,inner+4,inner+4,.21,k.steps(46,96))
  lathe(k,barrier,[[inner,.16],[inner,1.42],[inner+.28,1.42],[inner+.28,.16],[inner,.16]])
  const split=historic?30.1:36.1, rise=historic?6.45:7.85
  tier(k,bench,inner+2,split,1.47,rise-1.47,historic?14:20)
  lathe(k,aisle,[[split,rise-.82],[split+1.75,rise-.82],[split+1.75,rise],[split,rise],[split,rise-.82]])
  tier(k,bench,split+1.75,r-.35,rise,top-rise,historic?18:26)
  lathe(k,rim,[[r-.45,top-1.27],[r,top-1.16],[r,top+.76],[r-.45,top+.76],[r-.45,top-1.27]])
  k.ring(historic?bronze:red,0,top+.76,0,r-.17,.146)
  for(let i=0;i<n;i++){
    const a=i*2*pi/n, f=frame(k,a)
    f.box(steel,0,0,r-1.23,.54,top-.97,.61)
    if(i%2===0) {
      f.beam(steel,[0,.52,inner+2.6],[0,top-1,r-.3],.65,.68)
      f.beam(aisle,[0,1.63,inner+1.97],[0,rise+.24,split],.75,.32)
      f.beam(aisle,[0,rise+.18,split+1.59],[0,top+.19,r-.46],.86,.3)
    }
    if(!k.fine)continue
    f.box(steel,0,0,split+.67,.46,rise-.29,.48)
    f.beam(steel,[0,.54,r-1.4],[0,top-2.18,r-5.18],.39,.37)
    const t=2*pi/n, s=(r-1.23)*Math.sin(t), c=(r-1.23)*Math.cos(t)
    for(const y of [rise*.84,top*.69])f.beam(steel,[0,y,r-1.23],[s,y,c],.27,.35)
    if(historic || i%2===1)f.beam(steel,[0,.24,r-1.23],[s,rise*.84,c],.22)
    if(historic)f.beam(steel,[0,rise*.84,r-1.23],[s,.24,c],.22)
    if(i%4===2) {
      const d=split-3.25
      f.box(entry,0,rise-1.51,d,2.4,.86,2.8)
      for(const side of [-1,1])f.beam(rim,[1.34*side,rise-.91,d-1.4],[1.34*side,rise+.4,d+1.6],.17,.49)
    }
  }
  if(k.fine) {
    k.ring(aisle,0,1.41,0,inner+.13,.11)
    for(let i=0;i<4;i++) {
      const f=frame(k,pi*(i+.5)/2)
      f.box(barrier,0,.2,inner-.82,2.3,1.23,.15)
      f.box(seats,0,1.4,inner-.82,2.38,.07,.19)
    }
  }
}

export const monumental = k => arena(k,false)
export const historical = k => arena(k,true)
