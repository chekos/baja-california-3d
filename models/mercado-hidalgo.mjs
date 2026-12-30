import { arch, panel, edges, outline, palette, pennants } from './tijuana-sites.mjs'
import { frame, rad } from './tools.mjs'

const [stone,stucco,glass,shadow,metal,roof,brick,green,paving,,red,gold,cyan,magenta,leaf,wood,blue,sky] = palette
const colors = [red, gold, cyan, magenta, leaf]
const wings = [475552614,475552615,475552616,475552617]
const origin = [-117.0254978, 32.5276237]

function stall(f, span, seed) {
  const tint = colors[seed%5], stripe = colors[(seed+2)%5]
  panel(f,tint,0,3.02,.43,span-.04,1.1)
  if (!f.fine) return
  // Blank color bands and cloth, no reproduced commercial lettering or images.
  f.box(wood,0,.12,.39,span*.78,.78,.83)
  const pieces = Math.max(5,Math.round(span/.67))
  for (let i=0;i<pieces;i++) {
    const x = span*((i+.5)/pieces-.5)
    const m = i%3===0 ? stripe : tint
    // One fabric strip, visible above and below, and a hanging valance.
    for(const sign of [-1,1])f.add(new f.T.PlaneGeometry(span/pieces,1.77)
      .rotateX(sign*Math.PI/2+rad(15)),m,[x,2.79,.87])
    panel(f,m,x,2.32,1.725,span/pieces,.27)
  }
  for (let i=-1;i<=1;i++) {
    const x=i*span*.24
    f.box(wood,x,.89,.5,span*.223,.2,.77)
    f.box(colors[(seed+2+i)%5],x,1.06,.5,span*.2,.12,.6)
    panel(f,stone,x,.19,.835,span*.18,.59)
  }
  f.box(stucco,0,4.16,.17,span,.18,.18)
  f.box(green,0,4.72,.17,span,.085,.1)
  f.box(wood,span*.44,4.3,.16,.09,2.41,.11)
}

function market(k) {
  const court = outline(1020650489,origin)
  k.prism(paving,court,0,.07)
  for (const [i,id] of wings.entries()) {
    const ring = outline(id,origin)
    const cover = i===0 || i===2 ? green : metal
    k.prism(stone,ring,0,7.35)
    k.prism(cover,ring,7.35,.36)
    for (const e of edges(ring)) {
      const f = e.local(k)
      if(e.w<4) continue
      f.box(cover,0,7.19,.28,e.w,.31,.89)
      if(e.facing(0,0)<2||e.w<8) {
        if(k.fine) {
          f.box(brick,0,.1,.04,e.w,1.12,.1)
          panel(f,glass,0,4.8,.16,e.w*.88,1.7)
          for(let j=0;j<e.w/4;j++)f.box(stucco,-e.w/2+j*4,1.22,.21,.44,5.89,.53)
        }
        continue
      }
      panel(f,shadow,0,.02,.11,e.w,6.97)
      const n = Math.round(e.w/5.6), span = e.w/n
      if(!k.fine) {
        f.box(colors[(i+1)%5],0,2.69,.48,e.w,1.76,1.04)
        for(let j=0;j<n;j+=2) f.box(colors[(i+j)%5],span*(j+.5-n/2),2.52,.53,span,1.6,1.16)
        continue
      }
      for(let j=0;j<n;j++) {
        const pos = f.pos(span*(j+.5-n/2),0)
        const b = frame(k,e.angle,...pos)
        b.box(stucco,-span/2+.11,0,.13,.27,7.18,.38)
        stall(b,span,2*i+j)
      }
    }
  }

  // The courtyard unit nearest the mapped toilets supports the chapel study.
  // The chapel footprint, number of steps, dome profile and colors are approximations.
  k.prism(stucco,outline(545612517,origin),0,3.4)
  k.prism(roof,outline(545612517,origin),3.4,.22)
  k.prism(stucco,outline(547778839,origin),0,3.85)
  k.prism(paving,outline(547778839,origin),3.85,.24)
  const p = frame(k,rad(-48),16,13)
  p.box(stucco,0,4.08,0,7.8,4.16,8.1)
  p.box(brick,0,8.24,0,8.25,.27,8.54)
  p.cylinder(stone,0,8.51,0,3,3,.71)
  p.sphere(blue,0,9.21,0,3.08,2.66,3.08,p.steps(12,32),0,Math.PI/2)
  p.cylinder(stone,0,11.76,0,.57,.57,.88,8)
  p.sphere(sky,0,12.59,0,.57,.41,.57,10)
  p.box(wood,0,12.86,0,.102,1.14,.12)
  p.box(wood,0,13.55,0,.89,.1,.12)
  arch(p,stone,0,4.09,4.06,3.6,3.95)
  arch(p,wood,0,4.09,4.21,2.8,3.52)
  if(k.fine) {
    for(const x of [-3,3]) {
      arch(p,blue,x,5.35,4.07,.96,1.84)
      p.box(brick,x,5.24,4.21,1.2,.17,.25)
    }
    for(let i=0;i<19;i++) p.box(stone,0,.08,11.01-i*.34,3.1,(i+1)*4/19,.35)
    for(const x of [-1.57,1.57]) {
      p.beam(green,[x,1,11.2],[x,4.94,4.9],.072)
      for(let i=0;i<=6;i++)p.box(green,x,.08+i*.64,11.1-i*1.04,.09,1.12,.09)
    }
    pennants(k,[wood,...colors],[-45,6,-7],[2,6,-31],1.51,1.14)
    pennants(k,[wood,...colors],[-24,6,22],[3,6,-31],1.75,1.1)
  } else p.box(stone,0,.08,7.41,3.07,1.82,5.5)
}

export default market
