import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {createTurf,createTurfWindow,turfRings} from 'weedsjs/turf'

const lookFrom=(x,y,z)=>{const c=new PerspectiveCamera(50,1.5,.1,500);c.position.set(x,y,z);c.lookAt(x+10,y-2,z);return c}

test('the window wraps round and samples only new ground',()=>{
  let calls=0
  const w=createTurfWindow((x,z,out)=>{calls++;out.y=x*2+z},{size:32,cell:.5})
  assert.equal(w.follow(3,-7),64*64);assert.equal(w.heightAt(5,-9),1);assert.equal(w.follow(3.5,-7),0)
  calls=0;const fresh=w.follow(9,-7);assert.equal(fresh,calls);assert.ok(fresh>0&&fresh<64*20,'sampled '+fresh)
  for(const [x,z] of [[9,-7],[20,-20],[-5,5]])assert.equal(w.heightAt(x,z),x*2+z)
  assert.equal(w.heightAt(200,0),null)
})
test('tiles are finite, thin out with distance and stay in budget',()=>{
  const turf=createTurf({sample(x,z,o){o.y=1}})
  turf.rings.forEach((m,i)=>{
    const g=m.geometry
    for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
    assert.ok(Math.max(...g.index.array.slice(-60))<g.attributes.position.count)
    assert.ok(g.attributes.position.array.every((v,k)=>k%3===1||v>=0&&v<=turfRings[i].tile))
  })
  turf.update(lookFrom(0,2.7,0));const count=turf.rings.reduce((n,m)=>n+m.count*m.geometry.index.count/3,0)
  assert.ok(count>1e5&&count<2.5e6,'triangles '+count);turf.dispose()
})
test('only tiles in front of the camera are drawn and high cameras hide the grass',()=>{
  const turf=createTurf({ceiling:30}),all=turf.rings.map(m=>m.instanceMatrix.count)
  turf.update(lookFrom(500,1.7,-320));turf.rings.forEach((m,i)=>assert.ok(m.count>0&&m.count<all[i]*.6))
  const e=turf.rings[2].instanceMatrix.array;assert.ok(Math.abs(e[12]-500)<130)
  turf.update(lookFrom(500,45,-320));assert.equal(turf.group.visible,false)
})
test('refresh samples the ground again',()=>{
  let y=0,seen=0;const turf=createTurf({sample(x,z,o){o.y=y;seen++}}),c=lookFrom(0,2,0)
  turf.update(c);seen=0;turf.update(c);assert.equal(seen,1);turf.refresh();turf.update(c);assert.ok(seen>1000)
})
test('bad settings are refused',()=>{assert.throws(()=>createTurf({height:0}),RangeError);assert.throws(()=>createTurf({rings:[]}),RangeError)})
test('tiles without grass are skipped, those with a corner of it stay',()=>{
  const drawn=turf=>turf.rings.map(m=>m.count),bare=createTurf({sample(x,z,o){o.cover=0}});bare.update(lookFrom(0,1.7,0));assert.deepEqual(drawn(bare).slice(0,2),[0,0])
  const half=createTurf({sample(x,z,o){o.cover=z>0?1:0}}),full=createTurf(),c=lookFrom(0,1.7,0);half.update(c);full.update(c)
  half.rings.forEach((m,i)=>{
    assert.ok(m.count>0&&m.count<full.rings[i].count,'ring '+i)
    const T=turfRings[i].tile,at=r=>new Set(Array.from({length:r.count},(_,k)=>r.instanceMatrix.array[k*16+12]+','+r.instanceMatrix.array[k*16+14])),kept=at(m)
    for(const k of at(full.rings[i]))if(+k.split(',')[1]+T>0)assert.ok(kept.has(k),'ring '+i+' lost '+k)
  })
  let grows=0;const later=createTurf({sample(x,z,o){o.cover=grows}});later.update(c);grows=1;later.refresh();later.update(c);assert.ok(later.rings[0].count>0)
})
test('corn keeps the rows of its ear in every ring',()=>{
  const corn=createTurf({height:1.1,ear:{from:.88,width:.006}}),from=.88
  corn.rings.forEach((m,i)=>{const y=new Set(Array.from(m.geometry.attributes.position.array).filter((v,k)=>k%3===1).map(v=>+v.toFixed(3)));assert.ok(y.has(0)&&y.has(1));if(turfRings[i].parts>1)assert.ok([...y].some(v=>v>=from&&v<1))})
  assert.throws(()=>createTurf({ear:{from:1.2,width:.01}}),RangeError)
})
