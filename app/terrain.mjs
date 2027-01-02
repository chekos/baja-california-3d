import { BufferAttribute, BufferGeometry } from 'three'

// The DEM is already a rectangular grid. Write its final positions and UVs
// directly, preserving the north-first winding and the interpolation margin.
export function terrainGeometry({hills:{across:n,half},reach},{field}) {
  if(n<2 || field.length!==n*n || !(reach>0) || !(half>=reach)) throw Error('Malla de terreno inválida')
  const side=n-1, step=2*half/side
  const coords=new Float32Array(n*n*3),uv=new Float32Array(n*n*2)
  // Index 65535 is reserved for primitive restart in WebGL.
  const Type=n*n>65535?Uint32Array:Uint16Array, index=new Type(side*side*6)
  let edge=0
  for(let row=0;row<n;row++)for(let col=0;col<n;col++) {
    const i=row*n+col, x=Math.fround(col*step-half), z=Math.fround(row*step-half)
    coords[i*3]=x;coords[i*3+1]=field[i];coords[i*3+2]=z
    uv[i*2]=.5+x/(2*reach);uv[i*2+1]=.5-z/(2*reach)
    if(col<side && row<side) {
      index[edge++]=i;index[edge++]=i+n;index[edge++]=i+1
      index[edge++]=i+n;index[edge++]=i+n+1;index[edge++]=i+1
    }
  }
  const ground=new BufferGeometry()
  ground.setAttribute('position',new BufferAttribute(coords,3))
  ground.setAttribute('uv',new BufferAttribute(uv,2))
  ground.setIndex(new BufferAttribute(index,1))
  ground.computeVertexNormals()
  return ground
}
