import * as THREE from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {boxFaces,createCoat} from '../src/coat.js'

// An overgrown gable wall with windows and clipped hedges before it, on WebGLRenderer.
const q=new URLSearchParams(location.search),scene=new THREE.Scene(),renderer=new THREE.WebGLRenderer({antialias:true}),detail=q.get('detail')??'full'
scene.background=new THREE.Color(0xcdd6d6);renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.toneMapping=THREE.NeutralToneMapping
document.body.append(renderer.domElement)
const flat=(color,o)=>new THREE.MeshStandardMaterial({color,roughness:.95,...o}),box=(w,h,d,x,y,z,m)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,z);b.castShadow=b.receiveShadow=true;scene.add(b)}
const wall=flat(0xcbbfa6),glass=flat(0x26323a,{roughness:.2}),frame=flat(0xe9e6da),core=flat(0x232c17),leaves=flat(0xffffff,{vertexColors:true,side:THREE.DoubleSide,roughness:.8})
const W=10,E=4.2,R=8.4,rake=x=>E+(R-E)*(1-Math.abs(x-W/2)/(W/2)),openings=[]
const gable=new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([[0,0],[W,0],[W,E],[W/2,R],[0,E]].map(p=>new THREE.Vector2(...p))),{depth:.4,bevelEnabled:false}).translate(0,0,-.4),wall);gable.castShadow=gable.receiveShadow=true;scene.add(gable)
for(const [x,y] of [[1.6,1],[4.5,1],[7.4,1],[3,4],[6,4]]){openings.push({x0:x,x1:x+1,y0:y,y1:y+1.4});box(1.1,1.5,.05,x+.5,y+.7,.01,frame);for(const s of [.27,.73])box(.36,1.3,.04,x+s,y+.7,.03,glass)}
const at=(x,y,z,turn=0)=>new THREE.Matrix4().makeRotationY(turn).setPosition(x,y,z)
scene.add(createCoat([{width:W,height:R,openings,allow:(x,y)=>y<rake(x)-.05?(y<.4?.5:.96):0}],{material:leaves,detail,depth:.32,clump:.5,size:.11,density:340,seed:4}))
for(const [i,[x,z,l,leaf]] of [[-1,2.6,5,'box'],[6,2.6,5,'hornbeam']].entries()){
  const height=leaf==='box'?.8:1.3,size=leaf==='box'?.05:.085;box(l-.04,height-.02,.66,x+l/2,height/2-.01,z,core)
  scene.add(createCoat(boxFaces({length:l,width:.7,height}).map(f=>({...f,matrix:f.matrix.premultiply(at(x,0,z))})),{material:leaves,leaf,size,detail,density:leaf==='box'?1100:420,depth:.06,seed:20+i}))
}
const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200).rotateX(-Math.PI/2),flat(0x8b8a6a));ground.receiveShadow=true
const sun=new THREE.DirectionalLight(0xfff0d8,4.2);sun.position.set(-9,14,13);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-12,right:14,top:12,bottom:-8,far:50});sun.shadow.mapSize.set(4096,4096);sun.shadow.normalBias=.02
scene.add(ground,sun,new THREE.HemisphereLight(0xdfeaf5,0x8f9a62,1.5))
const camera=new THREE.PerspectiveCamera(45,1,.05,300),controls=new OrbitControls(camera,renderer.domElement),[x=1.5,y=1.9,z=10.5,a=5,b=3,c=0]=(q.get('view')??'').split(',').filter(Boolean).map(Number)
camera.position.set(x,y,z);controls.target.set(a,b,c);controls.update()
const draw=()=>renderer.render(scene,camera),fit=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();draw()};addEventListener('resize',fit);controls.addEventListener('change',draw);fit()
document.documentElement.dataset.ready='yes'
