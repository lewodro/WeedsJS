import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {createRowCrops,rowLevels} from 'weedsjs/rows'

const at=(x,y,z)=>{const c=new PerspectiveCamera(50,1.5,.1,500);c.position.set(x,y,z);return c}
const places=(f,crop=0)=>f.meshes[crop].flat().flatMap(m=>Array.from({length:m.count},(_,i)=>[...m.instanceMatrix.array.slice(i*16+12,i*16+15)])),key=p=>p.map(v=>v.toFixed(3)).join()
const cabbage=rowLevels('cabbage'),potato=rowLevels('potato')

test('levels get simpler with distance and reach the last limit',()=>{
  for(const levels of [cabbage,potato]){
    assert.equal(levels.at(-1).upTo,60)
    const n=levels.map(l=>l.geometries[0].index.count);n.forEach((v,i)=>i&&assert.ok(v<n[i-1]))
  }
  assert.equal(rowLevels('cabbage',{variants:[1]})[0].geometries.length,1)
  assert.throws(()=>rowLevels('nothing'),RangeError);assert.throws(()=>rowLevels('cabbage',{variants:[9]}),RangeError)
})
test('plants stand in straight drills on the ground of their own field',()=>{
  const f=createRowCrops({cull:false,crops:[{levels:cabbage,row:.6,step:.5,loose:0},{levels:potato,row:.7,step:.35}],sample(x,z,o){o.crop=x>0?0:1;o.y=x*.1}})
  f.update(at(0,1.7,0));const a=places(f),b=places(f,1);assert.ok(a.length>3000&&b.length>3000)
  for(const[x,y]of a){assert.ok(x>0&&Math.abs(y-x*.1)<1e-5);assert.ok(Math.abs(x/.6-Math.round(x/.6))<1e-3)}
  for(const p of b)assert.ok(p[0]<=0)
})
test('drills turn with their angle',()=>{
  const a=.5,f=createRowCrops({cull:false,crops:[{levels:cabbage,row:.6,step:.5,loose:0}],turn:a,sample(x,z,o){o.crop=0}});f.update(at(3,1.7,-8))
  for(const[x,,z]of places(f).slice(0,500)){const u=(x*Math.cos(a)-z*Math.sin(a))/.6;assert.ok(Math.abs(u-Math.round(u))<2e-3)}
})
test('walking away and back finds the same plants, small steps place nothing anew',()=>{
  const f=createRowCrops({cull:false,crops:[{levels:potato,row:.7,step:.35}],sample(x,z,o){o.crop=0;o.thin=.1}}),c=at(5,1.7,5)
  assert.equal(f.update(c),true);const first=places(f).map(key).sort();assert.equal(f.update(at(5.5,1.7,5)),false)
  f.update(at(90,1.7,-40));assert.ok(places(f).every(p=>Math.hypot(p[0]-90,p[2]+40)<70))
  f.update(c);assert.deepEqual(places(f).map(key).sort(),first)
})
test('missing plants, bare ground, height and budget',()=>{
  const make=(thin,crop=0)=>{const f=createRowCrops({cull:false,crops:[{levels:cabbage,row:.6,step:.5}],sample(x,z,o){o.crop=crop;o.thin=thin}});f.update(at(0,1.7,0));return f}
  const all=places(make(0)).length,half=places(make(.5)).length;assert.ok(Math.abs(half/all-.5)<.03);assert.equal(places(make(0,-1)).length,0)
  const f=make(0),tri=f.meshes[0].flat().reduce((n,m)=>n+m.count*m.geometry.index.count/3,0);assert.ok(tri<1.7e7,'triangles '+tri)
  f.update(at(0,80,0));assert.equal(f.group.visible,false)
})
test('refresh samples again, bad settings are refused',()=>{
  let crop=-1;const f=createRowCrops({cull:false,crops:[{levels:potato,row:.7,step:.35}],sample(x,z,o){o.crop=crop}}),c=at(0,1.7,0);f.update(c);assert.equal(places(f).length,0);crop=0;f.refresh();f.update(c);assert.ok(places(f).length>1000)
  assert.throws(()=>createRowCrops({cull:false,crops:[]}),RangeError);assert.throws(()=>createRowCrops({cull:false,crops:[{levels:potato,row:0,step:1}],sample(){}}),RangeError);assert.throws(()=>createRowCrops({cull:false,crops:[{levels:potato,row:1,step:1}]}),RangeError)
})
test('plants behind the camera are left out, turning brings them back',()=>{
  const make=cull=>createRowCrops({cull,crops:[{levels:potato,row:.7,step:.35}],sample(x,z,o){o.crop=0}}),c=at(0,1.7,0),all=make(false),some=make(true)
  const inView=(p,c)=>{const m=c.matrixWorld.elements,x=-m[8],z=-m[10],d=Math.hypot(p[0],p[2]);return(p[0]*x+p[2]*z)/d>Math.cos(Math.atan(Math.tan(50*Math.PI/360)*1.5))}
  all.update(c);some.update(c);assert.ok(places(some).length<places(all).length*.6)
  for(const turn of [0,.15,.9,3]){c.rotation.y=turn;some.update(c);const have=new Set(places(some).map(key));for(const p of places(all))if(inView(p,c))assert.ok(have.has(key(p)),'missing at '+turn)}
})
