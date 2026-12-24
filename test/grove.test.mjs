import test from 'node:test'
import assert from 'node:assert/strict'
import {MeshStandardMaterial,PerspectiveCamera} from 'three'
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
