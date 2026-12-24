import * as T from 'three/webgpu'
import {attribute,frontFacing,normalGeometry,positionLocal,mix,texture,positionWorld,cameraViewMatrix,cameraPosition,uniform,
  dot,vec2,vec3,vec4,float,fwidth,smoothstep as fadeBetween,cos,sin,normalize,reflect} from 'three/tsl'
import {plantCatalog,hedgeProfiles,createBiome,createVineyard,windowBoxLayout,createWallPlant,createPlantGeometry,getPlantMap,random} from 'weedsjs'

import {gardenLeafTint,produceFinish,attachStorageDetail,climberTint} from '../src/tissue.js'
import {buildGarden,gardenViews} from './garden.js'
import {buildHarvest,harvestSites} from './harvest.js'
import {buildWoodland,woodlandViews} from './primeval.js'
import {buildLagoon,lagoon,reef,coralGarden} from './lagoon.js'

export const habitats={
  pasture:{title:'Sheep pasture',species:['whiteClover','daisy','plantain','dandelion'],
    target:[.12,.047,-.08],eye:[.36,.293,.73],range:6,shadow:1.55,age:.577,seed:331},
  path:{title:'Path edge',species:['plantain','whiteClover','dandelion','daisy'],
    target:[-.36,.048,-.12],eye:[-.78,.51,1.22],range:7,shadow:2.1,age:.51,seed:428},
  gateway:{title:'Old gateway',species:['ivy','virginiaCreeper','houseVine','stonecrop','wallFern'],
    target:[-.08,1.69,0],eye:[.91,1.86,5.47],range:16,shadow:4.7,age:.81,seed:278},
  verge:{title:'Vineyard verge',species:['wildCarrot','chicory','bugloss','mullein','yarrow'],
    target:[-.06,.72,0],eye:[.66,1.08,2.52],range:10.4,shadow:4.3,age:.48,seed:71},
  woodland:{title:'Woodland edge',species:['woodFern','yarrow'],
    target:[-.2,.37,0],eye:[.32,.89,2.25],range:9.6,shadow:3.2,age:.39,seed:409},
  wetland:{title:'Pond margin',species:['sedge','rush','cattail','yellowIris'],
    target:[.2,.72,0],eye:[-2.37,1.21,2.74],range:12,shadow:5.2,age:.569,seed:371},
  hayfield:{title:'Hay meadow',species:['greatBurnet','brownKnapweed','redClover','oxeyeDaisy'],
    target:[-.14,.493,-.25],eye:[.41,.899,2.38],range:15,shadow:4.7,age:.56,seed:253,wide:9.6},
  vineFloor:{title:'Spring vineyard',species:['grapeHyacinth','vineyard','stakeVine'],
    target:[.01,.094,-.19],eye:[-.25,.37,1.08],range:10.4,shadow:3.3,age:.48,seed:97,season:'spring',wide:4.1},
  windowBox:{title:'Window box',species:['trailingPelargonium','uprightGeranium','nasturtium'],
    target:[0,.015,.12],eye:[.39,.38,2.38],range:8,shadow:1.55,age:.52,seed:41},
  cottage:{title:'Kitchen garden',species:['lavender','calendula','dahlia','shrubRose','redCurrant'],
    target:[-.99,.453,-.46],eye:[-2.21,1.24,2.38],range:16,shadow:4.63,age:.615,seed:207,wide:10.1},
  backwater:{title:'Still water',species:['meadowsweet','purpleLoosestrife','duckweed','sedge'],
    target:[-.23,.584,.01],eye:[-2.91,1.58,2.56],range:14,shadow:4.9,age:.53,seed:285,wide:9.4},
  pond:{title:'Water lilies',species:['whiteWaterLily','yellowPondLily','frogbit','pondweed'],
    target:[-2.015,.027,.521],eye:[-2.573,1.308,1.955],range:12.4,shadow:3.6,age:.548,seed:288,wide:6.7},
  shallows:{title:'Shallow water',species:['floweringRush','arrowhead','marshMarigold','waterCrowfoot'],
    target:[.033,.419,.03],eye:[-2.186,1.649,1.945],range:12.4,shadow:3.6,age:.548,seed:288,wide:6.7},
  lagoon,reef,coralGarden,
  formal:{title:'Formal garden',species:['boxHedge','yewHedge','climbingRose'],
    ...gardenViews.garden,range:25,shadow:5.52,age:.483,seed:713},
  primeval:{title:'Primeval woodland',species:['ostrichFern','bracken','royalFern','butterbur','giantHorsetail','hartsTongue'],
    ...woodlandViews.trail,views:woodlandViews,range:21,shadow:7.7,age:.386,seed:615},
  ...harvestSites,
  springWood:{title:'Spring woodland',species:['wildGarlic','woodAnemone','fiddlehead','woodFern'],
    target:[-.19,.18,-.19],eye:[.51,.79,1.27],range:10.6,shadow:2.95,age:.52,seed:193,season:'spring',wide:5.8},
  winterEdge:{title:'Winter margin',species:['teasel','thistle','dryStems'],
    target:[.15,.67,-.19],eye:[-.53,1.15,3.2],range:16,shadow:4.67,age:.92,seed:101,season:'winter',wide:9.6}
}
export const housePath=()=>[[-1.16,0],[-1.18,1.63],[-1.05,2.29],[-.66,2.68],[.02,2.85],[.82,2.74],[1.44,2.42],[2.12,2.74]]

