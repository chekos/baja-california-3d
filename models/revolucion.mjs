// La Revu. Authored elevations on the original OSM plants, in metres.
// See sources/tijuana/revolucion.md for each figure, approximation and source.
import { readFileSync } from 'node:fs'
import { project } from '../pipeline/data.mjs'
import { edges, niche, panel } from './tijuana-sites.mjs'
import { frame, paint, pi, rad, sides, steps } from './tools.mjs'

export const survey = JSON.parse(readFileSync(new URL('../sources/tijuana/revolucion.geojson', import.meta.url)))
export const control = key => survey.features.find(f=>f.id===key)
const coords = key => control(key).geometry.coordinates
const relative = (at,p) => {const [x,n]=project(at).to(p);return [x,-n]}
const polygon = (id,anchor) => coords(id)[0].slice(0,-1).map(p=>relative(coords(anchor),p))

const [steel,joint,line,cranberry,glass,sand,stone,ivory,ochre,deep,tile,terracotta,bronze,leaf,lime,faceText] = paint(
  ['Acero claro','#d9e5e8',.21,.42], ['Juntas','#718789',.15], ['Tirantes','#253c45',.1],
  ['Óxido rojo','#943a2d'], ['Cristal','#27515b',.1,.4], ['Aplanado','#f2d7af'],
  ['Cantera','#b89979'], ['Marfil','#fffae8'], ['Ocre','#d5a342'], ['Umbral','#192e31'],
  ['Azulejo','#256d77'], ['Teja','#ba6038'], ['Bronce','#795632',.25], ['Verde','#356048'],
  ['Cal','#fff0ca'], ['Rotulación','#fffae8'])

// Simple monoline letters replace all commercial artwork.
const letters = {
  T:[[[0,0],[1,0]],[[.5,0],[.5,1]]], I:[[[.5,0],[.5,1]]],
  J:[[[1,0],[1,.76],[.8,1],[.25,1],[0,.78]]],
  U:[[[0,0],[0,.78],[.2,1],[.8,1],[1,.78],[1,0]]],
  A:[[[0,1],[.5,0],[1,1]],[[.25,.58],[.75,.58]]],
  N:[[[0,1],[0,0],[1,1],[1,0]]],
  C:[[[1,.1],[.75,0],[.2,0],[0,.2],[0,.8],[.2,1],[.75,1],[1,.9]]],
  E:[[[1,0],[0,0],[0,1],[1,1]],[[0,.5],[.8,.5]]],
  S:[[[1,.13],[.78,0],[.2,0],[0,.16],[0,.35],[.18,.49],[.82,.51],[1,.65],[1,.84],[.8,1],[.2,1],[0,.87]]],
  R:[[[0,1],[0,0],[.75,0],[1,.17],[1,.35],[.75,.52],[0,.52]],[[.46,.52],[1,1]]],
  P:[[[0,1],[0,0],[.75,0],[1,.17],[1,.37],[.75,.54],[0,.54]]],
  L:[[[0,0],[0,1],[1,1]]], H:[[[0,0],[0,1]],[[0,.5],[1,.5]],[[1,0],[1,1]]],
  O:[[[.24,0],[.76,0],[1,.21],[1,.79],[.76,1],[.24,1],[0,.79],[0,.21],[.24,0]]]
}
function sign(f,word,m,y,z,height) {
  for(const [i,char] of [...word].entries()) for(const path of letters[char]??[]) {
    const point=([u,v])=>[(i-(word.length-1)/2+(u-.5)*.63)*height,y-v*height,z]
    for(let j=1;j<path.length;j++)f.beam(m,point(path[j-1]),point(path[j]),height*.103,height*.09)
  }
}

function lamp(f,x,z) {
  f.cylinder(line,x,0,z,.155,.08,4.2,8)
  f.cylinder(line,x,0,z,.32,.24,.75,8)
  for(const i of [-1,0,1]) {
    const h=i===0?4.65:4.09
    f.beam(line,[x,3.38,z],[x+i*.52,h-.22,z],.1)
    f.sphere(ivory,x+i*.52,h,z,.24,.27,.24,8)
  }
}

