import assert from 'node:assert/strict'
import test from 'node:test'
import {coniferForms,createNeedleTexture,growNeedleTree,growNeedleTufts,needlePixels} from '../src/conifers.js'

const box=g=>{g.computeBoundingBox();return g.boundingBox},triangles=t=>(t.wood.attributes.position.count+t.leaves.attributes.position.count)/3
test('every conifer keeps its height and gets lighter with distance',()=>{
  for(const form of Object.keys(coniferForms)){
    const [full,mid,low]=['full','mid','low'].map(detail=>growNeedleTree(form,{seed:3,height:15,detail}))
    for(const t of [full,mid,low]){
      for(const g of [t.wood,t.leaves])for(const a of Object.values(g.attributes))assert.ok(a.count>0&&a.array.every(Number.isFinite),form)
      const b=box(t.leaves);assert.ok(Math.abs(b.max.y-15)<1.5,form+' top '+b.max.y);assert.ok(box(t.wood).min.y<0,form+' foot')
      assert.ok(t.leaves.attributes.uv.array.every(v=>v>=0&&v<=1))
    }
    assert.ok(triangles(full)<45000&&triangles(mid)<triangles(full)*.3&&triangles(low)<1600,form+' '+[full,mid,low].map(triangles))
    const a=box(full.leaves),b=box(low.leaves);assert.ok(b.max.x<a.max.x*1.6&&b.max.x>a.max.x*.6,form+' width '+a.max.x+' '+b.max.x)
  }
})
test('a pine has a bare stem, a spruce is clothed to the ground',()=>{
  assert.ok(box(growNeedleTree('pine',{height:16}).leaves).min.y>4);assert.ok(box(growNeedleTree('spruce',{height:16}).leaves).min.y<1.2)
})
test('the same seed grows the same tree',()=>{
  const of=seed=>growNeedleTree('larch',{seed,detail:'low'}).leaves.attributes.position.array.join()
  assert.equal(of(2),of(2));assert.notEqual(of(2),of(5))
})
test('smaller pictures keep the coverage of the needles',()=>{
  for(const form of Object.keys(coniferForms)){
    const {mipmaps,width}=needlePixels(form,{size:256}),share=m=>{let n=0;for(let i=3;i<m.data.length;i+=4)n+=m.data[i]>102;return n/(m.width*m.height)}
    assert.equal(width,256);assert.equal(mipmaps.length,9);assert.equal(mipmaps.at(-1).width,1)
    const s=share(mipmaps[0]);assert.ok(s>.08&&s<.7,form+' '+s);for(const m of mipmaps.slice(1,5))assert.ok(Math.abs(share(m)-s)<.05,form+' '+m.width+' '+share(m)+' '+s)
  }
  const t=createNeedleTexture('fir',{size:64});assert.equal(t.mipmaps.length,7);assert.equal(t.generateMipmaps,false)
})
test('unknown forms and bad amounts are refused',()=>{
  assert.throws(()=>growNeedleTree('palm'),/Unknown conifer form/);assert.throws(()=>growNeedleTree('fir',{height:0}),RangeError);assert.throws(()=>growNeedleTree('fir',{detail:'tiny'}),/Unknown conifer detail/)
  assert.throws(()=>needlePixels('oak'),RangeError);assert.throws(()=>needlePixels('fir',{size:300}),RangeError)
})
test('needle brushes stand on the shoots of any tree',()=>{
  const shoots=Array.from({length:40},(_,i)=>({position:[i,2,0],quaternion:[0,0,0,1],size:[.2,.3]})),g=growNeedleTufts(shoots,{planes:3}),b=box(g)
  assert.equal(g.attributes.position.count,40*3*6);assert.equal(g.userData.shootIndex.length,120)
  assert.ok(Math.abs(b.min.y-2)<1e-5&&Math.abs(b.max.y-2.3)<1e-5&&b.min.x>=-.1001&&b.max.x<=39.1001)
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
  const side=shoots.map(s=>({...s,quaternion:[0,0,-Math.SQRT1_2,Math.SQRT1_2]}));assert.ok(box(growNeedleTufts(side,{rise:1})).max.y>box(growNeedleTufts(side)).max.y+.05)
  const few=growNeedleTufts(shoots,{keep:.5}).attributes.position.count;assert.ok(few>0&&few<720)
  assert.deepEqual(growNeedleTufts(shoots,{seed:4}).attributes.position.array,growNeedleTufts(shoots,{seed:4}).attributes.position.array)
  assert.equal(growNeedleTufts([]).attributes.position.count,0)
  for(const o of [{planes:0},{keep:0},{scale:-1},{rise:2}])assert.throws(()=>growNeedleTufts(shoots,o),RangeError)
  assert.throws(()=>growNeedleTufts({}),TypeError)
  const {mipmaps}=needlePixels('tuft',{size:256});assert.equal(mipmaps.length,9);assert.ok(mipmaps[0].data.some((v,i)=>i%4===3&&v>200))
})