const {smoothstep}=T.MathUtils
const rim=(x,z)=>x+.19*Math.sin(z*1.83)+.115*Math.sin(z*3.47+.4)
const track=(x,z)=>Math.abs(x-.21*Math.sin(z*1.27)-.26)-.55
const height=(x,z)=>Math.sin(x*3.7+.61*z)*.006+Math.cos(1.61*z-1.6*x)*.012
const hue=n=>new T.Color(n)

const isPond=name=>name==='pond'||name==='shallows'
function relief(name){
  if(isPond(name))return (x,z)=>{
    const bank=rim(x,z)
    return -.016+(bank<0?bank*.51:.106*Math.tanh(bank*2.7)+height(x,z)*smoothstep(bank,0,.4))
  }
  if(name==='gateway')return ()=>-.012
  if(name==='vineFloor'||name==='cottage'||name==='springWood')return (x,z)=>height(x,z)*.51
  if(name==='wetland'||name==='backwater')return (x,z)=>.074*Math.tanh(rim(x,z)*3.76)+height(x,z)
  if(name==='path')return (x,z)=>height(x,z)*.62+.016*smoothstep(track(x,z),-.06,.21)
  const low=name==='pasture'
  return (x,z)=>height(x,z)*(low?.48:2.18)+
    (low?.042:.21)*Math.sin(.86*x+.45*z)*Math.sin(.26*z-.67*x)
}

