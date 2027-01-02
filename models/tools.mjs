// Local coordinates for facades, repeated wings and street furniture.
// A positive turn rotates local south (+Z) toward the east (+X).
export const pi = Math.PI
export const rad = deg => deg * pi / 180
export const sides = [-1, 1]

export function paint(...entries) {
  return entries.map(([name, color, metal = 0, rough = .8], i) => [name, color, metal, rough, i + 1])
}

export function frame(k, turn = 0, x = 0, z = 0, base = 0) {
  const c = Math.cos(turn), s = Math.sin(turn)
  const pos = (u, v) => [x + c*u + s*v, z + c*v - s*u]
  const at = ([u, y, v]) => {
    const [a,b] = pos(u,v)
    return [a,y + base,b]
  }
  const add = (g,m,p=[0,0,0],t=0) => k.add(g,m,at(p),turn+t)
  const { T, steps } = k
  return {
    ...k, at, pos, add,
    box(m,u,y,v,w,h,d,t=0) { k.box(m,...at([u,y,v]),w,h,d,turn+t) },
    cylinder(m,u,y,v,r,r2,h,n,t=0) { k.cylinder(m,...at([u,y,v]),r,r2,h,n,turn+t) },
    ring(m,u,y,v,r,b,start=0,arc=pi*2,n) { k.ring(m,...at([u,y,v]),r,b,start+turn,arc,n) },
    sphere(m,u,y,v,...args) { k.sphere(m,...at([u,y,v]),...args) },
    beam(m,a,b,...args) { k.beam(m,at(a),at(b),...args) },
    prism(m,poly,y,h) { k.prism(m,poly.map(p=>pos(...p)),y+base,h) },
    // Profile in XY facing the viewer, extruded back to front. Supports arch openings.
    face(m,xy,back,depth) {
      const shape = new T.Shape(xy.map(([x,y])=>new T.Vector2(x,y)))
      add(new T.ExtrudeGeometry(shape, { depth, bevelEnabled:false }),m,[0,0,back])
    },
    // Annular sector around Y. Bearing is measured from local +Z towards +X.
    arc(m,inner,outer,y,h,a,b,n=steps(10,24)) {
      const path = []
      for (const radius of [outer,inner]) {
        for (let i=0;i<=n;i++) {
          const angle = radius === outer ? a+(b-a)*i/n : b+(a-b)*i/n
          path.push(pos(Math.sin(angle)*radius,Math.cos(angle)*radius))
        }
      }
      k.prism(m,path,base+y,h)
    }
  }
}

// Stair rises toward -Z. Use the exact landing height at both levels of detail.
export function steps(k,mat,x,y,z,width,rise,run,n) {
  for (let i=0;i<n;i++) k.box(mat,x,y,z-run*(i+.5)/n,width,rise*(i+1)/n,run/n+.005)
}

export function pane(k, glass, trim, x, y, z, w, h, cols=1, rows=1, depth=.12) {
  k.box(glass,x,y,z,w,h,depth)
  if (!k.fine) return
  for (let i=0;i<=cols;i++) k.box(trim,x+w*(i/cols-.5),y,z+depth/2,.075,h,.09)
  for (let i=0;i<=rows;i++) k.box(trim,x,y+h*i/rows,z+depth/2,w,.075,.09)
}
