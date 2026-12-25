import test from 'node:test'
import assert from 'node:assert/strict'
import {Frustum,Matrix4,MeshStandardMaterial,PerspectiveCamera,Vector3} from 'three'
import {createGrove,growLevels} from 'weedsjs/grove'

const wood=new MeshStandardMaterial({vertexColors:true}),leaves=new MeshStandardMaterial({vertexColors:true}),mats={wood,leaves}
const levels=growLevels('shrub',{seed:3},{mid:20,low:60,far:Infinity}),eye=(x,z=0)=>{const c=new PerspectiveCamera(50,1.5,.1,500);c.position.set(x,2,z);return c}
const row=Array.from({length:30},(_,i)=>({at:[i*5,0,0],turn:i}))

test('every tree is drawn once, in the detail of its distance',()=>{
  const g=createGrove([levels],row,mats);assert.equal(g.update(eye(0)),30)
  assert.equal(g.levelOf(0),0);assert.equal(g.levelOf(8),1);assert.equal(g.levelOf(29),2)
  assert.equal(g.group.children.reduce((n,m)=>n+m.count,0),60);assert.equal(g.update(eye(.5)),0)
  g.update(eye(145));assert.equal(g.levelOf(29),0);assert.equal(g.levelOf(0),2);assert.equal(g.group.children.reduce((n,m)=>n+m.count,0),60);g.dispose()
})
test('a tree near a limit does not flicker between two details',()=>{
  const g=createGrove([levels],[{at:[0,0,0]}],mats);g.update(eye(19));assert.equal(g.levelOf(0),0)
  g.update(eye(21));assert.equal(g.levelOf(0),0);g.update(eye(24));assert.equal(g.levelOf(0),1);g.update(eye(19));assert.equal(g.levelOf(0),1);g.update(eye(12));assert.equal(g.levelOf(0),0)
})
test('large trees keep their detail for longer',()=>{
  const g=createGrove([levels],[{at:[0,0,0]},{at:[0,0,0],scale:3}],mats);g.update(eye(40));assert.equal(g.levelOf(0),1);assert.equal(g.levelOf(1),0)
})
test('the materials of the host stay untouched and the shaders are patched',()=>{
  const g=createGrove([levels],row,mats),m=g.group.children.map(c=>c.material);assert.ok(!m.includes(wood)&&!m.includes(leaves))
  const s={uniforms:{},vertexShader:'#include <common>\n#include <project_vertex>',fragmentShader:'#include <common>\n#include <normal_fragment_begin>\n#include <lights_fragment_begin>'};m[1].onBeforeCompile(s)
  assert.match(s.vertexShader,/groveBend\(stood/);assert.match(s.fragmentShader,/uGlow\*/);assert.ok(s.uniforms.uWind)
})
test('bad input is refused',()=>{
  assert.throws(()=>createGrove([levels.slice(0,2)],row,mats),RangeError);assert.throws(()=>createGrove([levels],[{at:[0,0,0],tree:4}],mats),RangeError);assert.throws(()=>createGrove([levels],row),RangeError)
})
const drawn=g=>g.group.children.reduce((n,m)=>n+m.count,0)/2,shadowed=g=>g.group.children.reduce((n,m)=>{m.onBeforeShadow();n+=m.count;m.onAfterShadow();return n},0)/2
const look=(x,z,turn)=>{const c=eye(x,z);c.rotation.y=turn;c.updateMatrixWorld();return c}
test('culling draws the trees in view and leaves the shadows whole',()=>{
  const g=createGrove([levels],row,{...mats,cull:true}),c=look(-10,0,-Math.PI/2);assert.equal(g.update(c),30);assert.equal(drawn(g),30)
  c.rotation.y=Math.PI/2;assert.equal(g.update(c),0,'turning changes no detail');assert.ok(drawn(g)<=1);assert.equal(shadowed(g),30)
  c.rotation.y=-Math.PI/2;g.update(c);assert.equal(drawn(g),30);g.dispose()
})
test('no tree in the picture is missing between two sortings',()=>{
  const ring=Array.from({length:400},(_,i)=>({at:[Math.cos(i*2.4)*(6+i*.5),0,Math.sin(i*2.4)*(6+i*.5)]})),g=createGrove([levels],ring,{...mats,cull:true}),c=eye(0),f=new Frustum(),v=new Vector3(),where=new Matrix4()
  g.group.position.set(3,-2,5);g.group.rotation.y=.7;let least=400
  for(let i=0;i<240;i++){
    c.rotation.set(Math.sin(i*.05)*.3,i*.021,0,'YXZ');c.position.set(Math.sin(i*.09)*4,2,Math.cos(i*.07)*4);g.update(c);f.setFromProjectionMatrix(new Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
    const has=new Set();for(const m of g.group.children.filter((_,k)=>k%2))for(let k=0;k<m.count;k++){m.getMatrixAt(k,where);v.setFromMatrixPosition(where);has.add(ring.findIndex(p=>Math.hypot(p.at[0]-v.x,p.at[2]-v.z)<.01))}
    for(const [k,p] of ring.entries()){v.set(...p.at).applyMatrix4(g.group.matrixWorld);if(f.containsPoint(v))assert.ok(has.has(k),`picture ${i}`)}
    least=Math.min(least,drawn(g))
  }
  assert.ok(least<200,`${least} of 400`);g.dispose()
})
test('another lens is noticed without moving',()=>{
  const g=createGrove([levels],row.map(p=>({at:[p.at[0]-75,0,-60]})),{...mats,cull:true}),c=eye(0);c.fov=8;c.updateProjectionMatrix();g.update(c);const few=drawn(g);c.fov=80;c.updateProjectionMatrix();g.update(c);assert.ok(drawn(g)>few);g.dispose()
})
test('a species can bring its own materials',()=>{
  const bark=new MeshStandardMaterial({roughness:.4}),own=levels.map(l=>({...l,wood:bark})),g=createGrove([levels,own],[{at:[0,0,0]},{at:[3,0,0],tree:1}],mats),m=g.group.children.map(c=>c.material)
  assert.equal(m[0].roughness,1);assert.equal(m[6].roughness,.4);assert.equal(m[1],m[7],'shared leaves share a program');assert.equal(new Set(m).size,3);g.dispose()
  assert.throws(()=>createGrove([levels,own],row,{leaves}),RangeError)
})
