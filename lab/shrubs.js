import * as THREE from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {growShrub} from '../src/shrubs.js'
import {growSwordPlant} from '../src/swords.js'
import {plantTrees} from '../src/trees.js'

// A walk between flowering shrubs, heath at its edge. `?set=south` shows the Mediterranean ones, `?view=near` is a close look, `?view=swords` plants with sword-shaped leaves, `?detail=mid` or `low` for the lighter levels.
const query=new URLSearchParams(location.search),near=query.get('view')==='near',detail=query.get('detail')??'full'
const scene=new THREE.Scene(),renderer=new THREE.WebGLRenderer({antialias:true})
scene.background=new THREE.Color(0xc3d2dc);scene.fog=new THREE.Fog(0xc3d2dc,25,90)
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.toneMapping=THREE.NeutralToneMapping
document.body.append(renderer.domElement)
const sun=new THREE.DirectionalLight(0xfff0d8,3.2);sun.position.set(-9,16,12);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);sun.shadow.normalBias=.02;sun.shadow.bias=-.0004
Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,far:50})
scene.add(sun,new THREE.HemisphereLight(0xdfeaf5,0x8f9a62,1.8))
const ground=new THREE.Mesh(new THREE.CircleGeometry(100,48).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x76854a,roughness:1}));ground.receiveShadow=true;scene.add(ground)
scene.environment=new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.6
const matte=o=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,...o}),materials={wood:matte(),leaves:matte({side:THREE.DoubleSide,roughness:.55})}
const south=query.get('set')==='south'
const set=(south?['bramble','oleander','laurel','myrtle','broom'].map(f=>[f]):[['rhododendron'],['rhododendron',0xe4d3e6],['azalea'],['azalea',0xd84b34],['magnolia'],['wildRose'],['laburnum'],['furze'],['heath'],['heath',0xf0dfe6]]).map(([f,bloomColour],i)=>growShrub(f,{seed:i+1,bloomColour,detail}))
const at=(tree,x,z,turn=0,scale=1)=>({tree,at:[x,0,z],turn,scale}),places=south?[at(0,-2.6,-1.2),at(0,-6.6,-3,2),at(1,.6,-3.6),at(1,5.4,-5,3),at(2,-3.6,-6,1),at(2,8,-6.5),at(3,1,-.6),at(3,2.9,.2,2),at(4,4.6,-1.4),at(4,-8.6,-7,2),at(0,8.2,-1.6,4)]:[at(0,-5.2,-2),at(1,-8.3,-4,2),at(0,-2.6,-5,4,1.15),at(4,1.2,-6),at(6,5.6,-5),at(2,-2.3,-1,1),at(3,.4,-1.8,2),at(5,3.1,-1.6),at(7,5.7,-1.2),at(7,7.2,-2.2,2),at(0,9,-5,3)]
if(!south)for(let i=0;i<34;i++){const h=n=>Math.abs(Math.sin((i+1)*n)*43758.5453)%1;places.push(at(h(3.1)<.7?8:9,-6.5+13*h(12.98),.6+1.5*h(78.23),h(9.1)*6.28,.75+.5*h(5.3)))}
scene.add(plantTrees(set,places,materials))
const camera=new THREE.PerspectiveCamera(near?34:38,1,.05,200),controls=new OrbitControls(camera,renderer.domElement)
if(near){camera.position.set(-2.6,1.6,3.4);controls.target.set(-2.8,.95,-1)}else{camera.position.set(0,3.1,12.5);controls.target.set(0,1.2,-2)}
if(query.get('view')==='garden'){ // peony, China rose, hydrangea and camellia in two colours each
  scene.children.filter(o=>o.isGroup).forEach(o=>scene.remove(o))
  const kinds=[['treePeony'],['chinaRose'],['hydrangea'],['camellia'],['treePeony',0xf3e6ea],['chinaRose',0x9c1734],['hydrangea',0x9fb0dc],['camellia',0xf4eee6]].map(([f,bloomColour],i)=>growShrub(f,{seed:i+1,bloomColour,detail}))
  scene.add(plantTrees(kinds,kinds.map((_,i)=>({tree:i,at:[-2.8+(i%4)*1.85,0,i<4?0:-2.1]})),materials));camera.position.set(0,1.75,5.8);controls.target.set(0,.8,-.6)
}
if(query.get('view')==='swords'){ // dracaena upright and leaning, cabbage tree, yucca, agave
  scene.children.filter(o=>o.isGroup).forEach(o=>scene.remove(o))
  const kinds=[['dracaena',{lean:.1}],['dracaena',{lean:.9,seed:4}],['cabbageTree',{seed:2}],['yucca'],['agave']].map(([f,o])=>growSwordPlant(f,{detail,...o}))
  scene.add(plantTrees(kinds,kinds.map((_,i)=>({tree:i,at:[[-2.7,0,0],[-1.6,0,.2],[.4,0,-1],[1.4,0,.9],[2.5,0,-.4]][i]})),materials));camera.position.set(0,1.7,7.2);controls.target.set(0,1.25,-.6)
}
controls.update()
const draw=()=>renderer.render(scene,camera),fit=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();draw()}
controls.addEventListener('change',draw);addEventListener('resize',fit);fit()
document.documentElement.dataset.ready='yes'
