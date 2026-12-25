import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import {createPalmateTexture,createPalmateWind,crownLight,growPalmateLeaves,palmatePixels} from '../src/palmate.js'

const shoots=Array.from({length:400},(_,i)=>{const a=i*2.4,y=1-(i+.5)/200,q=Math.sqrt(1-y*y),r=i%4?2:.4;return{position:[Math.cos(a)*q*r,4+y*r,Math.sin(a)*q*r],quaternion:[0,0,0,1],size:[.4,.4]}}),points=g=>g.attributes.position.count
test('the picture keeps its coverage in the smaller levels',()=>{
  const {data,mipmaps,width,height}=palmatePixels({size:128}),share=m=>{let n=0;for(let i=3;i<m.data.length;i+=4)n+=m.data[i]>107;return n/(m.width*m.height)}
  assert.equal(width,256);assert.equal(height,128);assert.equal(data.length,256*128*4);assert.equal(mipmaps.length,9);assert.deepEqual([mipmaps.at(-1).width,mipmaps.at(-1).height],[1,1])
  const s=share(mipmaps[0]);assert.ok(s>.25&&s<.7,'coverage '+s);for(const m of mipmaps.slice(1,5))assert.ok(Math.abs(share(m)-s)<.05,m.width+' '+share(m)+' '+s)
  const t=createPalmateTexture({size:32});assert.equal(t.generateMipmaps,false);assert.equal(t.mipmaps.length,7)
})
test('leaflets are widest beyond their middle',()=>{
  const {data,width}=palmatePixels({size:256,teeth:0}),row=y=>{let n=0;for(let x=60;x<196;x++)n+=data[(y*width+x)*4+3]>128;return n}
  assert.ok(row(200)>row(130)*.45);assert.ok(row(248)<row(200))
})
test('leaves inside a crown see less sky, those outside look outwards',()=>{
  const light=crownLight(shoots),mean=f=>{const a=light.filter((_,i)=>f(i));return a.reduce((s,l)=>s+l.open,0)/a.length}
  assert.equal(light.length,shoots.length);assert.ok(light.every(l=>l.open>=0&&l.open<=1&&Math.abs(Math.hypot(...l.toward)-1)<1e-6));assert.ok(mean(i=>i%4)>mean(i=>i%4===0)+.05)
  const out=light.reduce((s,l,i)=>s+(i%4?l.toward[0]*shoots[i].position[0]+l.toward[2]*shoots[i].position[2]:0),0);assert.ok(out>0)
})
test('levels share their leaves and get lighter',()=>{
  const full=growPalmateLeaves(shoots,{cells:4}),mid=growPalmateLeaves(shoots),few=growPalmateLeaves(shoots,{keep:.4,cells:1})
  assert.equal(points(full),400*32*3);assert.equal(points(mid),400*8*3);assert.ok(points(few)<points(mid)*.15);assert.equal(few.userData.shootIndex.length,points(few)/3)
  const all=new Set(growPalmateLeaves(shoots,{keep:.7,cells:1}).userData.shootIndex);assert.ok(few.userData.shootIndex.every(i=>all.has(i)))
  for(const g of [full,mid,few]){for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite));assert.ok(g.attributes.uv.array.every(v=>v>=0&&v<=1))}
  assert.deepEqual(growPalmateLeaves(shoots,{seed:3}).attributes.position.array,growPalmateLeaves(shoots,{seed:3}).attributes.position.array);assert.equal(points(growPalmateLeaves([])),0)
})
test('bad amounts are refused',()=>{
  for(const o of [{size:100},{leaflets:6},{widest:1},{breadth:0},{teeth:1}])assert.throws(()=>palmatePixels(o),RangeError)
  for(const o of [{keep:0},{scale:-1},{face:2},{droop:-1},{cells:3},{light:[]}])assert.throws(()=>growPalmateLeaves(shoots,o),RangeError)
  assert.throws(()=>growPalmateLeaves({}),TypeError);assert.throws(()=>crownLight(shoots,{cell:0}),RangeError)
  for(const o of [{cell:Infinity},{reach:Infinity},{block:Infinity},{block:NaN}])assert.throws(()=>crownLight(shoots.slice(0,2),o),RangeError,JSON.stringify(o))
})
test('the wind moves the tips and keeps what the material had',()=>{
  const m=new THREE.MeshStandardMaterial();let seen=0;m.onBeforeCompile=s=>{seen++;s.uniforms.mine={value:1}}
  const w=createPalmateWind(m,{strength:.4}),s={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:''};m.onBeforeCompile(s)
  assert.equal(seen,1);assert.ok(s.uniforms.mine&&s.uniforms.uPalmTime);assert.ok(s.vertexShader.includes('#include <begin_vertex>')&&s.vertexShader.includes('palmTip'));assert.match(m.customProgramCacheKey(),/palmate-wind$/)
  w.update(3,1);assert.equal(s.uniforms.uPalmTime.value,3);assert.equal(s.uniforms.uPalmWind.value.z,1)
  assert.throws(()=>createPalmateWind(m,{strength:9}),RangeError);assert.throws(()=>createPalmateWind({}),TypeError)
})
test('the wind is patched once and its settings can change',()=>{
  const m=new THREE.MeshStandardMaterial(),a=createPalmateWind(m,{strength:.4,direction:[0,2]}),b=createPalmateWind(m)
  assert.equal(a,b);assert.equal(a.uniforms.uPalmWind.value.z,.4);assert.deepEqual([a.uniforms.uPalmWind.value.x,a.uniforms.uPalmWind.value.y],[0,1])
  const c=createPalmateWind(m,{strength:1.2,direction:[3,4]});assert.equal(c,a);assert.equal(a.uniforms.uPalmWind.value.z,1.2);assert.equal(a.uniforms.uPalmWind.value.w,.045)
  assert.deepEqual([a.uniforms.uPalmWind.value.x,a.uniforms.uPalmWind.value.y],[.6,.8])
  const s={uniforms:{},vertexShader:'#include <common>\n#include <begin_vertex>',fragmentShader:''};m.onBeforeCompile(s)
  assert.equal(s.vertexShader.match(/uniform float uPalmTime/g).length,1);assert.equal(s.vertexShader.match(/transformed \+= \(normal \* palmTurn/g).length,1);assert.equal(s.vertexShader.match(/float palmTip =/g).length,1)
  assert.match(m.customProgramCacheKey(),/palmate-wind$/)
})
test('malformed wind directions are refused',()=>{
  for(const direction of [[1],[1,0,0],[Infinity,0],[0,0],[NaN,1],['1',0],null,'x'])assert.throws(()=>createPalmateWind(new THREE.MeshStandardMaterial(),{direction}),RangeError,String(direction))
  for(const o of [{strength:Infinity},{strength:NaN},{lift:-1},{lift:NaN}])assert.throws(()=>createPalmateWind(new THREE.MeshStandardMaterial(),o),RangeError)
})
