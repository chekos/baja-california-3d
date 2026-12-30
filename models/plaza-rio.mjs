import { niche, edges, outline, palette, panel, way } from './tijuana-sites.mjs'
import { frame } from './tools.mjs'

const origin = [-117.0194981,32.52785]
const [stone,stucco,glass,shadow,metal,roof,brick,dark,paving,water,,,,,,wood] = palette
const structures = [32612496,415355075,473944920,473944921,473944922,473944923,473944924,473944925,
  474945091,474947810,546456746,960718952]
const department = 473944925
const fountain = [-73.2,-92]

function arcade(k, edge, height, entry) {
  const f = edge.local(k), w = edge.w
  if(!k.fine) {
    if(entry) {
      f.box(glass,0,.1,.12,w*.88,3.15,.32)
      f.box(roof,0,height-.41,1.24,w,.44,2.48)
    }
    return
  }
  panel(f,stone,0,.17,.12,w,.91)
  f.box(stucco,0,height-.85,.28,w,.57,.81)
  const canopy = entry?2.48:.59
  f.box(roof,0,height-.41,canopy/2,w,.44,canopy)
  const n = Math.max(1, Math.round(w/(entry?7.6:13.6))), span = w/n
  if(!entry && w<22) return
  for(let i=0;i<n;i++) {
    const x = span*(i+.5-n/2)
    const width = Math.min(5.4,span*.78)
    if (height>7.5 && (entry || w>35)) {
      const a = Math.min(height-1.28,8.25)
      niche(f,stone,x,.16,.16,width,a)
      if(entry)niche(f,stucco,x,.2,.32,width-.57,a-.41)
      panel(f,brick,x-span*.5+.21,.13,.39,.36,a-.3)
    }
    if (entry) {
      panel(f,glass,x,.1,.51,width-.29,3.33)
      f.box(metal,x,3.42,.55,width,.13,.32)
      for(const j of [-1,0,1])panel(f,metal,x+j*width*.286,.09,.59,.08,3.34)
      f.box(stone,x-span*.5+.27,0,canopy-.28,.54,height-.4,.52)
      f.box(wood,x,3.86,1.16,span,.23,1.65)
    }
  }
}

function parking(k, poly, h) {
  k.prism(shadow,poly,0,h)
  k.prism(roof,poly,h,.19)
  for (const edge of edges(poly)) {
    if(edge.w<k.steps(17,3.7))continue
    const f = edge.local(k)
    for(const y of [h*.5,h])f.box(stucco,0,y-.12,.06,edge.w,.51,.31)
    if(k.fine)for(let j=1;j<edge.w/7;j++)f.box(stone,j*7-edge.w*.5,0,.19,.37,h,.3)
  }
}

function plaza(k) {
  for(const id of structures) {
    const poly = outline(id,origin)
    const tags = way(id).properties
    const levels = Number(tags['building:levels'] ?? 1)
    if(tags.building === 'parking') {
      parking(k,poly,levels*3.22)
      continue
    }
    const h = levels*4.53
    k.prism(id===department?stone:stucco,poly,0,h)
    k.prism(roof,poly,h,.31)
    for(const side of edges(poly)) {
      if(side.w<7)continue
      const inside = Math.abs(side.x*.606 - side.z*.795 - 26)<32 || side.facing(...fountain)>0 && Math.hypot(side.x+73,side.z+92)<61
      if(k.fine || inside || side.w>=39) arcade(k,side,h,inside && side.w<82)
    }
  }
  // Keep the plaza between blocks open. The fountain is a mapped basin, not a jet simulation.
  const [x,z] = fountain
  const f = frame(k,0,x,z)
  k.prism(paving,outline(546456744,origin),0,.21)
  f.cylinder(stone,0,.2,0,6.9,6.9,.42)
  f.cylinder(water,0,.62,0,6.36,6.36,.07)
  f.ring(stucco,0,.62,0,6.65,.27)
  if(k.fine) {
    // Only the basin perimeter is mapped. Radial seams suggest construction without sign artwork.
    for(let i=0;i<32;i++) {
      const angle = i*Math.PI/16
      f.box(stone,Math.sin(angle)*6.65,.87,Math.cos(angle)*6.65,.056,.018,.34,angle)
    }
  }
}

export default plaza
