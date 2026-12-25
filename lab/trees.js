import * as THREE from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {coniferForms,createNeedleTexture,growNeedleTree,growNeedleTufts} from '../src/conifers.js'
import {closeBark,closeLeaves,closePlant} from '../src/close.js'
import {createPalmateTexture,createPalmateWind,crownLight,growPalmateLeaves} from '../src/palmate.js'
import {createPlantGeometry} from '../src/geometry.js'
import {createFloating} from '../src/floating.js'
import {growShrub} from '../src/shrubs.js'
import {growConifer,growCypress,growPollard,growTree,plantTrees} from '../src/trees.js'

// `?view=far` sets the light level for distant trees beside the middle one, near by and 120 m away.
// `?view=conifers` shows the four needle trees, `&at=near` a bough of each, `&at=far` the lighter levels.
// `?view=tufts` puts needle brushes on bare forked twigs.
// `?view=palmate` puts hand-shaped leaves on a round crown in three levels of detail, in a light wind. `&time=3` holds a moment.
// `?view=close` compares `full` on the left with `close` on the right, `&at=leaf`, `&at=shrub` and `&at=bark` go near.
// `?view=garden` shows vegetables from `weedsjs/geometry`, plain in front and with `closePlant` behind.
// `?view=pond` shows water lilies and duckweed, scattered freely on the left and seated by `createFloating` on the right.
// `?view=fruit` shows bearing trees and small citrus standards.
// `?view=waterside` shows willow, alder and oak at every level of detail and a wood of horizon lumps behind.
// `?view=pollard` shows pollards: full, mid, low and far in front, a bare one, and a row behind.
// Two orchard rows, a poplar, a broad tree, a row of cypresses and the edge of a pine wood.
const scene=new THREE.Scene(),renderer=new THREE.WebGLRenderer({antialias:true}),view=new URLSearchParams(location.search).get('view'),near=view==='near'
let move=null
scene.background=new THREE.Color(0xc3d2dc);scene.fog=new THREE.Fog(0xc3d2dc,60,190)
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.toneMapping=THREE.NeutralToneMapping
document.body.append(renderer.domElement)
const sun=new THREE.DirectionalLight(0xfff0d8,3.2);sun.position.set(-22,34,24);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);sun.shadow.normalBias=.04;sun.shadow.bias=-.0004
Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,far:110})
scene.add(sun,new THREE.HemisphereLight(0xdfeaf5,0x8f9a62,2.3))
const ground=new THREE.Mesh(new THREE.CircleGeometry(200,48).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x76854a,roughness:1}));ground.receiveShadow=true;scene.add(ground)
scene.environment=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.6
const matte=o=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,...o}),materials={wood:matte(),leaves:matte({side:THREE.DoubleSide,roughness:.62})}
const forms=['apple','pear','cherry','apple','shrub','broad','poplar'],trees=forms.map((f,i)=>growTree(f,{seed:i+1,blossom:i===3?.55:0}))
const places=[]
for(let i=0;i<4;i++)for(const [row,z] of [[0,0],[1,7]])places.push({at:[-10+i*6,0,-z],tree:(i+row*3)%4,turn:i*1.7+row,scale:.95+.06*((i*3+row)%3)})
places.push({at:[-14,0,3],tree:4},{at:[12,0,2.5],tree:4,turn:2},{at:[17,0,-8],tree:5},{at:[-19,0,-10],tree:6},{at:[-22,0,-12],tree:6,turn:2,scale:.9})
const pines=[1,2,3].map(seed=>growConifer({seed,height:15+seed})),wood=[]
for(let i=0;i<420;i++){const h=n=>Math.abs(Math.sin(i*n)*43758.5453)%1;wood.push({at:[-95+190*h(12.98),0,-34-40*h(78.23)],tree:i%3,turn:h(3.7)*6.28,scale:.75+.45*h(9.1),tone:.75+.4*h(5.3)})}
scene.add(plantTrees(trees,places,materials),plantTrees(pines,wood,materials))
const columns=[1,2,3].map(seed=>growCypress({seed,height:11+seed,spread:1+.1*seed}))
scene.add(plantTrees(columns,Array.from({length:7},(_,i)=>({at:[-26+i*3.1,0,-19-(i%2)],tree:i%3,turn:i*2.1,scale:.9+.05*(i%4)})),materials))
const camera=new THREE.PerspectiveCamera(near?38:36,1,.1,400),controls=new OrbitControls(camera,renderer.domElement)
if(near){camera.position.set(4,1.7,6);controls.target.set(7.4,3.1,-1)}else{camera.position.set(-4,5.5,33);controls.target.set(-1,5,-6)}
if(view==='far'){
  scene.clear();scene.add(sun,new THREE.HemisphereLight(0xdfeaf5,0x8f9a62,2.3),ground)
  const kinds=['apple','pear','cherry','broad','poplar','shrub']
  for(const [row,detail] of ['low','far'].entries()){
    const set=kinds.map(k=>growTree(k,{seed:3,detail})).concat(growCypress({seed:3,height:12,detail}))
    scene.add(plantTrees(set,set.flatMap((_,i)=>[{at:[-27+i*9,0,row*-14],tree:i},{at:[-24+row*28+(i%4)*7,0,-120-i*3],tree:i}]),materials))
  }
  camera.position.set(0,7,42);controls.target.set(0,5,-20)
}
if(view==='waterside'){
  scene.clear();scene.add(sun,new THREE.HemisphereLight(0xdfeaf5,0x8f9a62,2.3),ground)
  const kinds=['willow','alder','oak'],levels=['full','mid','low','far','horizon'],set=kinds.flatMap(k=>levels.map(detail=>growTree(k,{seed:3,detail})))
  scene.add(plantTrees(set,set.map((_,i)=>({at:[-26+(i%5)*13,0,-Math.floor(i/5)*16],tree:i})),materials))
  scene.add(plantTrees(kinds.map(k=>growTree(k,{seed:5,detail:'horizon'})),Array.from({length:500},(_,i)=>{const h=n=>Math.abs(Math.sin(i*n+1)*43758.5453)%1;return{at:[-80+160*h(12.98),0,-70-50*h(78.23)],tree:i%3,turn:h(3.7)*6.28,scale:.8+.4*h(9.1),tone:.8+.35*h(5.3)}}),materials))
  camera.position.set(4,8,34);controls.target.set(0,4.5,-14)
}
if(view==='conifers'){
  const at=new URLSearchParams(location.search).get('at'),kinds=Object.keys(coniferForms)
  scene.clear();scene.add(sun,new THREE.HemisphereLight(0xdfeaf5,0x8f9a62,2.3),ground)
  for(const [i,kind] of kinds.entries()){
    const needles=new THREE.MeshStandardMaterial({vertexColors:true,color:new THREE.Color(2,2,2),map:createNeedleTexture(kind),alphaTest:.4,roughness:.7,side:THREE.DoubleSide})
    for(const [k,detail] of (at==='far'?['full','mid','low']:['full']).entries())scene.add(plantTrees([growNeedleTree(kind,{seed:i+2,detail})],[{at:[-15+i*10,0,-k*16]}],{wood:materials.wood,leaves:needles}))
  }
  if(at==='near'){camera.position.set(-10.5,2,5.4);controls.target.set(-14,3.2,0)}else if(at==='larch'){camera.position.set(9.5,3,5);controls.target.set(5,4.5,0)}else if(at==='pine'){camera.position.set(20,8,5);controls.target.set(15,11,0)}else{camera.position.set(0,at==='far'?16:8,at==='far'?54:42);controls.target.set(0,8.5,-6)}
}
if(view==='tufts'){
  const shoots=[],up=new THREE.Vector3(0,1,0),twigs=new THREE.Group(),bark=new THREE.MeshStandardMaterial({color:0x6b5344,roughness:1}),wild=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v)}
  let n=1
  const twig=(from,dir,length,girth,order)=>{const q=new THREE.Quaternion().setFromUnitVectors(up,dir),m=new THREE.Mesh(new THREE.CylinderGeometry(girth*.5,girth,length,6).translate(0,length/2,0),bark);m.position.copy(from);m.quaternion.copy(q);m.castShadow=true;twigs.add(m)
    const at=t=>from.clone().addScaledVector(dir,length*t),turn=()=>dir.clone().add(new THREE.Vector3(wild(n++)-.5,wild(n++)-.2,wild(n++)-.5).multiplyScalar(1.5)).normalize()
    if(order<3)for(let i=0;i<5;i++)twig(at(.3+i*.17),turn(),length*.55,girth*.55,order+1)
    if(order>1)for(let i=0;i<7;i++)shoots.push({position:at(.3+i*.11).toArray(),quaternion:new THREE.Quaternion().setFromUnitVectors(up,turn()).toArray(),size:[.26,.22]})}
  twig(new THREE.Vector3(0,0,0),new THREE.Vector3(.25,1,.1).normalize(),1.5,.035,0)
  const brushes=new THREE.Mesh(growNeedleTufts(shoots,{rise:.4}),new THREE.MeshStandardMaterial({vertexColors:true,color:new THREE.Color(2,2,2),map:createNeedleTexture('tuft',{size:256}),alphaTest:.4,roughness:.7,side:THREE.DoubleSide}));brushes.castShadow=brushes.receiveShadow=true
  scene.children.filter(o=>o.isMesh&&o!==ground||o.isGroup||o.isInstancedMesh).forEach(o=>o.visible=false);scene.add(twigs,brushes);camera.position.set(.6,2.2,3.9);controls.target.set(.3,1.75,0)
}
if(view==='palmate'){
  // A round crown of loose shoots in three levels of detail, and single leaves next to the viewer.
  scene.clear();scene.add(sun,new THREE.HemisphereLight(0xdfeaf5,0x8f9a62,2.3),ground)
  const wild=n=>{const v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v)},up=new THREE.Vector3(0,1,0),shoots=Array.from({length:9000},(_,i)=>{const y=1-(i+.5)/9000*1.7,a=i*2.39996,q=Math.sqrt(1-y*y),d=new THREE.Vector3(Math.cos(a)*q,y,Math.sin(a)*q),r=(3.1+.5*Math.sin(d.x*7+1)*Math.sin(d.y*6)*Math.sin(d.z*7))*wild(i+1)**.25;return{position:d.clone().multiplyScalar(r).add(new THREE.Vector3(0,5,0)).toArray(),quaternion:new THREE.Quaternion().setFromUnitVectors(up,d.add(new THREE.Vector3(wild(i+.3)-.5,0,wild(i+.6)-.5)).normalize()).toArray(),size:[.36,.34]}})
  const light=crownLight(shoots),mat=new THREE.MeshStandardMaterial({vertexColors:true,color:new THREE.Color(4,4,4),map:createPalmateTexture(),alphaTest:.42,roughness:.7,side:THREE.DoubleSide}),gusts=createPalmateWind(mat),stem=new THREE.MeshStandardMaterial({color:0x5c5046,roughness:1})
  for(const [k,o] of [{},{keep:.6,cells:1,scale:1.2},{keep:.2,cells:1,scale:2}].entries()){const m=new THREE.Mesh(growPalmateLeaves(shoots,{light,...o}),mat),t=new THREE.Mesh(new THREE.CylinderGeometry(.16,.24,4,12).translate(0,2,0),stem);m.position.x=t.position.x=-8+k*8;m.castShadow=m.receiveShadow=t.castShadow=true;scene.add(m,t)}
  const show=new THREE.Mesh(growPalmateLeaves([0,1,2,3,4].map(i=>({position:[-1.2+i*.55,2.35+.1*(i%2),16.6],quaternion:[0,0,0,1],size:[.42,.4]})),{cells:4,shade:0,face:.1,seed:4}),mat);show.castShadow=true;scene.add(show)
  camera.position.set(0,3,19);controls.target.set(0,4,0);move=t=>gusts.update(t)
}
if(view==='fruit'){
  scene.clear();scene.add(sun,new THREE.HemisphereLight(0xdfeaf5,0x8f9a62,2.3),ground)
  const set=[growTree('citrus',{seed:1,fruit:.16}),growTree('citrus',{seed:2,fruit:.14,fruitColour:0xd8c23a}),growTree('citrus',{seed:3,fruit:.08,blossom:.25}),growTree('apple',{seed:1,fruit:.3}),growTree('pear',{seed:2,fruit:.3}),growTree('cherry',{seed:3,fruit:.35})]
  scene.add(plantTrees(set,[0,1,2].map(i=>({at:[-1.8+i*1.8,0,2],tree:i})).concat([3,4,5].map((t,i)=>({at:[-7+i*7,0,-6],tree:t}))),materials))
  camera.position.set(0,1.9,8.4);controls.target.set(0,1.75,0)
}
if(view==='close'){
  const at=new URLSearchParams(location.search).get('at'),near={wood:closeBark(matte()),leaves:closeLeaves(matte({side:THREE.DoubleSide,roughness:.55}))}
  scene.clear();scene.add(sun,new THREE.HemisphereLight(0xdfeaf5,0x8f9a62,2.3),ground)
  for(const [i,detail] of ['full','close'].entries())scene.add(plantTrees([growTree('apple',{seed:1,fruit:.2,detail}),growShrub('wildRose',{seed:5,detail}),growShrub('hydrangea',{seed:6,detail})],[{at:[-3.4+i*6.8,0,-1]},{at:[-2.6+i*5.2,0,3],tree:1},{at:[-.8+i*1.6,0,4],tree:2}],i?near:materials))
  const look={leaf:[[1.6,2.1,2.4],[2.6,2.3,.6]],shrub:[[.9,1.25,5.9],[1.2,.85,4]],bark:[[3.2,1.1,.6],[3.4,1,-1]]}[at]??[[0,2,9],[0,1.6,0]];camera.position.set(...look[0]);controls.target.set(...look[1])
}
if(view==='garden'){
  scene.clear();scene.add(sun,new THREE.HemisphereLight(0xdfeaf5,0x8f9a62,2.3),ground)
  for(const [i,k] of ['cabbage','lettuce','chard','beetroot','carrot','parsley','onion'].entries())for(const row of [0,1]){
    const g=createPlantGeometry(k,{lod:'near',variant:row}),plain=matte({side:THREE.DoubleSide,roughness:.8}),m=new THREE.Mesh(g,row?closePlant(plain,k):plain);m.position.set(-1.35+i*.45,0,-row*.55);m.castShadow=m.receiveShadow=true;scene.add(m)
  }
  camera.position.set(0,1.5,2.2);controls.target.set(0,.1,-.25)
}
if(view==='pond'){
  scene.clear();scene.add(sun,new THREE.HemisphereLight(0xdfeaf5,0x8f9a62,2.3),ground);ground.material.color.set(0x2c3a35);ground.material.roughness=.25
  let seed=7;const r=()=>(seed=(seed*16807)%2147483647)/2147483647
  const kinds=[['yellowPondLily',34,.35],['duckweed',160,.6]].map(([k,count,roughness])=>({k,count,shapes:[0,1,2].map(variant=>createPlantGeometry(k,{lod:'near',variant})),skin:closePlant(matte({side:THREE.DoubleSide,roughness}),k)}))
  for(const side of [-1,1]){
    const water=createFloating()
    for(const {k,count,shapes,skin} of kinds)for(let i=0;i<count*(side<0?1:8);i++){
      const a=r()*6.283,q=Math.sqrt(r())*.95,shape=shapes[i%3],wish={at:[side*1.05+Math.cos(a)*q,.004,Math.sin(a)*q],turn:r()*6.283,scale:.7+.45*r()},place=side<0?wish:water.add(shape,wish,k==='duckweed'?{overlap:0}:{})
      if(!place)continue
      const m=new THREE.Mesh(shape,skin);m.position.set(...place.at);m.rotation.y=place.turn;m.scale.setScalar(place.scale);m.castShadow=m.receiveShadow=true;scene.add(m)
    }
  }
  camera.position.set(0,1.9,2.1);controls.target.set(0,0,.1)
}
if(view==='pollard'){
  scene.clear();scene.add(sun,new THREE.HemisphereLight(0xdfeaf5,0x8f9a62,2.3),ground)
  const set=[...['full','mid','low','far'].map(detail=>growPollard({seed:2,detail})),growPollard({seed:4,density:0}),growPollard({seed:5,spread:.8,height:4})]
  scene.add(plantTrees(set,[0,1,2,3,4].map(i=>({at:[-9+i*4.5,0,0],tree:i})).concat(Array.from({length:7},(_,i)=>({at:[-15+i*5,0,-10],tree:i%2?0:5,turn:i*1.9,scale:.9+.05*(i%4)}))),materials))
  camera.position.set(0,2.2,15);controls.target.set(0,2.3,0)
}
controls.update()
const draw=()=>renderer.render(scene,camera),fit=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();draw()}
controls.addEventListener('change',draw);addEventListener('resize',fit);fit()
if(move){const held=new URLSearchParams(location.search).get('time');if(held!==null){move(+held);draw()}else renderer.setAnimationLoop(t=>{move(t/1000);draw()})}
document.documentElement.dataset.ready='yes'