export function arco(k) {
  const [east,south]=relative(...coords('w781862207').slice(0,2))
  const f=frame(k,Math.atan2(east,south))
  // A tapered tube on a parabolic centreline. Its crest reaches 60 m.
  const n=k.steps(28,88),r=k.steps(8,24),vs=[],is=[]
  for(let i=0;i<=n;i++) {
    const t=2*i/n-1, x=16.75*t, y=58.95*(1-t*t), a=Math.atan2(-117.9*t,16.75)
    for(let j=0;j<r;j++) {
      const b=j*2*pi/r, radius=1.05+.42*t*t
      const offset=radius*Math.cos(b)
      vs.push(x-offset*Math.sin(a), Math.max(0,y+offset*Math.cos(a)),radius*Math.sin(b))
      if(i===n)continue
      const u=i*r+j, v=i*r+(j+1)%r
      is.push(u,v,u+r,v,v+r,u+r)
    }
  }
  const shell=new k.T.BufferGeometry()
  shell.setAttribute('position',new k.T.Float32BufferAttribute(vs,3))
  shell.setIndex(is)
  f.add(shell,steel)
  for(const s of sides) {
    f.cylinder(cranberry,s*16.57,0,0,1.95,1.83,3.65,12)
    f.cylinder(steel,s*16.57,3.65,0,1.85,1.79,.3,12)
    // Paired diagonals, with finer wires between them on the near mesh.
    for(let i=0;i<k.steps(5,11);i++) {
      const a=.975-i*(k.fine?.031:.067), b=1.19-a
      const cable=t=>[16.75*t,58.95*(1-t*t),0]
      f.beam(line,cable(s*a),cable(-s*b),k.fine?.045:.095)
    }
    f.beam(line,[s*5.4,52.8,0],[s*5.4,25,0],.13)
    if(!k.fine)continue
    for(let i=1;i<14;i++) {
      const t=Math.sqrt(1-i/14), a=Math.atan2(-117.9*s*t,16.75)
      f.add(new k.T.TorusGeometry(1.05+.42*t*t,.025,4,24)
        .rotateY(pi/2).rotateZ(a),joint,[s*t*16.75,i*58.95/14,0])
    }
    lamp(f,s*12.8,5)
    for(let j=0;j<6;j++) {
      const x=s*(10.4+j*.1),z=3+j*2.65
      f.cylinder(line,x,0,z,.14,.13,.86,8)
      f.cylinder(ochre,x,.71,z,.146,.145,.08,8)
    }
  }
  f.box(line,0,18.25,0,13.25,7.25,1.14)
  for(const s of sides) {
    const g=frame(k,Math.atan2(east,south)+(s>0?0:pi))
    g.box(glass,0,18.55,.58,12.6,6.64,.09)
    if(!k.fine)continue
    sign(g,'TIJUANA',faceText,22.58,.75,1.48)
    for(const u of [-5,0,5]) {
      g.beam(line,[u,25.4,0],[u,26.4,1.2],.09)
      g.box(joint,u,26.2,1.14,.6,.13,.33)
    }
  }
}

export function pasaje(k) {
  // The 6th OSM vertex is the threshold proxy. Face back down the spur to the avenue.
  const p=coords('w545606516'), [x,z]=relative(p[5],p[0])
  const f=frame(k,Math.atan2(x,z),.1,1.04)
  // Use the actual gap in the two OSM outlines. Neither neighbour has a
  // height tag. Both extrusions stay within the illustrative model layer.
  for(const [key,h,m] of [['w707049853',5.4,sand],['w971768373',5.8,lime]]) {
    const ring=coords(key)[0].slice(0,-1).map(a=>relative(p[5],a))
    k.prism(m,ring,0,h)
    const side=edges(ring).find(e=>e.nx>.97)
    const g=side.local(k)
    panel(g,glass,0,.21,.04,side.w-.26,3.28)
    if(!k.fine)continue
    const bays=Math.ceil(side.w/4),width=side.w/bays
    g.box(terracotta,0,h-.27,.05,side.w,.24,.36)
    g.box(stone,0,.01,.05,side.w,.25,.33)
    for(let i=0;i<bays;i++) {
      const u=(i-(bays-1)/2)*width
      const mat=i%2?terracotta:tile
      g.box(mat,u,3.26,.51,width-.24,.29,1.07)
      g.box(m,u-width/2+.12,0,.12,.28,3.57,.3)
      for(let j=-1;j<=1;j++)g.box(bronze,u+width*j/4,.24,.11,.061,3.05,.065)
      for(let j=-2;j<=2;j++)panel(g,mat,u+j*.54,4.12,.035,.34,.37)
    }
  }
  for(const s of sides)f.box(tile,s*1.67,0,0,.42,4.85,1.42)
  f.box(tile,0,3.18,0,3.72,1.79,1.43)
  f.box(ochre,0,4.97,0,3.95,.15,1.62)
  if(!k.fine)return
  f.box(deep,0,3.52,.73,3.4,1.12,.09)
  sign(f,'PASAJE',ivory,4.31,.83,.44)
  f.box(ochre,0,3.1,.72,3.96,.18,.55)
  for(const s of sides) {
    f.box(stone,s*1.67,0,.01,.47,.65,1.47)
    f.box(ochre,s*1.67,.7,.73,.16,2.2,.085)
    for(let i=0;i<9;i++)f.box(i%2?ochre:ivory,s*1.66,.74+i*.24,.79,.14,.14,.055,pi/4)
    f.box(sand,s*1.78,0,-2.9,.42,3.47,4.38)
    for(let i=0;i<4;i++)f.box(terracotta,s*1.54,0,-1.25-i,.12,3.22,.12)
  }
  f.box(terracotta,0,3.25,-2.91,3.9,.24,4.44)
  for(let i=0;i<5;i++)f.box(i%2?stone:sand,0,.035,.78-i*1.25,2.92,.048,1.2)
  for(let i=0;i<4;i++)f.sphere(ivory,0,2.97,-.45-i*1.23,.15,.2,.15,8)
}