function grainMap(seed,span){
  const n=192,bytes=new Uint8Array(n*n*4),rng=random(seed)
  for(let i=0;i<bytes.length;i+=4){
    const c=166+Math.floor((rng()+rng()-.75)*46)
    bytes[i]=bytes[i+1]=bytes[i+2]=c;bytes[i+3]=255
  }
  const map=new T.DataTexture(bytes,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(span,span)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

// These surfaces only receive plants. The library never creates terrain.
function land(name,group,field,heightAt,span,assets){
  const marsh=name==='backwater'||isPond(name)
  const grid=marsh?242:174
  const geo=new T.PlaneGeometry(span,span,grid,grid).rotateX(-Math.PI/2)
  const p=geo.attributes.position,soil=new T.BufferAttribute(new Float32Array(p.count*4),4)
  const loam=hue(0x665131),moss=hue(0x52632b)
  const brown=hue(0x93724b),ocher=hue(0xb4986a),dark=hue(0x564028),frost=hue(0xd5d3c3),c=new T.Color()
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),mask=field.sample(x,z)
    p.setY(i,heightAt(x,z))
    const fold=.5+.3*Math.sin(12*x+3*z)+.2*Math.sin(19*z-7*x)
    const lane=track(x,z)
    let factor=(name==='pasture'?.035:.22)*(1-mask.grass)
    c.copy(brown).lerp(ocher,.67*fold)
    if(name==='path'){
      factor=1-smoothstep(lane+fold*.038,-.051,.15)
      c.lerp(ocher,.55).multiplyScalar(.93+.084*Math.sin(34*lane+fold))
    }
    if(name==='gateway')factor=.42
    if(name==='vineFloor')factor=Math.max(.09,mask.soil*.97)
    if(name==='cottage'){
      const edge=bedEdge(x,z)
      const inBed=smoothstep(Math.min(edge,1.94-edge,gardenPath(x,z))+.035*fold,-.03,.04)
      c.lerp(dark,inBed*.89).lerp(ocher,(1-inBed)*.75)
      c.lerp(loam,.37*inBed).multiplyScalar(.92+.17*fold)
      factor=.995
    }
    if(name==='winterEdge'){
      c.lerp(frost,.54+.33*Math.sin(x*2.7+.93*Math.sin(z*1.6))*Math.sin(z*2.21))
      factor=.81
    }
    if(name==='wetland'||marsh){
      c.lerp(dark,.47)
      factor=Math.max(factor,1-smoothstep(rim(x,z),-.18,1.11))
    }
    if(marsh){
      c.lerp(loam,.71).lerp(moss,smoothstep(rim(x,z),.01,.26)*(.37+.39*fold))
      factor=Math.max(factor,1-smoothstep(rim(x,z),-.06,.24))
    }
    if(name==='woodland'||name==='springWood'){
      factor=.81-.2*mask.grass;c.lerp(dark,.85)
      if(name==='springWood')c.lerp(moss,.34+.41*fold).multiplyScalar(.73)
    }
    soil.setXYZW(i,c.r,c.g,c.b,factor)
  }
  geo.setAttribute('soil',soil)
  geo.computeVertexNormals()
  const mat=new T.MeshStandardNodeMaterial({roughness:1})
  const ground=attribute('soil','vec4')
  let tint=ground.xyz
  if(marsh||['cottage','springWood','vineFloor','winterEdge'].includes(name)){
    const map=grainMap(591,1)
    assets.push(map)
    const fine=texture(map,positionLocal.xz.mul(.59)).r
    const coarse=texture(map,positionLocal.xz.mul(.054)).r
    tint=tint.mul(fine.mul(1.37).add(coarse.mul(.95)).sub(.64).clamp(.55,1.32))
  }
  mat.colorNode=mix(field.groundColorNode(positionLocal.xz),tint,ground.w)
  const mesh=new T.Mesh(geo,mat)
  mesh.receiveShadow=true
  group.add(mesh)
  assets.push(geo,mat)
}

// A normal-only surface keeps the waterline in sync with floating leaves.
// No scene capture or extra rendering pass. Fade subpixel ripple bands.
function pondSurface(group,assets){
  const geo=new T.PlaneGeometry(16,25).rotateX(-Math.PI/2)
  const mat=new T.MeshStandardNodeMaterial({roughness:.36})
  const time=uniform(0),breeze=uniform(.47)
  const p=positionWorld.xz
  const bend=sin(p.x.mul(4.1).add(p.y.mul(2.3)).sub(time.mul(.47)))
  const wake=sin(p.y.mul(6.7).sub(p.x.mul(3.2)).add(time.mul(.71)))
  const sample=p.add(vec2(wake,bend).mul(.049))
  const ripple=(x,z,speed,steepness)=>{
    const phase=dot(sample,vec2(x,z)).add(time.mul(speed))
    const fade=float(1).sub(fadeBetween(.57,2.52,fwidth(phase)))
    return vec2(x,z).mul(steepness/Math.hypot(x,z)).mul(cos(phase)).mul(fade)
  }
  const slope=ripple(5.2,12.7,.91,.025).add(ripple(-8.1,24.3,1.22,.019))
    .add(ripple(2.4,47,-1.47,.027)).add(ripple(21.3,68.1,2.12,.024))
    .mul(breeze.mul(.77).add(.54)).mul(wake.mul(.21).add(bend.mul(.18)).add(1))
  const n=normalize(vec3(slope.x,1,slope.y))
  mat.normalNode=cameraViewMatrix.mul(vec4(n,0)).xyz
  const eye=normalize(cameraPosition.sub(positionWorld))
  const reflection=reflect(eye.negate(),n)
  const fresnel=float(1).sub(dot(eye,n).saturate()).pow(5).mul(.9796).add(.0204)
  const shore=p.x.add(sin(p.y.mul(1.83)).mul(.19)).add(sin(p.y.mul(3.47).add(.4)).mul(.115))
  const shade=fadeBetween(-1.3,-.08,shore)
  const body=mix(vec3(.006,.039,.042),vec3(.055,.078,.028),shade)
  const sky=mix(vec3(.59,.83,.97),vec3(.2,.48,.78),fadeBetween(.15,.83,reflection.y))
  const bank=fadeBetween(-.37,.37,shore.add(reflection.x.mul(.81)).sub(reflection.y.mul(.54)))
  mat.colorNode=mix(body,mix(sky,vec3(.078,.149,.061),bank),fresnel)
  const mesh=new T.Mesh(geo,mat)
  mesh.position.set(-6.4,-.016,0)
  mesh.receiveShadow=true;group.add(mesh);assets.push(geo,mat)
  return (t,w)=>{time.value=t;breeze.value=w}
}

