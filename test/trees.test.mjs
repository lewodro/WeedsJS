import test from 'node:test'
import assert from 'node:assert/strict'
import {MeshBasicMaterial} from 'three'
import {growConifer,growCypress,growTree,plantTrees,treeForms} from 'weedsjs/trees'

const triangles=t=>(t.leaves.attributes.position.count+(t.wood.index?.count??t.wood.attributes.position.count))/3
const box=g=>{g.computeBoundingBox();return g.boundingBox}

test('every form grows a finite crown on a stem that starts at the ground',()=>{
  for(const [name,f] of Object.entries(treeForms)){
    const t=growTree(name,{seed:3,detail:'low'})
    for(const g of [t.wood,t.leaves])for(const a of Object.values(g.attributes))assert.ok(a.count>0&&a.array.every(Number.isFinite),name)
    const w=box(t.wood),l=box(t.leaves)
    assert.ok(w.min.y<0&&w.min.y>-.3,name+' foot '+w.min.y)
    assert.ok(l.max.y>f.centre+f.crown[1]*.6&&l.max.y<f.centre+f.crown[1]*1.6,name+' top '+l.max.y)
    assert.ok(l.max.x<f.crown[0]*1.8&&l.min.x>-f.crown[0]*1.8,name+' width')
  }
})
test('a seed repeats a tree and another seed changes it',()=>{
  const of=seed=>growTree('apple',{seed,detail:'low'}).leaves.attributes.position.array.join()
  assert.equal(of(2),of(2));assert.notEqual(of(2),of(5))
})
test('low detail, density and blossom change the leaves',()=>{
  const full=growTree('apple',{seed:2}),low=growTree('apple',{seed:2,detail:'low'})
  assert.ok(triangles(low)<triangles(full)*.2)
  const mid=triangles(growTree('apple',{seed:2,detail:'mid'}));assert.ok(mid>triangles(low)*1.5&&mid<triangles(full)*.55,'mid '+mid)
  assert.ok(growTree('apple',{seed:2,detail:'low',density:.5}).leaves.attributes.position.count<low.leaves.attributes.position.count*.7)
  assert.equal(growTree('apple',{seed:2,density:0,detail:'low'}).leaves.attributes.position.count,0)
  assert.notDeepEqual(growTree('cherry',{seed:2,detail:'low',blossom:1}).leaves.attributes.color.array,growTree('cherry',{seed:2,detail:'low'}).leaves.attributes.color.array)
})
test('conifers stay light',()=>{
  const t=growConifer({height:20});assert.ok(triangles(t)<600);assert.ok(Math.abs(box(t.leaves).max.y-20)<1.5)
})
test('planting makes two draws for each tree in use',()=>{
  const m=new MeshBasicMaterial(),set=[growConifer(),growConifer({seed:2}),growConifer({seed:3})]
  const group=plantTrees(set,[{at:[0,0,0]},{at:[4,0,0],tree:2,scale:.5},{at:[8,0,1],tree:2}],{wood:m,leaves:m})
  assert.equal(group.children.length,4);assert.equal(group.children[2].count,2)
  assert.throws(()=>plantTrees(set,[{at:[0,0,0],tree:7}],{wood:m,leaves:m}),RangeError)
})
test('unknown forms and bad amounts are refused',()=>{
  assert.throws(()=>growTree('palm'),/Unknown tree form/);assert.throws(()=>growTree('pear',{density:-1}),RangeError)
})
test('a cypress is a slim closed column with a light version',()=>{
  const full=growCypress({seed:4,height:12,spread:1}),low=growCypress({seed:4,height:12,spread:1,detail:'low'}),l=box(full.leaves)
  for(const g of [full.wood,full.leaves,low.leaves])for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
  assert.ok(Math.abs(l.max.y-12)<.6,'top '+l.max.y);assert.ok(l.min.y>=.3);assert.ok(l.max.x<1.5&&l.max.x>.7)
  assert.ok(box(full.wood).min.y<0&&triangles(low)<triangles(full)*.15)
  const of=seed=>growCypress({seed,detail:'low'}).leaves.attributes.position.array.join()
  assert.equal(of(2),of(2));assert.notEqual(of(2),of(5))
  assert.throws(()=>growCypress({height:0}),RangeError);assert.throws(()=>growCypress({foot:99}),RangeError)
})
