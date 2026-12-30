// The modern business district occupies the earlier arena site.
import { edges, outline, way, panel } from './tijuana-sites.mjs'
import { paint } from './tools.mjs'

const origin = [-117.01845,32.51770]
const [cream,light,podium,frame,slate,green,lime,glass,shutters,ochre,plum,roof] = paint(
  ['Concreto',0xe5d8c4], ['Aluminio',0xdfded3,.18], ['Basamento',0xae9981],
  ['Acero',0x434643,.31], ['Ventanas',0x455e68,.25,.29], ['Cristal verde',0x3d8668,.25,.27],
  ['Cristal claro',0x89b552,.23,.29], ['Vidrio profundo',0x29494d,.2,.27],
  ['Celosia',0xc8a98e], ['Remate',0xce974c], ['Paneles',0x9b6056], ['Azotea',0xcac5b8]
)

const blocks = [
  // OSM way, architectural study, display height only if untagged.
  [997536523,'podium',7.3], [1026869903,'hall',5.7], [1045100686,'hall'],
  [743061710,'hotel',34], [997536519,'office'], [997536520,'green'],
  [997536521,'west'], [997536522,'east'], [1173602709,'south']
]

function fronts(k, e, kind, h, base, floors) {
  const f=e.local(k), w=e.w
  const office=kind==='office'||kind==='green'
  const color=kind==='green'?green:office?slate:kind==='hotel'?plum:kind==='south'?ochre:cream
  if(w<6) return
  const stories=(h-base-1.1)/floors, lower=base+.4
  if(!k.fine) {
    if(w>22){
      f.box(office?frame:cream,-w*.35,lower,.13,office?1.3:2.7,h-base-.8,.3)
      if(kind==='green')f.box(lime,w*.24,lower,.08,3.9,h-base-.8,.22)
    }
    return
  }
  const bays=Math.max(2,Math.round(w/(office?2.2:4.16)))
  for(let r=0;r<floors;r++) {
    const y=lower+stories*r
    if(office) {
      f.box(frame,0,y,.067,w,.2,.15)
      if(kind==='green'&&w>12) {
        for(let i=0;i<bays;i+=3) {
          const key=(i+r*7)%bays
          panel(f,(i+r)%2?lime:glass,w*((key+.5)/bays-.5),y+.23,.074,w/bays-.09,stories-.42)
        }
      }
    } else {
      f.box(light,0,y,.13,w,.27,.4)
      if(w>10 && kind!=='hotel')panel(f,slate,0,y+.36,.113,w-.41,stories-.66)
      if(kind==='hotel'&&w>20) for(let j=0;j<bays;j++)
        panel(f,slate,w*((j+.5)/bays-.5),y+.66,.184,w/bays*.54,stories*.51)
    }
  }
  for(let i=0;i<=bays;i++) {
    if(kind==='hotel'&&i>0&&i<bays) continue
    f.box(office?(i%5===0?frame:light):color,(i/bays-.5)*w,base,.22,
      office?(i%5===0?.28:.072):.45,h-base-.07,office?.24:.47)
  }
  if(office||kind==='south') {
    f.box(color,w*.4,lower,.53,kind==='south'?1.84:.71,h-base-.8,.56)
    f.box(frame,0,h-.96,.09,w,.68,.27)
  }
}

export default function toreo(k) {
  for (const [id,kind,guess] of blocks) {
    const tags = way(id).properties, h=Number(tags.height??guess)
    const plan=outline(id,origin)
    const twin=kind==='west'||kind==='east', base=twin?7.3:0
    const floors=Number(tags['building:levels']??Math.round((h-base)/(twin?3.2:3.67)))
    const low=kind==='podium'||kind==='hall'
    const hue=kind==='green'?green:kind==='office'?slate:kind==='hotel'?plum:low?podium:cream
    k.prism(hue,plan,base,h-base-.25)
    k.prism(roof,plan,h-.25,.25)
    for(const e of edges(plan)) {
      if(low) {
        if(!k.fine||e.w<5)continue
        const f=e.local(k)
        f.box(glass,0,.28,.1,e.w,h-1.2,.21)
        f.box(shutters,0,h-.77,.24,e.w,.67,.5)
        for(let i=.21;i<e.w;i+=3.7)f.box(cream,i-e.w/2,0,.2,.27,h-.73,.43)
      } else fronts(k,e,kind,h,base,floors)
    }
  }
}
