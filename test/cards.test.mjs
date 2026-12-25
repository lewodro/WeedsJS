import test from 'node:test'
import assert from 'node:assert/strict'
import {Color,MeshStandardMaterial,PerspectiveCamera,ShaderLib} from 'three'
import {createTreeCard} from 'weedsjs/cards'
import {createGrove} from 'weedsjs/grove'
import {growTree} from 'weedsjs/trees'

// Stands in for a renderer and keeps what was drawn.
function stage(){
  const log={},gl={COLOR:1,clearBufferfv:(...a)=>(log.ground??=[]).push(a)};let target='canvas',alpha=1;const colour=new Color(1,0,0)
  return{log,capabilities:{maxTextureSize:4096},autoClear:true,shadowMap:{needsUpdate:true},getContext:()=>gl,getRenderTarget:()=>target,setRenderTarget:t=>{target=t},getClearAlpha:()=>alpha,getClearColor:c=>c.copy(colour),setClearColor(c,a){colour.copy(c);alpha=a},clear(){},render(scene,eye){log.scene=scene;log.eye=eye;log.target=target}}
}
const tree=growTree('shrub',{seed:2,detail:'low'})

test('a card holds the whole tree and leaves the renderer as it was',()=>{
  const r=stage(),card=createTreeCard(r,tree,{views:6,size:256}),box=card.geometry.boundingBox
  for(const g of [tree.wood,tree.leaves]){g.computeBoundingBox();assert.ok(box.containsBox(g.boundingBox))}
  assert.equal(r.log.scene.children.length,6);assert.equal(r.log.target.height,256);assert.equal(r.log.target.width%6,0);assert.equal(r.log.target.textures.length,2)
  assert.equal(r.getRenderTarget(),'canvas');assert.equal(r.autoClear,true);assert.equal(r.shadowMap.needsUpdate,true);assert.equal(r.getClearAlpha(),1);card.dispose()
})
test('no side reaches into the picture of its neighbour',()=>{
  const r=stage();createTreeCard(r,tree,{views:8});const s=r.log.scene.children,half=s[0].position.x
  for(const g of [tree.wood,tree.leaves]){const p=g.attributes.position;for(let i=0;i<p.count;i++)assert.ok(Math.hypot(p.getX(i),p.getZ(i))<half*1.42&&Math.abs(p.getX(i))<half&&Math.abs(p.getZ(i))<half)}
  s.forEach((o,i)=>assert.ok(Math.abs(o.position.x-(2*i+1)*half)<1e-6))
})
test('all patches find their place in the standard material',()=>{
  const card=createTreeCard(stage(),tree),s={uniforms:{},vertexShader:ShaderLib.standard.vertexShader,fragmentShader:ShaderLib.standard.fragmentShader};card.material.onBeforeCompile(s)
  for(const word of ['cardStand=','cardSide*position.x'])assert.ok(s.vertexShader.includes(word),word)
  for(const word of ['float cardWay','textureGrad(map,cardA','alphaTest-.12','vTree*cardFace','directLight.color*=cardShade','indirectDiffuse*=cardShade'])assert.ok(s.fragmentShader.includes(word),word)
})
test('a grove takes a card as its last level',()=>{
  const card=createTreeCard(stage(),tree),wood=new MeshStandardMaterial(),leaves=new MeshStandardMaterial(),g=createGrove([[{tree,upTo:20},{card,upTo:Infinity}]],[{at:[0,0,0]},{at:[90,0,0]}],{wood,leaves}),eye=new PerspectiveCamera();g.update(eye)
  const cards=g.group.children.filter(m=>m.geometry===card.geometry);assert.equal(cards.length,1);assert.equal(cards[0].count,1);assert.equal(cards[0].customDepthMaterial,card.shadow);assert.equal(cards[0].material,card.material);assert.equal(g.levelOf(1),1)
})
test('bad input is refused',()=>{for(const o of [{views:0},{views:2.5},{size:8}])assert.throws(()=>createTreeCard(stage(),tree,o),RangeError)})
test('culling hides cards behind the viewer and keeps their shadows',()=>{
  const card=createTreeCard(stage(),tree),g=createGrove([[{card,upTo:Infinity}]],[{at:[0,0,-60]},{at:[0,0,60]}],{cull:true}),m=g.group.children[0];g.update(new PerspectiveCamera(50,1.5,.1,500))
  assert.equal(m.count,1);m.onBeforeShadow();assert.equal(m.count,2);m.onAfterShadow();assert.equal(m.count,1);assert.equal(m.material,card.material);g.dispose()
})
