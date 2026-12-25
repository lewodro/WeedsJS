import * as THREE from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {createTreeCard} from '../src/cards.js'
import {createNeedleTexture,growNeedleTree} from '../src/conifers.js'
import {growTree} from '../src/trees.js'

// Grown trees beside their cards under the same light, and a wood of cards behind them.
const q=new URLSearchParams(location.search),scene=new THREE.Scene(),renderer=new THREE.WebGLRenderer({antialias:true}),sky=0xc3d0d8
scene.background=new THREE.Color(sky);scene.fog=new THREE.Fog(sky,120,900);renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.append(renderer.domElement)
const sun=new THREE.DirectionalLight(0xffecd0,4.2),a=(+q.get('sun')||60)*Math.PI/180;sun.position.set(Math.sin(a)*60,45,Math.cos(a)*60);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-50,right:50,top:40,bottom:-40,far:200});sun.shadow.mapSize.set(4096,4096);sun.shadow.normalBias=.08;renderer.shadowMap.enabled=true
const ground=new THREE.Mesh(new THREE.PlaneGeometry(2400,2400).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x667340,roughness:1}));ground.receiveShadow=true;scene.add(ground,sun,new THREE.HemisphereLight(0xcfe0f2,0x6f7048,1.1))
const wood=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}),plain=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,side:THREE.DoubleSide}),kinds=[['oak',0,0],['broad',1,0],['willow',2,0],['spruce',3,1],['larch',2,1],['pine',4,1]].map(([form,seed,needles])=>{
  const map=needles?createNeedleTexture(form,{size:256}):null,tree=needles?growNeedleTree(form,{seed,height:14}):growTree(form,{seed}),card=createTreeCard(renderer,needles?growNeedleTree(form,{seed,height:14,detail:'mid'}):tree,{map});card.material.alphaToCoverage=true
  return{tree,card,leaves:map?new THREE.MeshStandardMaterial({vertexColors:true,map,color:new THREE.Color(2,2,2),alphaTest:.4,roughness:.8,side:THREE.DoubleSide}):plain}})
kinds.forEach((k,i)=>{const x=i*13-32;for(const [g,m] of [[k.tree.wood,wood],[k.tree.leaves,k.leaves]]){const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;o.position.x=x;scene.add(o)}const c=new THREE.Mesh(k.card.geometry,k.card.material);c.position.set(x,0,-16);c.castShadow=true;c.customDepthMaterial=k.card.shadow;scene.add(c)})
let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647,o=new THREE.Object3D(),tone=new THREE.Color(),each=700
for(const k of kinds){const m=new THREE.InstancedMesh(k.card.geometry,k.card.material,each);for(let i=0;i<each;i++){o.position.set((r()-.5)*900,0,-70-r()*600);o.rotation.y=r()*6.28;o.scale.setScalar(.8+r()*.5);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,tone.setScalar(.8+r()*.35))}m.frustumCulled=false;scene.add(m)}
const camera=new THREE.PerspectiveCamera(42,1,.2,1500),controls=new OrbitControls(camera,renderer.domElement);camera.position.set(...(q.get('at')?.split(',').map(Number)??[4,9,58]));controls.target.set(0,6,-10);controls.update()
const draw=()=>renderer.render(scene,camera),fit=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();draw()};addEventListener('resize',fit);controls.addEventListener('change',draw);fit()
document.documentElement.dataset.ready='yes'
