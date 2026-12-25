import * as THREE from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {createGrove,growLevels} from '../src/grove.js'

// An orchard before a wood on WebGLRenderer. Trees change their detail with the distance and move in the wind. Those outside the picture are not drawn, `?all` draws them too.
const q=new URLSearchParams(location.search),scene=new THREE.Scene(),renderer=new THREE.WebGLRenderer({antialias:true})
scene.background=new THREE.Color(0xcdd6d6);scene.fog=new THREE.Fog(0xcdd6d6,90,520)
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.toneMapping=THREE.NeutralToneMapping
document.body.append(renderer.domElement)
const ground=new THREE.Mesh(new THREE.PlaneGeometry(1200,1200).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x6d7a3e,roughness:1}));ground.receiveShadow=true
const sun=new THREE.DirectionalLight(0xffe6bf,4);sun.position.set(-50,38,-60);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-60,right:60,top:60,bottom:-60,far:220});sun.shadow.mapSize.set(4096,4096);sun.shadow.normalBias=.08
let a=7;const r=()=>(a=(a*16807)%2147483647)/2147483647,places=[]
for(let i=0;i<5;i++)for(let j=0;j<7;j++)places.push({at:[j*7-21+r(),0,-i*7+r()],turn:r()*6.28,scale:.85+r()*.3,tone:.85+r()*.3})
for(let i=0;i<420;i++)places.push({at:[(r()-.5)*420,0,-60-r()*300],tree:1+i%2,turn:r()*6.28,scale:.8+r()*.6,tone:.7+r()*.4})
const grove=createGrove([growLevels('apple',{seed:2}),growLevels('broad',{seed:3}),growLevels('broad',{seed:9,form:{crown:[3.6,5.4,3.6],centre:8}})],places,{wood:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9}),leaves:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide}),cull:!q.has('all')})
scene.add(grove.group,ground,sun,new THREE.HemisphereLight(0xdfeaf5,0x8f9a62,1.6))
const camera=new THREE.PerspectiveCamera(48,1,.1,900),controls=new OrbitControls(camera,renderer.domElement);camera.position.set(6,1.9,17);controls.target.set(-2,3,0);controls.update()
const fit=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()};addEventListener('resize',fit);fit()
const wind=new THREE.Vector3(1.2,0,.5),draw=ms=>{grove.update(camera,ms/1000,wind);renderer.render(scene,camera)}
if(q.has('still'))draw(+q.get('still')||4000);else renderer.setAnimationLoop(draw)
document.documentElement.dataset.ready='yes';window.ready=renderer.info.render