function water(group,assets){
  const geo=new T.PlaneGeometry(16,25,32,158).rotateX(-Math.PI/2)
  const p=geo.attributes.position,c=new T.BufferAttribute(new Float32Array(p.count*3),3)
  const col=new T.Color(),far=hue(0x416962),near=hue(0x8db0a1),sun=hue(0xe4c984)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)-6.4,z=p.getZ(i)
    p.setX(i,x)
    const wave=Math.cos(z*16+x*2.83)+.46*Math.sin(z*7.2-x*3.65)
    const edge=smoothstep(rim(x,z),-1.46,0)
    p.setY(i,-.016+.00173*wave)
    col.copy(near).lerp(far,edge*.65+.26).lerp(sun,Math.max(0,wave-1.12)*.36)
    c.setXYZ(i,col.r,col.g,col.b)
  }
  geo.setAttribute('color',c);geo.computeVertexNormals()
  const mat=new T.MeshStandardMaterial({roughness:.43,vertexColors:true})
  const plane=new T.Mesh(geo,mat)
  plane.receiveShadow=true;group.add(plane);assets.push(geo,mat)
}

function stones(){
  const c=document.createElement('canvas'),ctx=c.getContext('2d')
  c.width=1536;c.height=912
  const rng=random(129),pitch=48
  ctx.fillStyle='#ae9b81'
  ctx.fillRect(0,0,c.width,c.height)
  for(let y=0;y<c.height;y+=pitch){
    let x=-Math.floor(rng()*111)
    while(x<c.width){
      const w=60+Math.floor(rng()*101),v=Math.floor(rng()*25-12)-(y>745?16:0)
      ctx.fillStyle='rgb('+(197+v)+','+(174+v)+','+(139+v)+')'
      ctx.beginPath();ctx.roundRect(x+1,y+1,w-2,pitch-2,[3,2,3,2]);ctx.fill()
      ctx.fillStyle='#ffedcd5c'
      ctx.fillRect(x+4,y+2,w-8,1.35)
      ctx.fillStyle='#61412855';ctx.fillRect(x+3,y+pitch-2,w-6,1.8)
      x+=w
    }
  }
  const data=ctx.getImageData(0,0,c.width,c.height)
  for(let i=0;i<data.data.length;i+=4){
    const x=(i/4)%c.width,y=Math.floor(i/(4*c.width))
    const grain=(rng()-.5)*24+3*Math.sin(.08*x+.12*y)+3*Math.cos(.07*x-.17*y)
    for(let k=0;k<3;k++)data.data[i+k]+=grain
  }
  ctx.putImageData(data,0,0)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.offset.set(.5,0);map.repeat.set(1/8,1/4.75)
  return map
}

