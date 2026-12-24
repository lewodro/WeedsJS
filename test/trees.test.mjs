import test from 'node:test'
import assert from 'node:assert/strict'
import {MeshBasicMaterial,Vector3} from 'three'
import {growConifer,growCypress,growPollard,growTree,plantTrees,treeForms} from 'weedsjs/trees'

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
  assert.throws(()=>growCypress({height:0}),RangeError);assert.throws(()=>growCypress({foot:99}),RangeError);assert.throws(()=>growCypress({detail:'tiny'}),/Unknown tree detail/)
  assert.ok(triangles(growCypress({height:12,detail:'horizon'}))<620)
})
test('far trees keep the outline with a few hundred triangles',()=>{
  for(const name of Object.keys(treeForms)){
    const low=growTree(name,{seed:4,detail:'low'}),far=growTree(name,{seed:4,detail:'far'}),a=box(low.leaves),b=box(far.leaves)
    for(const g of [far.wood,far.leaves])for(const v of Object.values(g.attributes))assert.ok(v.count>0&&v.array.every(Number.isFinite),name)
    assert.ok(triangles(far)<700&&triangles(far)<triangles(low)*.35,name+' '+triangles(far))
    for(const k of ['x','y','z'])assert.ok(Math.abs(b.max[k]-a.max[k])<(a.max[k]-a.min[k])*.22,name+' '+k+' '+b.max[k]+' '+a.max[k])
    assert.ok(box(far.wood).min.y<0,name+' foot')
  }
  assert.equal(growTree('apple',{seed:4,detail:'far',density:0}).leaves.attributes.position.count,0)
  assert.throws(()=>growTree('apple',{detail:'tiny'}),/Unknown tree detail/)
  const c=growCypress({height:12,detail:'far'});assert.ok(triangles(c)<620,'cypress '+triangles(c));assert.ok(Math.abs(box(c.leaves).max.y-12)<1.2)
})
test('fruit hangs in the crown and joins the leaf geometry',()=>{
  for(const form of ['apple','pear','cherry','citrus']){
    const bare=growTree(form,{seed:4,detail:'low'}),ripe=growTree(form,{seed:4,detail:'low',fruit:.5}),count=bare.leaves.attributes.position.count
    assert.ok(ripe.leaves.attributes.position.count>count,form)
    assert.deepEqual(ripe.leaves.attributes.position.array.slice(0,count*3),bare.leaves.attributes.position.array)
    for(const a of Object.values(ripe.leaves.attributes))assert.equal(a.count,ripe.leaves.attributes.position.count)
    // Outward faces: the winding agrees with the normals.
    const p=ripe.leaves.attributes.position.array,n=ripe.leaves.attributes.normal.array;let out=0,all=0
    for(let i=count*3;i<p.length;i+=9){const u=[p[i+3]-p[i],p[i+4]-p[i+1],p[i+5]-p[i+2]],v=[p[i+6]-p[i],p[i+7]-p[i+1],p[i+8]-p[i+2]];all++;if((u[1]*v[2]-u[2]*v[1])*n[i+3]+(u[2]*v[0]-u[0]*v[2])*n[i+4]+(u[0]*v[1]-u[1]*v[0])*n[i+5]>0)out++}
    assert.ok(out/all>.95,form+' '+out/all)
  }
  assert.throws(()=>growTree('poplar',{fruit:.2}),/bears no fruit/);assert.throws(()=>growTree('apple',{fruit:-1}),RangeError)
})
test('a pollard is a sheaf of rods on a short trunk',()=>{
  const of=o=>growPollard({seed:3,height:4.4,trunk:1.7,...o}),full=of(),far=of({detail:'far'}),bare=of({density:0})
  for(const t of [full,far])for(const g of [t.wood,t.leaves])for(const a of Object.values(g.attributes))assert.ok(a.count>0&&a.array.every(Number.isFinite))
  const w=box(full.wood),l=box(full.leaves)
  assert.ok(w.min.y<0&&w.min.y>-.3);assert.ok(Math.abs(l.max.y-4.4)<.5,'top '+l.max.y);assert.ok(l.min.y>1.7,'no leaves on the trunk '+l.min.y)
  assert.ok(l.max.x<2.6&&l.max.x>.7,'width '+l.max.x);assert.equal(bare.leaves.attributes.position.count,0)
  assert.ok(triangles(far)<900&&triangles(far)<triangles(full)*.08,'far '+triangles(far)+' full '+triangles(full))
  assert.deepEqual(of().leaves.attributes.position.array,full.leaves.attributes.position.array)
  assert.throws(()=>of({trunk:9}),RangeError);assert.throws(()=>of({detail:'none'}),RangeError);assert.throws(()=>of({rods:0}),RangeError)
})
test('a plane tree has lobed leaves and patchy bark',()=>{
  const plane=growTree('plane',{seed:2,detail:'mid'}),plain=growTree('plane',{seed:2,detail:'mid',form:{lobes:0,flakes:undefined}})
  const tones=g=>{const a=g.attributes.color.array,s=new Set();for(let i=0;i<a.length;i+=3)s.add((a[i]/a[i+2]).toFixed(2));return s.size}
  assert.ok(tones(plane.wood)>3);assert.ok(tones(plain.wood)<3)
  assert.ok(plane.leaves.attributes.position.count>plain.leaves.attributes.position.count)
  assert.deepEqual(plane.wood.attributes.position.array,plain.wood.attributes.position.array)
  const full=triangles(growTree('plane',{seed:2}));assert.ok(full<190000,'full '+full)
  assert.throws(()=>growTree('plane',{form:{lobes:1.5}}),RangeError)
})
test('simple levels draw sprays of small leaves at the cost of one blade',()=>{
  const blade=o=>{const p=growTree('broad',{seed:3,...o}).leaves.attributes.position,v=[0,1,2].map(()=>new Vector3()),l=[];for(let i=0;i<p.count;i+=3){v.forEach((a,k)=>a.fromBufferAttribute(p,i+k));l.push(Math.max(v[0].distanceTo(v[1]),v[1].distanceTo(v[2]),v[2].distanceTo(v[0])))}return{n:p.count,mean:l.reduce((a,b)=>a+b)/l.length}}
  for(const detail of['mid','low']){const fine=blade({detail}),plain=blade({detail,form:{spray:0}});assert.ok(fine.mean<plain.mean*.8,detail+' '+fine.mean+' '+plain.mean);assert.ok(Math.abs(fine.n/plain.n-1)<.1,detail+' '+fine.n+' '+plain.n)}
  assert.throws(()=>growTree('apple',{form:{spray:1.5}}),RangeError)
})
test('leaves of every level face the way their normals point',()=>{
  for(const [form,detail] of [...['full','mid','low','far','horizon'].map(d=>['broad',d]),['plane','full'],['plane','mid']]){
    const g=growTree(form,{seed:3,detail}).leaves,p=g.attributes.position,n=g.attributes.normal,[a,b,c,m]=[0,1,2,3].map(()=>new Vector3());let right=0
    for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);if(b.cross(c).dot(m.fromBufferAttribute(n,i))>0)right++}
    assert.ok(right/(p.count/3)>.6,form+' '+detail+' '+right/(p.count/3))
  }
})
test('horizon lumps keep the outline of the form with 86 triangles',()=>{
  for(const name of ['willow','alder','oak','poplar']){
    const f=treeForms[name],t=growTree(name,{seed:3,detail:'horizon'}),far=box(growTree(name,{seed:3,detail:'far'}).leaves),l=box(t.leaves)
    assert.equal(triangles(t),86,name)
    for(const g of [t.wood,t.leaves])for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite),name)
    assert.ok(Math.abs(l.max.y-far.max.y)<f.crown[1]*.6,name+' top');assert.ok(l.min.y>=0,name+' foot')
  }
  assert.deepEqual(growTree('oak',{seed:2,detail:'horizon'}).leaves.attributes.position.array,growTree('oak',{seed:2,detail:'horizon'}).leaves.attributes.position.array)
})
