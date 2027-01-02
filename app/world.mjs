import {walkingPath} from './walk.mjs'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clamp, mapArtwork, rad } from './map.mjs'
import { treeSymbols } from './trees.mjs'
import { paseo,promenade,breakers } from './paseo.mjs'
import { populate } from './buildings.mjs'
import { flightCamera } from './revu.mjs'
import { terrainGeometry } from './terrain.mjs'

const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const up=new T.Vector3(0,1,0)

function stylize(root) {
  root.traverse(item=>{
    if(!item.isMesh) return
    item.castShadow=item.receiveShadow=true
    const m=item.material
    // Subtle procedural grain, illumination at the footing and a scored plaza.
    // This operates in real meter coordinates and uses no image textures.
    const light=m.name==='Domo'
    const pavement=m.name==='Explanada'
    const brick=m.name==='Ladrillo'
    const finish=light?1:pavement?2:brick?3:0
    m.customProgramCacheKey=()=>String(finish)
    m.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 localPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n localPos=position;')
      shader.fragmentShader=`
        varying vec3 localPos;
        float rand3(vec3 v) {
          vec3 p=fract(v*.1031);
          p+=dot(p,p.yzx+33.33);
          return fract((p.x+p.y)*p.z);
        }
        float grain(vec3 v){
          vec3 a=floor(v), f=fract(v);
          f=f*f*(3.-2.*f);
          return mix(mix(mix(rand3(a),rand3(a+vec3(1,0,0)),f.x),
            mix(rand3(a+vec3(0,1,0)),rand3(a+vec3(1,1,0)),f.x),f.y),
            mix(mix(rand3(a+vec3(0,0,1)),rand3(a+vec3(1,0,1)),f.x),
            mix(rand3(a+vec3(0,1,1)),rand3(a+1.),f.x),f.y),f.z);
        }
        `+shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          diffuseColor.rgb *= .82+.18*smoothstep(0.,4.5,localPos.y);
          #if FINISH == 1
          vec3 p=localPos;
          float stain=.68*grain(p*vec3(.8,.2,.8))+.32*grain(p*3.);
          float speckle=rand3(floor(p*80.))-.5;
          diffuseColor.rgb*=.82+.34*stain+.13*speckle;
          diffuseColor.rgb*=mix(vec3(.66,.48,.41),vec3(1.),smoothstep(.2,11.,p.y));
          #elif FINISH == 2
          vec2 xy=localPos.xz*.69;
          vec2 uv=abs(fract(xy+.5)-.5);
          vec2 falloff=max(fwidth(xy),vec2(.0001));
          vec2 lines=1.-smoothstep(vec2(0.),falloff+.008,uv);
          float mortar=max(lines.x,lines.y);
          diffuseColor.rgb*=.97+rand3(vec3(floor(xy),1.))*.085-.16*mortar;
          #elif FINISH == 3
          vec2 q=vec2(dot(localPos.xz,vec2(.682,.731))/.38,localPos.y/.14);
          q.x+=mod(floor(q.y),2.)*.5;
          float stone=rand3(vec3(floor(q),.1));
          diffuseColor.rgb*=.81+.33*stone;
          diffuseColor.rgb+=.046*(1.-smoothstep(0.,.13,fract(q.y)));
          #endif
        `)
      shader.defines.FINISH=finish
    }
  })
  return root
}

function geometryBytes(scene) {
  const arrays=new Set()
  scene.traverse(node=>{
    if(!node.isMesh) return
    const g=node.geometry
    for(const attr of Object.values(g.attributes)) arrays.add(attr.array.buffer)
    if(g.index) arrays.add(g.index.array.buffer)
    for(const attr of node.userData.alternateColors??[]) arrays.add(attr.array.buffer)
    for(const attr of [node.instanceMatrix,node.instanceColor]) if(attr) arrays.add(attr.array.buffer)
  })
  return Array.from(arrays).reduce((sum,a)=>sum+a.byteLength,0)
}

export function createWorld({canvas,area,map,land,load,report,select,inspect,location,station=()=>0}) {
  const mobile=matchMedia('(max-width: 760px)').matches
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,1,.35,28000)
  renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.7:1.55))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.type=T.PCFShadowMap
  const sun=new T.DirectionalLight(0xffeedb,2.65)
  sun.castShadow=true
  sun.shadow.mapSize.setScalar(mobile?1024:2048)
  sun.shadow.normalBias=.035
  sun.shadow.bias=-.00016
  sun.shadow.radius=2
  const fill=new T.HemisphereLight(0xe3f1ff,0xecd3b2,1.46)
  scene.add(sun,sun.target,fill)
  scene.fog=new T.FogExp2(0xeddcc7,.001)
  const city=new T.Group()
  scene.add(city)
  const controls=new OrbitControls(camera,canvas)
  controls.screenSpacePanning=false
  controls.minDistance=7
  controls.maxDistance=area.reach*7.8
  controls.maxPolarAngle=rad(102)
  controls.minPolarAngle=rad(.01)
  controls.rotateSpeed=.62
  controls.zoomSpeed=.9
  controls.panSpeed=.79
  controls.enableDamping=false
  const loader=new GLTFLoader()
  function siteAt({x,y,z,stop},i,slot=0) {
    const node=new T.Group()
    node.name=stop.id
    node.position.set(x,y+.045,z)
    node.userData.stop=i
    node.userData.slot=slot
    scene.add(node)
    return {x,y,z,stop,node,lods:[],index:i,slot}
  }
  // Independently anchored companions share one item in the city tour.
  const sites=land.anchors.map((a,i)=>[siteAt(a,i),...(a.views??[]).map((v,j)=>siteAt(v,i,j+1))])
  const allSites=sites.flat()
  const here=i=>sites[i][station()]??sites[i][0]
  const textures=[]
  const textureSide=mobile?1536:2048
  function surface(data) {
    if(!textures[+data]) {
      const art=mapArtwork(map,textureSide,{color:data})
      breakers(map,art)
      const texture=new T.CanvasTexture(art)
      texture.colorSpace=T.SRGBColorSpace
      texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4)
      textures[+data]=texture
    }
    return textures[+data]
  }
  const ground=terrainGeometry(map,land)
  const floor=new T.Mesh(ground,new T.MeshLambertMaterial({map:surface(false),alphaTest:.35}))
  floor.receiveShadow=true
  // Discard the 5% resampling margin, including partial cells.
  const patch={value:null},basis={value:new T.Vector3()}
  let detailTile=''
  function textureAt(site,color) {
    const key=site.stop.id+String(color)
    if(key===detailTile)return
    const half=clamp(site.stop.camera[1]*1.54,170,840)
    const art=mapArtwork(map,mobile?1024:1536,{extent:half,center:[site.x,site.z],color})
    breakers(map,art)
    if(patch.value)patch.value.dispose()
    patch.value=new T.CanvasTexture(art)
    patch.value.colorSpace=T.SRGBColorSpace
    patch.value.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4)
    basis.value.set(.5+site.x/(2*map.reach),.5-site.z/(2*map.reach),map.reach/half)
    detailTile=key
  }
  floor.material.onBeforeCompile=shader=>{
    shader.uniforms.uNearMap=patch
    shader.uniforms.uFrame=basis
    shader.fragmentShader='uniform sampler2D uNearMap; uniform vec3 uFrame;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      if(any(lessThan(vMapUv,vec2(0.)))||any(greaterThan(vMapUv,vec2(1.))))discard;
      vec2 insetUv=(vMapUv-uFrame.xy)*uFrame.z;
      float mixLevel=1.-smoothstep(.41,.49,max(abs(insetUv.x),abs(insetUv.y)));
      diffuseColor*=mix(texture2D(map,vMapUv),texture2D(uNearMap,insetUv+.5),mixLevel);
    `)
  }
  const streetTrees={value:false}
  const greenery=treeSymbols(map,land,streetTrees)
  scene.add(greenery)
  scene.add(floor)
  const axis=map.revu?paseo(map.revu,land.height):null
  const route=map.walk?walkingPath(map.walk,land.height):null
  const streets=map.walk?.kind==='streets'
  if(route&&!streets)scene.add(promenade(route))
  let focus=0, mode='tour', colored=false, ready=false, dirty=false, playing=0, fixed=true
  let modelBytes=0
  const ray=new T.Raycaster(),pointer=new T.Vector2()
  const change=()=>{
    if(dirty) return
    dirty=true
    requestAnimationFrame(render)
  }
  function render() {
    dirty=false
    if(canvas.hidden || !canvas.clientWidth || !canvas.clientHeight) return
    const range=camera.position.distanceTo(controls.target)
    camera.near=clamp(range/430,.16,16)
    camera.far=Math.max(area.reach*3+range,10000)
    camera.updateProjectionMatrix()
    const haze=map.sector?Math.min(.000023,.28/range):.000027
    scene.fog.density=haze+.00082/(1+(range/430)**1.35)
    const visible=Math.max(1500,range*2.2)
    streetTrees.value=mode==='calle'||(sites[focus].length>1&&range<30)
    greenery.visible=range<1250
    for(const cluster of greenery.children) {
      const {x,z}=cluster.userData
      cluster.visible=Math.hypot(x-controls.target.x,z-controls.target.z)<Math.max(780,range+600)
    }
    for(const tile of city.children) {
      const sphere=tile.geometry.boundingSphere
      tile.visible=controls.target.distanceTo(sphere.center)-sphere.radius<visible
    }
    renderer.render(scene,camera)
    const point=land.from(controls.target.x,controls.target.z)
    location(point,controls.getAzimuthalAngle(),range)
  }
  let lastShadowMetre=0
  function setSun() {
    const a=mode==='eje'?flightTile??here(focus):here(focus)
    textureAt(a,colored)
    const span=mode==='general'?map.reach:Math.max(52,a.stop.camera[1]*.61)
    if(map.sector) {
      const texel=2*span/sun.shadow.mapSize.x
      sun.shadow.normalBias=Math.min(.32,Math.max(.035,texel*.95))
      sun.shadow.bias=-.00033
      sun.shadow.radius=1.23
    }
    sun.target.position.copy(mode==='paseo'||mode==='eje'?controls.target:a.node.position)
    // Keep light direction constant along La Revu so both sides read as one street.
    // Use the same illustrative morning light for the two entry views.
    const light=area.neighbors?.[a.stop.id]&&mode!=='general'?[1.12,1.23,.79]:[-.7,1.07,1.17]
    sun.position.copy(sun.target.position).add(new T.Vector3(...light).multiplyScalar(span*1.8))
    Object.assign(sun.shadow.camera,{near:1,far:span*5,left:-span,right:span,top:span,bottom:-span})
    sun.shadow.camera.updateProjectionMatrix()
    sun.castShadow=mode!=='general'
    for(const tile of city.children) {
      const s=tile.geometry.boundingSphere
      tile.castShadow=s.center.distanceTo(sun.target.position)<span*1.9+s.radius
    }
    renderer.shadowMap.needsUpdate=true
  }
  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h) return
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.fov=mode==='paseo'||mode==='eje'?(w<h?67:59):(w<h?50:43)
    camera.updateProjectionMatrix()
    if(fixed) navigate(focus,mode,true)
    else change()
  }

  function detail(site,lod,historic=false) {
    if(!site.stop.model) return Promise.resolve()
    const slot=historic?2:lod, id=historic?site.stop.past.id:site.stop.id
    if(!site.lods[slot]) site.lods[slot]=(async()=>{
      const buffer=await load(id+'/lod'+lod+'.glb')
      modelBytes+=buffer.byteLength
      const {scene:mesh}=await loader.parseAsync(buffer,'')
      mesh.name='lod'+slot
      stylize(mesh)
      site.node.add(mesh)
      setLevels()
      return mesh
    })()
    return site.lods[slot]
  }
  function setLevels() {
    for(const site of allSites) {
      const detailed=site.node.getObjectByName('lod1'), low=site.node.getObjectByName('lod0')
      const past=site.node.getObjectByName('lod2'), selected=mode==='eje'?site.index===focus:here(focus)===site&&mode!=='general'
      if(past)past.visible=selected&&mode==='historia'
      const historic=selected&&mode==='historia'
      const alongside=mode!=='general'&&here(focus).stop.detailAlongside===site.stop.id
      if(detailed) detailed.visible=(selected||alongside)&&!historic
      if(low) low.visible=!historic&&!detailed?.visible
    }
    renderer.shadowMap.needsUpdate=true
    change()
  }
  function sample(index,view) {
    const {node,stop:current}=here(index)
    const stop=view==='historia'?current.past:current, street=view==='calle'&&stop.ground
    const [bearing,distance,pitch]=street||stop.camera
    const f=street?stop.groundFocus:stop.focus
    const target=node.position.clone().add(new T.Vector3(...(f??[0,6,0])))
    // A narrow pedestrian corridor cannot safely move the eye sideways on small screens.
    const fit=street?(stop.fixedEye?1:clamp(.96/camera.aspect,1,1.145)):clamp(.99/camera.aspect,.98,1.67)
    const overlaid=canvas.clientHeight<425&&stop.stations
    // Frame both sides of the crossing, including the eaves and the touch controls.
    const halfWidth=(stop.frameWidth??0)/2
    const d=!street&&stop.frameWidth
      ? Math.max(distance,halfWidth/(camera.aspect*Math.tan(rad(camera.fov)/2)))
      : distance*fit*(overlaid?1.26:1)
    const delta=rad(bearing)
    const eye=street?node.position.clone().add(new T.Vector3(Math.sin(delta)*d,pitch,-Math.cos(delta)*d)):
      target.clone().add(new T.Vector3(Math.sin(delta)*Math.cos(rad(pitch)),Math.sin(rad(pitch)),-Math.cos(delta)*Math.cos(rad(pitch))).multiplyScalar(d))
    if(view==='general') {
      target.set(0,land.height(0,0),0)
      const extent=Math.max(1,.99/camera.aspect)
      eye.copy(target).add(new T.Vector3(.22,2.92,2.25).multiplyScalar(map.reach*extent))
      target.z+=.105*map.reach
    }
    if(street&&(streets||stop.fixedEye))eye.y=land.height(eye.x,eye.z)+pitch
    return {target,eye}
  }
  function stopFlight() {
    if(!playing)return
    cancelAnimationFrame(playing)
    playing=0
    report('moving',false)
  }
  function navigate(index,view,now=false) {
    focus=index;mode=view;fixed=true
    const close=here(index).stop.id==='revu-caesars'
    camera.fov=view==='calle'?(close?clamp(53/Math.min(1,camera.aspect),50,75):camera.aspect<1?54:46):(camera.aspect<1?50:43)
    if(streets||here(index).stop.streetFov) {
      const extra=camera.aspect<1.3?6:0
      const compact=canvas.clientHeight<425
      if(view==='calle')camera.fov=Math.min(96,(here(index).stop.streetFov??54)+extra+(compact?9:0))
      else if(view==='tour'&&compact)camera.fov=57
    }
    const stop=here(index).stop
    if(view==='calle'&&stop.frameWidth) {
      const required=2*Math.atan(stop.frameWidth/(2*camera.aspect*stop.ground[1]))
      camera.fov=clamp(T.MathUtils.radToDeg(required),stop.streetFov,112)
    }
    stopFlight()
    setLevels()
    const site=here(index), {target,eye}=sample(index,view)
    const origin=controls.target.clone(),start=camera.position.clone(),jump=origin.distanceTo(target)
    const direct=now||!ready||reduced.matches
    const duration=direct?0:jump>450?1150:650
    const began=performance.now()
    if(view!=='general') {
      report('detail',false,index)
      const loads=[detail(site,1,view==='historia')]
      if(site.stop.detailAlongside)loads.push(detail(allSites.find(s=>s.stop.id===site.stop.detailAlongside),1))
      Promise.all(loads).then(()=>{if(index===focus&&site===here(focus)&&mode===view)report('detail',true,index)})
        .catch(e=>report('warning',e.message,index))
    }
    function step(time) {
      const t=duration?clamp((time-began)/duration,0,1):1
      const u=t*t*(3-2*t)
      camera.position.lerpVectors(start,eye,u)
      controls.target.lerpVectors(origin,target,u)
      if(jump>120) camera.position.y+=Math.sin(u*pi)*Math.min(jump*.34,1800)
      controls.update()
      if(t<1) playing=requestAnimationFrame(step)
      else {playing=0;setSun();change()}
      report('moving',t<1)
    }
    step(began)
  }
  function stroll(m,reverse,index) {
    if(!route)return
    stopFlight()
    const entering=mode!=='paseo'
    if(entering||streets&&focus!==index) {
      focus=streets?index:sites.findIndex(([s])=>s.stop.id==='malecon')
      mode='paseo'
      setLevels()
    }
    fixed=false
    const {eye,look}=route.position(m,reverse)
    camera.fov=camera.aspect<1?67:59
    camera.position.set(...eye)
    controls.target.set(...look)
    controls.update()
    // Cache the shadow map as the visitor moves along the promenade.
    if(entering||Math.abs(m-lastShadowMetre)>48) {
      lastShadowMetre=m
      setSun()
    }
    change()
    return {x:eye[0],z:eye[2]}
  }
  let flightTile=null,flightShadow=null
  function fly(m,reverse) {
    if(!axis)return
    stopFlight()
    const entering=mode!=='eje'||fixed||!flightTile
    mode='eje'
    focus=sites.findIndex(([s])=>s.stop.id==='avenida-revolucion')
    if(entering) {
      setLevels()
      Promise.all(sites[focus].map(s=>detail(s,1)))
        .then(()=>{if(mode==='eje')report('detail',true,focus)})
        .catch(e=>report('warning',e.message,focus))
    }
    fixed=false
    const {eye,look}=flightCamera(axis,m,reverse)
    camera.fov=camera.aspect<1?67:59
    camera.position.set(...eye)
    controls.target.set(...look)
    controls.update()
    // Snap detailed texture windows to 200 m sections only. The actual camera
    // stays on the OSM polyline at every metre, including short connectors.
    const tile=Math.min(axis.max,Math.round(m/200)*200)
    if(entering||flightTile?.tile!==tile) {
      const {x,z}=axis.sample(axis.length*tile/axis.max)
      flightTile={tile,x,z,stop:{id:'eje-'+tile,camera:[0,134,0]}}
      flightShadow=null
    }
    if(!flightShadow||flightShadow.distanceTo(controls.target)>36) {
      setSun()
      flightShadow=controls.target.clone()
    }
    change()
    return {x:eye[0],z:eye[2]}
  }
  function dataView(v) {
    colored=v
    for(const tile of city.children) tile.userData.setColor(v)
    floor.material.map=surface(v)
    textureAt(mode==='eje'&&flightTile?flightTile:here(focus),v)
    change()
  }
  function rotate(a) {
    stopFlight();fixed=false
    const p=camera.position.clone().sub(controls.target)
    p.applyAxisAngle(up,a)
    camera.position.copy(controls.target).add(p)
    controls.update()
  }
  function zoom(factor) {
    stopFlight();fixed=false
    const p=camera.position.clone().sub(controls.target).multiplyScalar(factor)
    camera.position.copy(controls.target).add(p)
    controls.update()
  }
  function pan(dx,dz) {
    stopFlight();fixed=false
    const p=new T.Vector3(dx,0,dz).applyAxisAngle(up,controls.getAzimuthalAngle()).multiplyScalar(controls.getDistance()*.11)
    controls.target.add(p);camera.position.add(p);controls.update()
  }
  function point(x,z) {
    stopFlight();fixed=false
    const v=new T.Vector3(x,land.height(x,z),z)
    camera.position.copy(v).add(new T.Vector3(-85,250,380))
    controls.target.copy(v);controls.update()
  }
  function pick(event) {
    const rect=canvas.getBoundingClientRect()
    pointer.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2)
    ray.setFromCamera(pointer,camera)
    const hits=ray.intersectObjects([...allSites.map(s=>s.node),city,floor])
    for(const hit of hits) {
      if(!hit.object.visible)continue
      let obj=hit.object,site=null,hidden=false
      while(obj) {
        if(!obj.visible)hidden=true
        if(obj.userData.stop!==undefined)site=obj.userData
        obj=obj.parent
      }
      if(hidden)continue
      if(site!==null) {select(site.stop,site.slot);return}
      const row=hit.object.userData.lookup?.(hit.faceIndex)
      const {x,z}=hit.point
      if(row)inspect(row,x,z)
      else if(hit.object===floor)inspect(null,x,z)
      return
    }
  }
  let press
  canvas.addEventListener('pointerdown',e=>{press=e.isPrimary?[e.clientX,e.clientY]:null})
  canvas.addEventListener('pointerup',e=>{
    if(press&&Math.hypot(press[0]-e.clientX,press[1]-e.clientY)<5) pick(e)
    press=null
  })
  controls.addEventListener('start',()=>{stopFlight();fixed=false;report('moving',false)})
  controls.addEventListener('change',()=>{
    if(!fixed) {
      const t=controls.target
      t.x=clamp(t.x,-area.reach,area.reach);t.z=clamp(t.z,-area.reach,area.reach)
      const delta=land.height(t.x,t.z)
      t.y=clamp(t.y,delta-.25,delta+110)
      const p=camera.position
      p.y=Math.max(p.y,land.height(p.x,p.z)+1.6)
    }
    change()
  })
  // After a context loss Three.js uploads the scene again on its own, but shadows are only drawn when asked.
  canvas.addEventListener('webglcontextrestored',()=>{
    renderer.shadowMap.needsUpdate=true
    change()
  })
  const observe=new ResizeObserver(resize)
  const pi=Math.PI
  async function start(index,view,shade) {
    focus=index;mode=view;colored=shade
    textureAt(here(index),shade)
    await Promise.all(allSites.map(s=>detail(s,0)))
    observe.observe(canvas)
    resize()
    if(canvas.hidden) navigate(index,view,true)
    render()
    report('first',performance.now())
    await populate(map,land,city,change)
    dataView(shade);setSun()
    ready=true;change()
    report('ready',performance.now())
  }
  return {start,resize,zoom,pan,point,rotate,north:()=>rotate(-controls.getAzimuthalAngle()),
    navigate,stroll,fly,dataView,draw:change,
    metrics:()=>({geometryBytes:geometryBytes(scene),modelBytes,draws:renderer.info.render.calls,
      triangles:renderer.info.render.triangles,textureCount:renderer.info.memory.textures,
      sceneObjects:renderer.info.memory.geometries,materialPrograms:renderer.info.programs.length,
      backingCanvas:[canvas.width,canvas.height],clip:mode,classified:colored,
      detail:mode==='eje'?sites[focus].every(s=>!s.stop.model||s.node.getObjectByName('lod1')?.visible):here(focus).node.getObjectByName(mode==='historia'?'lod2':'lod1')?.visible??false,
      historic:here(focus).node.getObjectByName('lod2')?.visible??false})}
}