function gateway(group,assets,add,path,settings){
  const spring=1.55,radius=.83
  const wall=new T.Shape()
  wall.moveTo(-8,-.08);wall.lineTo(-radius,-.08);wall.lineTo(-radius,spring)
  wall.absarc(0,spring,radius,Math.PI,0,true)
  wall.lineTo(radius,-.08);wall.lineTo(8,-.08);wall.lineTo(8,7.3);wall.lineTo(-8,7.3)
  wall.closePath()
  const map=stones()
  const stone=new T.MeshStandardMaterial({map,roughness:.94})
  const shade=new T.MeshStandardMaterial({color:0x655339,roughness:.96})
  const geo=new T.ExtrudeGeometry(wall,{depth:.28,bevelEnabled:false,curveSegments:26})
  const facade=new T.Mesh(geo,[stone,shade])
  facade.receiveShadow=facade.castShadow=true
  facade.position.z=-.28
  group.add(facade)
  assets.push(map,stone,shade,geo)

  // A shaded oak door sits behind the opening, clear of the plant surface.
  const gateGeo=new T.PlaneGeometry(2.4,3.2)
  const grain=grainMap(712,1.8)
  grain.repeat.y=.085;grain.repeat.x=1
  const door=new T.MeshStandardMaterial({color:0x564633,map:grain,roughness:1})
  const gate=new T.Mesh(gateGeo,door)
  gate.position.set(0,1.32,-.32);gate.receiveShadow=true
  group.add(gate);assets.push(gateGeo,grain,door)
  const slat=new T.BoxGeometry(.012,2.52,.012)
  const groove=new T.MeshStandardMaterial({color:0x282620})
  const seams=new T.InstancedMesh(slat,groove,9)
  for(let i=0;i<9;i++)seams.setMatrixAt(i,new T.Matrix4().makeTranslation((i-4)*.185,1.25,-.31))
  group.add(seams);assets.push(seams,slat,groove)
  const allowAt=(x,y)=>Math.hypot(x,Math.max(0,y-spring))>radius+.025
  const place=(species,params)=>add(createWallPlant({...settings,species,castShadow:true,allowAt,...params}))
  place('houseVine',{path})
  place('ivy',{path:[[-2.33,0],[-2.54,1.09],[-2.05,1.67],[-1.85,2.42],[-2.27,3.29]],seed:12})
  place('ivy',{path:[[-2.44,0],[-2.17,1.16],[-1.58,1.87],[-1.65,2.64]],seed:31})
  place('virginiaCreeper',{path:[[2.14,0],[1.84,.85],[1.64,1.62],[2.18,2.1],[2.48,3.58]],seed:42})
  place('virginiaCreeper',{path:[[2.73,0],[2.55,.97],[2.32,1.96],[2.73,2.76]],seed:54})
  for(const [x,y,j] of [[-1.42,.5,1],[-1.71,.5,0],[-1.34,1.25,1],[-1.09,1.25,0],[1.08,.75,1],
    [1.32,.75,0],[1.15,1.5,0],[1.43,1.5,1],[-2.47,.75,1],[1.13,1.75,1]]){
    place(j?'wallFern':'stonecrop',{origin:[x,y,.005],variant:Math.abs(Math.round(x*13))%3})
  }
}

// A shallow lip and a recessed opening give hanging stems a visible edge.
function windowBox(group,assets,seed){
  const {width:w,depth:d}=windowBoxLayout({seed})
  const grain=grainMap(seed,4.2),cube=new T.BoxGeometry()
  assets.push(grain,cube)
  function finish(color){
    const material=new T.MeshStandardMaterial({color,map:grain,roughness:.89})
    assets.push(material)
    return material
  }
  const clay=finish(0xb15b3c),edge=finish(0xd0784d),soil=finish(0x3e291b)
  const plaster=finish(0xe4cfa8),stone=finish(0xb2a58b),wood=finish(0x44685e),glass=finish(0x273c3e)
  function block(mat,w,h,d,x,y,z,cast=true){
    const mesh=new T.Mesh(cube,mat)
    mesh.scale.set(w,h,d);mesh.position.set(x,y,z)
    mesh.receiveShadow=true;mesh.castShadow=cast
    group.add(mesh)
  }
  block(plaster,16,10,.14,0,1.2,-.478,false)
  block(glass,1.69,2.15,.04,0,1.05,-.38,false)
  for(const x of [-.85,0,.85])block(wood,.055,2.18,.065,x,1.04,-.32)
  for(const y of [.018,.72,1.41,2.08])block(wood,1.75,.041,.067,0,y,-.319)
  for(const x of [-.92,.92])block(stone,.09,2.42,.19,x,1.025,-.32)
  block(stone,2.04,.086,.455,0,-.213,-.195)
  block(soil,w,.139,d,0,-.073,0)
  for(const z of [-1,1]){
    block(clay,w+.025,.154,.014,0,-.089,z*(d/2+.006))
    block(edge,w+.041,.031,.023,0,.001,z*(d/2+.009))
  }
  for(const x of [-1,1]){
    block(clay,.013,.154,d,x*(w/2+.006),-.089,0)
    block(edge,.022,.031,d,x*(w/2+.009),.001,0)
  }
}