export function caesars(k) {
  const ring=polygon('w707049891','n5011197699')
  const h=Number(control('w707049891').properties.height)
  k.prism(sand,ring,0,h-.55)
  const all=edges(ring),face=all.find(e=>e.nx>.98&&e.w>30),f=face.local(k)
  f.box(terracotta,0,3.06,1.25,face.w,.64,2.72)
  panel(f,glass,0,.1,.046,face.w-.3,2.98)
  f.box(stone,0,8.85,0,face.w,.55,.235)
  if(!k.fine)return
  // Irregular parapet, lattice wings and the shallow corbel course of the hotel.
  for(const wing of all) {
    if(wing===face)continue
    const g=wing.local(k)
    g.box(stone,0,8.78,0,wing.w,.34,.2)
    for(let x=-wing.w/2+2;x<wing.w/2-1;x+=3.6)
      for(const y of [4.05,6.66])panel(g,glass,x,y,.034,1.38,1.23)
  }
  for(let x=-13.2;x<15;x+=3.77) {
    for(const y of [4,6.95]) {
      for(const s of sides) {
        panel(f,stone,x+s*.69,y,.04,1.27,1.29)
        panel(f,glass,x+s*.69,y+.08,.067,1.08,1.08)
        f.box(ivory,x+s*.69,y+.11,.083,.051,1.02,.04)
      }
      f.box(stone,x,y-.06,.09,2.91,.14,.35)
    }
    f.box(bronze,x,0,1.98,.25,3.1,.25)
    f.box(stone,x,0,1.98,.44,.45,.44)
    for(let i=0;i<3;i++)f.box(ochre,x-1.25+1.25*i,.07,.1,.055,2.94,.12)
  }
  for(let i=0;i<32;i++) {
    const x=i-15.5,arc=[[x-.5,6.72],[x+.5,6.72]]
    for(let j=0;j<=8;j++)arc.push([x+.5*Math.cos(j*pi/8),6.07+.43*Math.sin(j*pi/8)])
    f.face(sand,arc,.025,.41)
  }
  for(let i=0;i<64;i++)panel(f,i%2?terracotta:stone,i*.5-15.75,3.12,2.625,.475,.5)
  sign(f,'HOTEL  CAESARS',deep,6.42,.58,.82)
  for(let i=-2;i<=2;i++) {
    const a=[]
    for(let j=0;j<=8;j++)a.push([i*3.5-1.75+3.5*j/8,9.39-.44*Math.sin(j*pi/8)])
    f.face(sand,[...a,[i*3.5+1.75,8.76],[i*3.5-1.75,8.76]],.127,.13)
  }
  for(const s of sides) {
    for(let i=0;i<10;i++)for(const j of sides)
      f.beam(stone,[s*(9.1+i*.64-.28*j),8.8,.16],[s*(9.1+i*.64+.28*j),9.37,.16],.06)
    lamp(f,s*12.7,3.55)
    for(let i=0;i<3;i++) {
      f.cylinder(terracotta,s*(5+i*2),0,3.1,.25,.42,.67,10)
      f.sphere(leaf,s*(5+i*2),.95,3.1,.42,.47,.42,10)
    }
  }
}

