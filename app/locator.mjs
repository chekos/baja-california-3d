import { clamp, mapArtwork } from './map.mjs'

// Both the marker and the north-up map use this one translation and scale.
// At the edge of a rectangular crop, pan the map just enough to fit the dot.
export function locatorFrame({x,z},reach,width=300,height=200) {
  const side=width-14, scale=side/(2*reach), margin=18
  const u=x*scale, v=z*scale
  const cx=clamp(width/2,margin-u,width-margin-u)
  const cy=clamp(height/2,margin-v,height-margin-v)
  return {side,left:cx-side/2,top:cy-side/2,x:cx+u,y:cy+v}
}

export function makeLocator(canvas,map) {
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  let artwork
  return anchor=>{
    // 62–141 CSS px. Keep streets, coast, ground features and regional relief.
    // The full 2D map renders all buildings and trees on demand.
    artwork??=mapArtwork({...map,buildings:[],trees:[]},768,{flat:true})
    const {left,top,side,x,y}=locatorFrame(anchor,map.reach,canvas.width,canvas.height)
    ctx.fillStyle='#ccd4cc'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(artwork,left,top,side,side)
    ctx.fillStyle='#aa3e24';ctx.strokeStyle='white';ctx.lineWidth=4
    ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fill();ctx.stroke()
  }
}
