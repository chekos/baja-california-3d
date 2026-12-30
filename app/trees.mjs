import { Color, CylinderGeometry, Group, IcosahedronGeometry, InstancedMesh, MeshLambertMaterial, Object3D } from 'three'

// A conventional tree symbol at each natural=tree node. Only an explicit
// genus/family or leaf-type tag earns the radial palm symbol.
export function treeSymbols(map,land,street={value:false}) {
  const group=new Group(),points=map.trees??[]
  if(!points.length)return group
  const clusters=new Map()
  for(const row of points) {
    const key=Math.floor(row[1]/840)+'/'+Math.floor(row[2]/840)
    if(!clusters.has(key))clusters.set(key,[])
    clusters.get(key).push(row)
  }
  for(const [key,cluster] of clusters) {
    const [i,j]=key.split('/').map(Number)
    const piece=new Group()
    piece.userData.x=(i+.5)*420;piece.userData.z=-(j+.5)*420
    fill(piece,cluster,land,street)
    group.add(piece)
  }
  return group
}
// A nearby tree glyph can completely cover the object a visitor is viewing.
// Fade just the symbols close to the optical axis in a street view. The OSM
// coordinates, 2D glyphs, ordinary obliques and shadows remain unchanged.
function foreground(material,street) {
  material.customProgramCacheKey=()=> 'treeSightline'
  material.onBeforeCompile=shader=>{
    shader.uniforms.streetView=street
    shader.vertexShader='uniform bool streetView; varying float treeVisibility;\n'+
      shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        treeVisibility=1.;
        if (streetView) {
          vec3 p=(modelViewMatrix*instanceMatrix[3]).xyz;
          float depth=max(0.,-p.z);
          float edge=3.4+.055*depth;
          treeVisibility=max(smoothstep(18.,25.,depth),smoothstep(edge,edge+2.2,length(p.xy)));
        }
      `)
    shader.fragmentShader='varying float treeVisibility;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
      #include <clipping_planes_fragment>
      if (treeVisibility<1.) {
        float d=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
        if(treeVisibility<=d)discard;
      }
    `)
  }
}

function fill(group,points,land,street) {
  const trunks=new InstancedMesh(new CylinderGeometry(.145,.21,5.1,5),new MeshLambertMaterial({color:0x796252}),points.length)
  const palms=points.filter(x=>x[3]).length
  const crowns=new InstancedMesh(new IcosahedronGeometry(1,0),new MeshLambertMaterial({color:0xffffff}),points.length-palms+palms*7)
  const tones=[0x667b54,0x687d57,0x567b55,0x77835a,0x536e4a].map(c=>new Color(c))
  const o=new Object3D()
  let j=0
  for(const [i,[id,u,v,palm]] of points.entries()) {
    const x=u*.5,z=-v*.5,y=land.height(x,z)
    o.position.set(x,y+2.33,z)
    o.rotation.set(0,id%23,0)
    o.scale.setScalar(1)
    o.updateMatrix()
    trunks.setMatrixAt(i,o.matrix)
    for(let w=0;w<(palm?7:1);w++) {
      const d=w*Math.PI*2/7
      o.position.set(x,y+4.97,z)
      o.rotation.set(0,palm?d:id%31,0)
      if(palm) {
        o.translateZ(1.13)
        o.scale.set(.64,.43,1.65)
      } else o.scale.set(2,2.6,1.97)
      o.updateMatrix()
      crowns.setMatrixAt(j,o.matrix)
      crowns.setColorAt(j++,tones[id%tones.length])
    }
  }
  for(const mesh of [trunks,crowns]) {
    foreground(mesh.material,street)
    mesh.castShadow=mesh.receiveShadow=true
    group.add(mesh)
  }
  return group
}