const bedEdge=(x,z)=>3.29-Math.hypot(x,z+2.44)
const gardenPath=(x,z)=>Math.abs(x-.16*z-1.52)-.43

export function buildHabitat(key,options){
  if(habitats[key].submerged)return buildLagoon(options,key)
  if(key==='formal')return buildGarden(options)
  if(key==='primeval')return buildWoodland(options)
  if(Object.hasOwn(harvestSites,key))return buildHarvest(key,options)
  const group=new T.Group(),fields=[],assets=[]
  const {age,quality,seed,growth,cut,path}=options
  const source=habitats[key],wall=key==='gateway',edge=key==='path',pond=isPond(key),waterSide=pond||key==='wetland'||key==='backwater'
  const box=key==='windowBox',bed=key==='cottage',lane=key==='vineFloor',spring=key==='springWood'
  const low=key==='pasture'||edge||wall
  const heightAt=relief(key),span=source.range*2.35
  const add=field=>{group.add(field.group);fields.push(field);return field}
  const season=options.season??source.season??'peak'
  const common={quality,seed,maturity:age,growth,cutHeight:cut,season,fruit:options.fruit}
  const rowSpacing=2.25
  const spread=pond?7.4:key==='hayfield'?8.1:spring?5.4:bed?6.6:lane?7.4:key==='winterEdge'||key==='backwater'?8.8:source.range
  const world=add(createBiome({...common,biome:low?'pasture':pond?'pond':key,
    castShadow:quality>0,extent:wall?4:spread,distance:wall?7:source.range,
    density:wall?.65:edge?1.19:spring?.79:pond?1.16:1.02,flowers:wall?.45:pond?1.38:waterSide?1.43:lane?1.68:key==='hayfield'?.86:1.04,
    heightAt:box?undefined:heightAt,edgeAt:edge?track:waterSide?rim:bed?bedEdge:key==='winterEdge'?(x,z)=>1.36-z*.73+.19*Math.sin(x*2+z*.44):undefined,
    width:bed?1.94:undefined,rowSpacing,
    waterLevel:pond?-.0145:-.0128,flowAt:pond?undefined:(x,z)=>smoothstep(-rim(x,z),1.04,1.42),
    channelAt:pond?(x,z)=>rim(x,z)+3.44:undefined,
    moistureAt:key==='hayfield'?(x,z)=>.62-.31*Math.tanh(x+.47*Math.sin(z*1.4)):undefined,
    densityAt:wall?(x,z)=>z>.025?1:0:bed?(x,z)=>smoothstep(gardenPath(x,z),.02,.18):undefined,
    disturbance:edge?.32:undefined
  }))
  if(box)windowBox(group,assets,seed)
  else land(key,group,world,heightAt,span,assets)
  let vines
  if(lane)vines=add(createVineyard({...common,training:'y',growth:season==='spring'?.245:growth,
    rowSpacing,extent:spread,distance:source.range,heightAt,castShadow:quality>0}))
  const ripples=pond?pondSurface(group,assets):null
  if(waterSide&&!pond)water(group,assets)
  if(wall)gateway(group,assets,add,path,common)
  return {group,
    update(camera,time,wind){
      ripples?.(time,wind)
      for(const f of fields)f.update(camera,time,wind)
    },
    setGrowth(g,cut){for(const f of fields)f.setGrowth(g,cut)},
    setAge(age){for(const f of fields)f.setConditions({maturity:age})},
    setConditions(change){
      for(const field of fields)field.setConditions(change)
      if(vines&&change.season)vines.setGrowth(change.season==='spring'?.245:1)
    },
    dispose(){
      group.removeFromParent()
      for(const field of fields)field.dispose()
      for(const asset of assets)asset.dispose()
      group.clear()
    }}
}

