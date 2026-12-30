// Authored elevations, projected plan geometry from the small ODbL control set.
// Local X is east, Z is south. Tagged heights are reported separately in the receipt.
import { readFileSync } from 'node:fs'
import { project } from '../pipeline/data.mjs'
import { frame, paint, pi, rad } from './tools.mjs'

const load = file => JSON.parse(readFileSync(new URL(file, import.meta.url)))
export const controls = load('../sources/tijuana/extension.geojson')
const byId = new Map(controls.features.map(row => [row.id, row]))
export const way = id => byId.get('w' + id)
export function outline(id, origin) {
  const polygon = way(id).geometry
  if (polygon.type !== 'Polygon') throw Error('Expected a polygon for ' + id)
  const { to } = project(origin)
  return polygon.coordinates[0].slice(0, -1).map(p => {
    const [x, y] = to(p)
    return [x, -y]
  })
}

// Traverse the outside of the footprint so positive local Z always points out.
export function edges(pts) {
  const area = pts.reduce((v, [x,z], i) => {
    const [a,b] = pts[(i + 1) % pts.length]
    return v + x*b - z*a
  }, 0)
  const ring = area > 0 ? pts.toReversed() : pts
  return ring.map(([x,z], i) => {
    const [a,b] = ring[(i + 1) % ring.length]
    const w = Math.hypot(a-x, b-z), angle = Math.atan2(z-b, a-x)
    const cx = (x+a)/2, cz = (z+b)/2
    const nx = Math.sin(angle), nz = Math.cos(angle)
    return { w, x:cx, z:cz, angle, nx, nz, facing:(u,v) => nx*(u-cx)+nz*(v-cz),
      local:k => frame(k, angle, cx, cz) }
  })
}

export function arch(f, material, x, y, z, w, h, d = .13) {
  const r = w/2
  const poly = [[x-r,y], [x+r,y]]
  const n = f.steps(6, 9)
  for (let i=0; i<=n; i++) {
    const a = pi*i/n
    poly.push([x+Math.cos(a)*r, y+h-r+Math.sin(a)*r])
  }
  f.face(material, poly, z, d)
}

// Flush wall finishes do not need five hidden faces. Normal +Z is out of
// the footprint for edges(). Retain the solid profile on freestanding arches.
export function panel(f,m,x,y,z,w,h) {
  f.add(new f.T.PlaneGeometry(w,h),m,[x,y+h/2,z])
}

export function niche(f,m,x,y,z,w,h) {
  const r=w/2, path=new f.T.Shape()
  path.moveTo(x-r,y)
  path.lineTo(x+r,y)
  for(let i=0;i<=12;i++) {
    const a=pi*i/12
    path.lineTo(x+Math.cos(a)*r,y+h-r+Math.sin(a)*r)
  }
  path.closePath()
  f.add(new f.T.ShapeGeometry(path),m,[0,0,z])
}

export function blade(f, m, x, y, z, w, deep, slope) {
  f.add(new f.T.BoxGeometry(w,.11,deep).rotateX(rad(slope)), m, [x,y,z])
}

export function pennants(k, colors, a, b, sag, gap) {
  const n = Math.max(2, Math.round(Math.hypot(a[0]-b[0],a[2]-b[2])/gap))
  const p = t => a.map((x,i) => x+(b[i]-x)*t-(i===1?4*t*(1-t)*sag:0))
  for (let i=0;i<n;i++) {
    const from = p(i/n), to = p((i+1)/n), [x,y,z] = p((i+.5)/n)
    k.beam(colors[0], from, to, .023)
    const angle = Math.atan2(from[2]-to[2], to[0]-from[0])
    const f = frame(k, angle, x, z)
    f.face(colors[1+i%(colors.length-1)], [[-.33,y],[.33,y],[.32,y-.38],[0,y-.5],[-.32,y-.38]], 0,.03)
  }
}

export const palette = paint(
  ['Cantera',0xe7c896], ['Estuco',0xf3e5ca], ['Ventanas',0x315464,.11,.37],
  ['Sombras',0x313436], ['Aluminio',0xc6c4ad,.25], ['Techo',0xe0ddd0],
  ['Ladrillo',0xa84b32], ['Herreria',0x294241,.28], ['Explanada',0xd5bda0],
  ['Agua',0x3d93ad,.15,.22], ['Tela carmin',0xc5324a], ['Tela amarilla',0xf8b82c],
  ['Tela turquesa',0x258e9b], ['Tela magenta',0xbe4167], ['Tela verde',0x548147],
  ['Madera',0x965735], ['Azulejo',0x24568c,.1,.51], ['Mosaico',0x5795bf]
)
