import {paseo} from './paseo.mjs'
import {clamp} from './map.mjs'

// Reuse the same interpolator as the coastal walk. A mapped street follows the
// terrain directly and has no illustrative deck or edge height correction.
export function walkingPath(walk,height) {
  const route=paseo(walk,height)
  if(walk.kind!=='streets')return route
  const {sample,length,max}=route
  function position(m,reverse=false) {
    const d=clamp(m,0,max)*length/max,dir=reverse?-1:1
    const here=sample(d),ahead=sample(d+dir*13),behind=sample(d-dir*7)
    // Switch to the incoming tangent where the street turns back on itself.
    const forward=Math.hypot(ahead.x-here.x,ahead.z-here.z)>.25
    const x=forward?ahead.x:here.x*2-behind.x,z=forward?ahead.z:here.z*2-behind.z
    return {eye:[here.x,height(here.x,here.z)+1.7,here.z],
      look:[x,height(x,z)+2.21,z],progress:d/length}
  }
  return {...route,position}
}