// The specimen viewer is a consumer of the public, renderer-free geometry
// entry. There are no field shaders or instance attributes on these meshes.
export function buildSpecimen(species,opts){
  const geometry=createPlantGeometry(species,opts)
  const {roughness,metalness,fruitRoughness}=geometry.userData.material
  const settings={side:T.DoubleSide,vertexColors:true,roughness,metalness,fog:false}
  const hedge=plantCatalog[species].group==='hedge'
  const primeval=plantCatalog[species].group==='primeval'
  const produce=!!plantCatalog[species].profile.harvest
  const tissueCrop=plantCatalog[species].group==='crop'&&geometry.userData.material.map==='tissue'
  const climber=geometry.userData.material.map==='climber'
  const animal=plantCatalog[species].kingdom==='Animalia'
  const inspect=animal&&opts.lod==='macro'
  const textured=hedge||primeval||produce||tissueCrop||climber||inspect
  const mat=textured?new T.MeshStandardNodeMaterial(settings):new T.MeshStandardMaterial(settings)
  let detail
  if(textured){
    const {data,width,height}=getPlantMap(geometry.userData.material.map)
    detail=new T.DataTexture(data,width,height)
    if(hedge||inspect)detail.wrapS=detail.wrapT=T.RepeatWrapping
    detail.magFilter=T.LinearFilter;detail.minFilter=T.LinearMipmapLinearFilter
    detail.generateMipmaps=true;detail.anisotropy=4;detail.needsUpdate=true
    const sample=texture(detail,attribute('uv','vec2').mul(hedge?1.63:1))
    geometry.getAttribute('organ').gpuType=T.IntType
    const part=float(attribute('organ','uint'))
    if(inspect){
      // Object-space projections keep the pores together across seams.
      const pos=positionLocal.div(geometry.userData.material.mapScale)
      const w=normalGeometry.mul(normalGeometry)
      const skin=texture(detail,pos.yz).mul(w.x).add(texture(detail,pos.xz).mul(w.y)).add(texture(detail,pos.xy).mul(w.z))
      const porous=species==='cushionSponge',soft=species==='seaAnemone'
      const grain=skin.b.sub(.5).mul(soft?.32:porous?1.09:.78)
      const shade=skin.a.sub(.5).mul(soft?.48:.89).add(grain)
      const pores=skin.g.mul(.32).sub(skin.r.mul(.86)).mul(porous?1:soft?.15:.49)
      mat.colorNode=vec3(shade.add(pores).add(1).max(.08))
      mat.roughnessNode=skin.b.sub(.5).mul(.26).add(roughness).clamp(.27,1)
    }else if(produce&&!climber&&fruitRoughness!=null){
      const uv=attribute('uv','vec2'),skin=part.equal(4).select(1,0)
      const finish=produceFinish(species,sample,uv,part.equal(1).select(1,0),skin)
      mat.colorNode=finish.color
      mat.roughnessNode=part.equal(4).select(finish.polish.mul(-.421).add(fruitRoughness).clamp(.24,.96),roughness)
    }else if(produce&&!climber){
      const leaf=part.equal(1).or(part.equal(9))
      const blade=(['cabbage','redCabbage','savoy','kale'].includes(species)?leaf.or(part.equal(2)):leaf).select(1,0)
      const tint=geometry.userData.material.map==='gardenLeaf'?gardenLeafTint(['savoy','kale','redCabbage'].includes(species)?'cabbage':species,sample):vec3(sample.g.sub(.5).mul(1.38))
      mat.colorNode=tint.mul(blade).add(1)
      if(opts.underground)attachStorageDetail(mat,vec4(part,attribute('uv','vec2').y,attribute('uv','vec2').x.mul(2).sub(1),0))
    }else if(climber){
      const palmate=['ivy','bostonIvy','houseVine','stakeVine'].includes(species)
      mat.colorNode=climberTint(sample,palmate).mul(part.equal(1).select(1,0)).add(1)
      if(fruitRoughness!=null)mat.roughnessNode=part.equal(4).select(fruitRoughness,roughness)
    }else if(tissueCrop){
      // Use the field's own mipmapped veins and petal pleats in close inspection.
      const blade=part.equal(1).select(1.38,0)
      const petal=part.equal(3).select(.87,0)
      mat.colorNode=vec3(dot(sample.gb.mul(2).sub(1),vec2(blade,petal)).add(1))
    }else if(hedge){
      const depth=sample.r.sub(hedgeProfiles[species].tile??.63).mul(1.48).add(1)
      mat.colorNode=vec3(mix(depth,float(1),part))
    }else{
      const leaf=part.equal(1).select(1,0)
      const etched=sample.g.sub(.5).mul(1.78)
      const tissue=species==='hartsTongue'?vec3(.39,-.67,-.62).mul(frontFacing.select(0,sample.b))
        .add(sample.a.mul(.092)).add(sample.g.sub(.5).mul(1.34)):species==='butterbur'?vec3(.92,.56,-.1).mul(sample.a.mul(.24).add(sample.r.mul(.19)))
        .add(sample.b.sub(.5).mul(.229)).add(etched):vec3(etched)
      mat.colorNode=tissue.mul(leaf).add(1)
    }
  }
  const mesh=new T.Mesh(geometry,mat)
  const group=new T.Group()
  mesh.visible=geometry.index.count>0
  mesh.castShadow=mesh.receiveShadow=true
  group.add(mesh)
  const box=geometry.boundingBox,center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3())
  const width=Math.max(size.x/1.26,size.y,size.z*.88,.04)
  mesh.position.copy(center).multiplyScalar(-1)
  group.scale.setScalar(1/width)
  const plane=new T.PlaneGeometry(52,52).rotateX(-Math.PI/2)
  const floating=plantCatalog[species].profile.floating
  const floor=produce||animal?new T.MeshStandardNodeMaterial({roughness:1}):
    new T.MeshStandardMaterial({roughness:floating?.45:1,color:floating?0x35615e:0xbbbea3})
  if(animal){
    const local=positionLocal.xz.add(vec2(center.x/width,center.z/width))
    const r2=dot(local,local)
    const shade=fadeBetween(0,.27,r2).mul(.55).add(.45)
    floor.colorNode=mix(vec3(.066,.196,.183),vec3(.008,.04,.05),fadeBetween(.08,3.8,r2)).mul(shade)
  }else if(produce){
    // A soft contact patch centred on the planted stem. The bounding
    // box centre may be far away on a spreading runner or a long vine.
    const delta=positionLocal.xz.add(vec2(center.x/width,center.z/width))
    const r2=dot(delta,delta)
    const ambient=fadeBetween(0,.012,r2).mul(.29).add(fadeBetween(0,.23,r2).mul(.24)).add(.47)
    const tone=mix(vec3(.514,.485,.391),vec3(.31,.372,.333),fadeBetween(.034,3.54,r2))
    floor.colorNode=tone.mul(ambient)
  }
  const ground=new T.Mesh(plane,floor)
  ground.position.y=produce&&!opts.underground?-center.y:Math.min(0,box.min.y-center.y)-.0002*width
  ground.scale.setScalar(width)
  ground.receiveShadow=true
  group.add(ground)
  const bytes=geometry.index.array.byteLength+Object.values(geometry.attributes).reduce((sum,a)=>sum+a.array.byteLength,0)
  return {group,mesh,triangles:geometry.index.count/3,bytes,height:size.y,
    dispose(){
      group.removeFromParent()
      geometry.dispose();mat.dispose();detail?.dispose();plane.dispose();floor.dispose()
    }}
}
