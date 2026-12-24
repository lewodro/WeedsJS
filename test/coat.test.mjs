import test from 'node:test'
import assert from 'node:assert/strict'
import {DoubleSide,Matrix4,MeshStandardMaterial,Vector3} from 'three'
import {boxFaces,coatBlade,coatForms,createCoat,growCoat} from 'weedsjs/coat'

const face={width:4,height:3,seed:5},spots=c=>Array.from({length:c.count},(_,i)=>[...c.matrices.subarray(i*16+12,i*16+15)])

test('the coat is closed, repeatable and stays on its face',()=>{
  const a=growCoat({...face,depth:.2,clump:.5}),b=growCoat({...face,depth:.2,clump:.5}),p=spots(a)
  assert.deepEqual(a,b);assert.notDeepEqual(a.matrices,growCoat({...face,seed:6}).matrices);assert.ok(Math.abs(a.count/(12*300)-1)<.06)
  for(const [x,y,z] of p)assert.ok(x>=0&&x<=4&&y>=0&&y<=3&&z>=.02&&z<=.24)
  // No bare patch: every square of 20 cm holds leaves.
  const cells=new Set(p.map(([x,y])=>Math.floor(x*5)+','+Math.floor(y*5)));assert.equal(cells.size,20*15)
})
test('openings stay free and their margins are ragged',()=>{
  const o={x0:1,x1:2,y0:1,y1:2.2},inside=spots(growCoat({...face,openings:[o]})).filter(([x,y])=>x>o.x0&&x<o.x1&&y>o.y0&&y<o.y1),ragged=.12
  assert.ok(inside.length>0);for(const [x,y] of inside)assert.ok(Math.min(x-o.x0,o.x1-x,y-o.y0)<ragged*1.21||o.y1-y<ragged*2.41)
  assert.equal(growCoat({...face,allow:()=>0}).count,0)
})
test('a lower detail has fewer and larger leaves of the same cover',()=>{
  const area=c=>{const m=new Matrix4(),v=new Vector3();let s=0;for(let i=0;i<c.count;i++)s+=v.setFromMatrixScale(m.fromArray(c.matrices,i*16)).x**2;return s}
  const full=growCoat(face),low=growCoat({...face,detail:'low'});assert.ok(low.count<full.count*.2);assert.ok(Math.abs(area(low)/area(full)-1)<.15)
})
test('blades face outwards on both halves',()=>{
  for(const leaf of coatForms){
    const g=coatBlade(leaf,.1),p=g.attributes.position,a=new Vector3(),b=new Vector3(),c=new Vector3()
    for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1).sub(a);c.fromBufferAttribute(p,i+2).sub(a);assert.ok(b.cross(c).z>0,leaf+' '+i)}
  }
})
test('a clipped hedge is covered on five sides, leaves pointing out',()=>{
  const material=new MeshStandardMaterial({vertexColors:true,side:DoubleSide}),mesh=createCoat(boxFaces({length:3,width:.8,height:1}),{material,leaf:'box',size:.06,density:500,depth:.05})
  const m=new Matrix4(),p=new Vector3(),n=new Vector3(),near=[0,0,0,0,0]
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);p.setFromMatrixPosition(m);n.set(0,0,1).transformDirection(m)
    const out=[p.z-.4,-.4-p.z,-p.x,p.x-3,p.y-1],facing=[n.z,-n.z,-n.x,n.x,n.y],k=out.findIndex((d,j)=>d>=.0199&&facing[j]>.2);assert.ok(k>=0&&Math.max(...out)<.08);near[k]++
  }
  assert.ok(near.every(v=>v>300));assert.equal(mesh.material,material);assert.ok(mesh.boundingSphere.radius>1.5)
})
test('bad input is refused',()=>{
  assert.throws(()=>growCoat({width:0,height:1}),RangeError);assert.throws(()=>growCoat({...face,leaf:'moss'}),RangeError);assert.throws(()=>growCoat({...face,detail:'near'}),RangeError)
  assert.throws(()=>growCoat({...face,allow:()=>2}),RangeError);assert.throws(()=>createCoat([],{material:{}}),RangeError);assert.throws(()=>createCoat([face]),RangeError)
})
