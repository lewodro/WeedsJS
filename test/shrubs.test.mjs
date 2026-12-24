import test from 'node:test'
import assert from 'node:assert/strict'
import {MeshBasicMaterial} from 'three'
import {growShrub,shrubForms} from 'weedsjs/shrubs'
import {plantTrees} from 'weedsjs/trees'

const count=s=>s.leaves.attributes.position.count/3
const box=g=>{g.computeBoundingBox();return g.boundingBox}

test('every form grows finite, stands on the ground and gets lighter with each level',()=>{
  for(const name of Object.keys(shrubForms)){
    const [full,mid,low]=['full','mid','low'].map(detail=>growShrub(name,{seed:3,detail}))
    for(const s of [full,mid,low])for(const g of [s.wood,s.leaves])for(const a of Object.values(g.attributes))assert.ok(a.count>0&&a.array.every(Number.isFinite),name)
    assert.ok(count(full)>count(mid)*2.5&&count(mid)>count(low)*2,name);assert.ok(count(full)<170000&&count(low)<9000,name+' '+count(full)+' '+count(low))
    const w=box(full.wood),l=box(full.leaves),h=box(low.leaves).max.y;assert.ok(w.min.y<0&&w.min.y>-.3,name);assert.ok(l.min.y>-.12,name+' leaves in the ground '+l.min.y);assert.ok(Math.abs(h/l.max.y-1)<.35,name+' height '+h+' '+l.max.y)
  }
})
test('faces turn towards their shading normal',()=>{
  const {position:p,normal:n}=growShrub('azalea',{detail:'mid'}).leaves.attributes
  for(let i=0;i<p.count;i+=3){
    const v=k=>[p.getX(i+k),p.getY(i+k),p.getZ(i+k)],[a,b,c]=[v(0),v(1),v(2)],u=b.map((x,j)=>x-a[j]),w=c.map((x,j)=>x-a[j])
    const cross=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];assert.ok(cross[0]*n.getX(i)+cross[1]*n.getY(i)+cross[2]*n.getZ(i)>-1e-7)
  }
})
test('bloom adds flowers and the colour can change',()=>{
  const bare=growShrub('rhododendron',{detail:'mid',bloom:0}),red=growShrub('rhododendron',{detail:'mid',bloomColour:0xff0000}),full=growShrub('rhododendron',{detail:'mid'})
  assert.ok(count(full)>count(bare)*1.1);assert.equal(count(full),count(red));assert.notDeepEqual(full.leaves.attributes.color.array,red.leaves.attributes.color.array)
})
test('a seed repeats a shrub and another seed changes it',()=>{
  const of=seed=>growShrub('heath',{seed,detail:'low'}).leaves.attributes.position.array.join();assert.equal(of(2),of(2));assert.notEqual(of(2),of(5))
})
test('shrubs are planted like trees',()=>{
  const m=new MeshBasicMaterial();assert.equal(plantTrees([growShrub('wildRose',{detail:'low'})],[{at:[0,0,0]},{at:[2,0,0]}],{wood:m,leaves:m}).children[0].count,2)
})
test('unknown forms, levels and amounts are refused',()=>{
  assert.throws(()=>growShrub('cactus'),/Unknown shrub form/);assert.throws(()=>growShrub('azalea',{detail:'tiny'}),RangeError);assert.throws(()=>growShrub('azalea',{bloom:2}),RangeError)
})
test('canes arch out of the bramble and come down again',()=>{
  const wide=box(growShrub('bramble',{detail:'mid'}).wood),tight=box(growShrub('bramble',{detail:'mid',form:{whips:undefined}}).wood)
  assert.ok(wide.max.x-wide.min.x>(tight.max.x-tight.min.x)+.4);assert.ok(wide.min.y>-.3&&wide.max.y<2.2)
})
test('the far level keeps outline and colour with few triangles',()=>{
  for(const name of Object.keys(shrubForms)){
    const low=growShrub(name,{seed:3,detail:'low'}),far=growShrub(name,{seed:3,detail:'far'}),a=box(low.leaves),b=box(far.leaves)
    assert.ok(count(far)+far.wood.attributes.position.count/3<700,name);assert.ok(b.min.y>=0)
    for(const k of ['x','y','z'])assert.ok(Math.abs((b.max[k]-b.min[k])/(a.max[k]-a.min[k])-1)<.3,name+' '+k)
    const mean=s=>[0,1,2].map(k=>{const c=s.leaves.attributes.color;let m=0;for(let i=0;i<c.count;i++)m+=c.getComponent(i,k)/c.count;return m}),p=mean(low),q=mean(far)
    p.forEach((x,k)=>assert.ok(Math.abs(x-q[k])<.05,name+' colour'))
  }
})