export function foro(k) {
  const ring=polygon('w475597256','n9546320105')
  // The theatre has no recorded height. This envelope is an illustrative extrusion.
  k.prism(lime,ring,0,17.6)
  const face=edges(ring).find(e=>e.nx<-.98&&e.w>60),f=face.local(k)
  f.box(ivory,0,0,1,15.25,7.7,2.2)
  f.box(ochre,0,16.82,0,face.w,.39,.61)
  if(!k.fine) {
    for(const i of [-1,0,1])panel(f,deep,i*4.7,0,2.2,3.6,5.64)
    return
  }
  steps(f,stone,0,0,6.14,15.68,.69,3.95,7)
  for(const i of [-1,0,1]) {
    const x=i*4.75
    niche(f,ochre,x,.69,2.12,4.65,5.85)
    niche(f,ivory,x,.69,2.14,4.46,5.68)
    niche(f,tile,x,.69,2.16,3.99,5.42)
    niche(f,lime,x,.69,2.18,3.84,5.35)
    niche(f,deep,x,.69,2.2,3.36,4.97)
    for(let j=-1;j<=1;j++)f.box(bronze,x+j*1.06,.69,2.22,.085,3.25,.07)
    f.box(ochre,x,3.87,2.25,3.4,.1,.14)
    for(let j=-3;j<=3;j++)f.box(tile,x+j*.53,6.65,2.19,.27,.27,.18,pi/4)
  }
  for(let i=-1.5;i<2;i++) {
    const x=i*4.75
    f.cylinder(ivory,x,.69,2.09,.29,.23,3.22,14)
    f.box(ochre,x,3.87,2.1,.71,.23,.72)
    f.cylinder(ochre,x,7.7,1.83,.32,.52,.58,12)
    f.sphere(steel,x,8.45,1.82,.42,.42,.42,10)
  }
  f.box(ochre,0,7.26,1.06,15.7,.17,2.49)
  f.box(ivory,0,7.46,1.06,15.79,.31,2.6)
  for(let i=-6;i<=6;i++) {
    const x=i*4.75
    niche(f,ivory,x,9.58,.08,1.64,3.2)
    niche(f,glass,x,9.79,.12,1.21,2.78)
    f.box(ochre,x,9.49,.16,1.62,.16,.22)
    for(const j of [-.4,0,.4])panel(f,bronze,x+j,9.8,.156,.05,2.36)
    for(const s of sides) {
      panel(f,tile,x+s*1.08,14.57,.085,2.07,1.84)
      panel(f,ivory,x+s*1.08,14.73,.105,1.81,1.51)
      for(let j=0;j<3;j++) panel(f,ochre,x+s*(.52+j*.49),14.95,.118,.22,.88)
    }
    f.face(tile,[[x-.69,16.47],[x+.69,16.47],[x,14.49]],.16,.16)
    f.face(ochre,[[x-.38,16.42],[x+.38,16.42],[x,15.24]],.33,.06)
    if(Math.abs(i)<2)continue
    niche(f,glass,x,0,.12,2.5,4.1)
    for(let j=-2;j<=2;j++)panel(f,bronze,x+j*.49,.02,.14,.085,3.3)
  }
  for(let i=-6.5;i<7;i++) {
    f.box(ivory,i*4.75,0,.2,.43,17.5,.53)
    f.box(stone,i*4.75,0,.4,.63,1.12,.57)
    f.box(lime,i*4.75,16.71,.2,.66,.8,.7)
  }
  for(const s of sides)lamp(f,s*10.3,9.23)
  // Silhouette at the mapped monument point. No scan or texture of the sculpture.
  k.cylinder(stone,0,0,0,1.88,1.62,.58,18)
  k.sphere(line,0,1.6,0,1.3,1.3,1.3,20)
  const limbs=[[[0,2.7,0],[0,4.05,0]],[[0,4.03,0],[0,3.25,-.92]],
    [[0,4.04,0],[0,5.21,.34]],[[0,5.01,.29],[0,4.91,-.92]],
    [[0,5.01,.29],[0,5.44,1.17]],[[0,5.44,1.17],[0,6.03,1.38]]]
  for(const [i,[a,b]] of limbs.entries())k.beam(line,a,b,i===2?.42:.16)
  k.sphere(line,0,5.5,.36,.19,.24,.19,10)
}
