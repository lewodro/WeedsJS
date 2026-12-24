import * as THREE from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {createTurf} from '../src/turf.js'

// A rolling meadow with a trodden path, drawn by the classic renderer.
const q=new URLSearchParams(location.search),scene=new THREE.Scene(),renderer=new THREE.WebGLRenderer({antialias:true})
scene.background=new THREE.Color(0xc3d2dc);scene.fog=new THREE.Fog(0xc3d2dc,60,190)
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.toneMapping=THREE.NeutralToneMapping
document.body.append(renderer.domElement)
const heightAt=(x,z)=>1.3*Math.sin(x*.05)*Math.cos(z*.06)+.25*Math.sin(x*.21+z*.13),pathAt=(x,z)=>Math.abs(x-4*Math.sin(z*.09)),step=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}
const patch=(x,z)=>.5+.5*Math.sin(x*.37+Math.sin(z*.31)*1.4)*Math.cos(z*.29+x*.08)
const turf=createTurf({sample(x,z,out){const d=pathAt(x,z);out.y=heightAt(x,z);out.cover=step(.5,1.2,d);out.grow=(.25+.75*step(.8,3.4,d))*(.45+.55*patch(x,z));out.dry=.5*step(.6,1,patch(x*.4+9,z*.4))}})
const g=new THREE.PlaneGeometry(400,400,400,400).rotateX(-Math.PI/2),p=g.attributes.position,c=new Float32Array(p.count*3)
for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),k=step(.4,1.3,pathAt(x,z));p.setY(i,heightAt(x,z));c.set([.3+(.1-.3)*k,.24+(.14-.24)*k,.16+(.035-.16)*k],i*3)}
g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals()
const ground=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));ground.receiveShadow=true
const post=new THREE.Mesh(new THREE.BoxGeometry(.16,1.4,.16),new THREE.MeshStandardMaterial({color:0x7c6a52}));post.position.set(2.2,heightAt(2.2,1)+.6,1);post.castShadow=true
const sun=new THREE.DirectionalLight(0xfff0d8,3.4);sun.position.set(-14,20,-9);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20});sun.shadow.mapSize.set(2048,2048)
scene.add(turf.group,ground,post,sun,new THREE.HemisphereLight(0xdfeaf5,0x8f9a62,2.2))
const camera=new THREE.PerspectiveCamera(45,1,.05,400),controls=new OrbitControls(camera,renderer.domElement);camera.position.set(1,heightAt(1,9)+1.7,9);controls.target.set(0,.8,0);controls.update()
const fit=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()};addEventListener('resize',fit);fit()
const draw=ms=>{turf.update(camera,ms/1000);renderer.render(scene,camera)}
if(q.has('still')){draw(4000)}else renderer.setAnimationLoop(draw)
document.documentElement.dataset.ready='yes';window.ready=renderer.info.render
