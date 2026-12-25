import * as THREE from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {createTurf} from '../src/turf.js'
import {createRowCrops,rowLevels} from '../src/rows.js'

// Strips of cabbages, potatoes, beet and rye beside a meadow, drawn by the classic renderer.
const q=new URLSearchParams(location.search),scene=new THREE.Scene(),renderer=new THREE.WebGLRenderer({antialias:true})
scene.background=new THREE.Color(0xc3d2dc);scene.fog=new THREE.Fog(0xc3d2dc,60,190)
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.toneMapping=THREE.NeutralToneMapping;document.body.append(renderer.domElement)
const heightAt=(x,z)=>1.1*Math.sin(x*.05)*Math.cos(z*.06),step=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}
// 0 meadow, 1 cabbages, 2 potatoes, 3 rye, 4 beet, each strip 14 m wide with a balk of grass between.
const strip=x=>((Math.floor(x/14)%5)+5)%5,balk=x=>{const f=((x%14)+14)%14;return Math.min(f,14-f)}
const crops=createRowCrops({crops:[{levels:rowLevels('cabbage',{variants:[0,1]}),row:.6,step:.5},{levels:rowLevels('potato'),row:.7,step:.35},{levels:rowLevels('beet'),row:.5,step:.3}],sample(x,z,out){const k=strip(x);out.y=heightAt(x,z);out.crop=balk(x)<.6?-1:k===1?0:k===2?1:k===4?2:-1;out.thin=.05}})
const grass=createTurf({sample(x,z,out){const k=strip(x);out.y=heightAt(x,z);out.cover=k===0||balk(x)<.5?1:0;out.grow=k===0?.8:.4;out.dry=.2}})
const rye=createTurf({height:1.35,seed:5,ear:{from:.9,width:.0075,hue:[1.15,1,.7]},colour:'vec3 turfColour(vec2 p,float dry){return mix(vec3(.25,.25,.08),vec3(.36,.28,.11),dry);}',sample(x,z,out){out.y=heightAt(x,z);out.cover=strip(x)===3&&balk(x)>.6?1:0;out.grow=.9;out.dry=.5+.5*Math.sin(x*.3+z*.2)}})
const g=new THREE.PlaneGeometry(400,400,800,400).rotateX(-Math.PI/2),p=g.attributes.position,c=new Float32Array(p.count*3)
for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),k=strip(x),soil=k&&balk(x)>.5;p.setY(i,heightAt(x,z));c.set(k===3&&soil?[.2,.16,.07]:soil?[.1,.11,.05]:[.09,.13,.035],i*3)}
g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals()
const sun=new THREE.DirectionalLight(0xfff0d8,3.4);sun.position.set(-14,20,-9)
scene.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1})),grass.group,rye.group,crops.group,sun,new THREE.HemisphereLight(0xdfeaf5,0x8f9a62,2.2))
const camera=new THREE.PerspectiveCamera(45,1,.05,400),controls=new OrbitControls(camera,renderer.domElement),from=(q.get('from')??'28,1.8,14').split(',').map(Number),to=(q.get('to')??'28,.4,0').split(',').map(Number)
camera.position.set(from[0],heightAt(from[0],from[2])+from[1],from[2]);controls.target.set(...to);controls.update()
const fit=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()};addEventListener('resize',fit);fit()
const draw=ms=>{for(const f of [grass,rye])f.update(camera,ms/1000);crops.update(camera);renderer.render(scene,camera)}
if(q.has('still'))draw(4000);else renderer.setAnimationLoop(draw)
document.documentElement.dataset.ready='yes';window.ready=renderer.info.render
