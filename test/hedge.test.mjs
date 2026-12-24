import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera} from 'three'
import {createHedge} from 'weedsjs'
import {getHedgePlan,hedgeProfiles,getPlantData,getPlantTemplate,getStandData,createPlantGeometry} from 'weedsjs/geometry'

const gate={path:[[-3,1],[3,1],[3,-2],[-3,-2]],width:.49,closed:true,
  cornerRadius:.42,gaps:[{segment:0,from:1.9,to:4.1}],seed:713}
const tiers=['near','mid','far','stand']
const bytes=d=>d.index.byteLength+Object.values(d.attributes).reduce((n,a)=>n+a.byteLength,0)

function core(d){
  const vertices=new Set()
  const {position,organ}=d.attributes
  for(let i=0;i<organ.length;i++)if(organ[i]===0)vertices.add(position.subarray(i*3,i*3+3).join('/'))
  return vertices
}

test('closed runs meet at sharp and rounded corners, including mixed detail tiers on slopes',()=>{
  for(const cornerRadius of [0,.45]){
    const plan=getHedgePlan({...gate,cornerRadius,heightAt:(x,z)=>.054*x-.08*z})
    const joints=plan.spans.map(({index})=>core(getPlantData('boxHedge',{plan,span:index,lod:tiers[index%4]})))
    assert.equal(plan.spans.filter(s=>s.endCap).length,1)
    assert.equal(plan.spans.filter(s=>s.startCap).length,1)
    for(const [i,s] of plan.spans.entries()){
      const next=joints[(i+1)%joints.length]
      const shared=[...joints[i]].filter(k=>next.has(k))
      if(s.endCap)assert.equal(shared.length,0)
      else assert.ok(shared.length>=9,'open seam at '+i)
    }
  }
})

test('the opening stays empty at the cut planes, including leaves and merged gaps',()=>{
  for(const species of ['boxHedge','yewHedge','hornbeamHedge']){
    const plan=getHedgePlan({...gate,species,gaps:[{segment:0,from:2.1,to:4.1},{segment:0,from:1.9,to:2.9}]})
    let last=Infinity
    for(const lod of tiers){
      const d=getPlantData(species,{plan,lod})
      assert.ok(bytes(d)<last)
      last=bytes(d)
      let cursor=0
      for(const {start,count,index,bounds:{min,max}} of d.spans){
        assert.equal(start,cursor)
        cursor+=count
        assert.ok(count>0)
        for(const v of d.index.subarray(start,cursor)){
          const p=d.attributes.position,k=v*3
          for(let j=0;j<3;j++)assert.ok(p[k+j]>=min[j]-1e-6&&p[k+j]<=max[j]+1e-6)
          if(plan.spans[index].segment===0)assert.ok(Math.abs(p[k])>=1.09999)
        }
      }
      assert.equal(cursor,d.index.length)
      if(lod==='stand')assert.ok(d.index.length/3<(plan.looseness?1300:500))
    }
    const empty=getPlantData(species,{plan,lod:'mid',growth:0})
    assert.ok(empty.spans.every(s=>!s.count&&!s.start))
  }
})

test('edits leave unrelated spans byte-identical, and a prepared span needs no terrain callbacks',()=>{
  const path=[[0,0],[2,0],[2,2],[4,2],[4,4],[6,4]]
  let samples=0
  const options={path,seed:316,width:.44,heightAt:(x,z)=>{samples++;return .1*Math.sin(x+z)}}
  const before=getHedgePlan(options)
  const after=getHedgePlan({...options,path:[...path.slice(0,-1),[6,5]]})
  assert.ok(after.spans.some((s,i)=>s.key!==before.spans[i].key))
  const n=samples
  for(const {index:span,key} of before.spans.filter(s=>s.segment<=2)){
    assert.equal(after.spans[span].key,key)
    const a=getPlantData('boxHedge',{plan:before,span,lod:'mid'})
    const b=getPlantData('boxHedge',{plan:after,span,lod:'mid'})
    assert.deepEqual(a,b)
    assert.equal(a.spans[0].start,0)
    assert.equal(a.spans[0].count,a.index.length)
  }
  assert.equal(samples,n)
  const g=createPlantGeometry('boxHedge',{plan:after,span:0,lod:'far'})
  assert.equal(g.userData.spans[0].key,after.spans[0].key)
  g.dispose()
})

test('topiary shares its footprint and contact height through the full detail range',()=>{
  for(const shape of ['ball','cone']){
    const plan=getHedgePlan({shape,species:'yewHedge',width:.75,center:[2,3],heightAt:()=>.31})
    let last=Infinity
    for(const lod of tiers){
      const d=getPlantTemplate('yewHedge',{plan,lod})
      const p=d.attributes.position
      assert.ok(d.count<last)
      last=d.count
      let min=Infinity,top=-Infinity
      for(let i=0;i<p.count;i++){
        assert.ok(Math.hypot(p.getX(i)-2,p.getZ(i)-3)<=.375001)
        min=Math.min(min,p.getY(i));top=Math.max(top,p.getY(i))
      }
      assert.ok(Math.abs(min-.31)<1e-6&&Math.abs(top-.31-plan.height)<.055)
    }
  }
  let n=0
  const stand=getStandData('boxHedge',{shape:'ball',roots:[{x:0,z:0},{x:2,z:3}],heightAt:()=>{n++;return 6}})
  assert.equal(n,2)
  assert.equal(stand.bounds.min[1],6)
})

test('a standard carries its clipped crown on a clear, still stem',()=>{
  for(const shape of ['ball','cone']){
    const free=getHedgePlan({shape,width:.5})
    assert.equal(free.stem,0)
    const plan=getHedgePlan({shape,width:.5,stem:.9,center:[2,3],heightAt:()=>.31})
    assert.ok(Math.abs(plan.height-.9-free.height)<1e-9)
    assert.notEqual(plan.spans[0].key,getHedgePlan({shape,width:.5,stem:.8,height:plan.height,center:[2,3],heightAt:()=>.31}).spans[0].key)
    const {min,max}=plan.spans[0].bounds
    let last=Infinity
    for(const lod of tiers){
      const {index,attributes:a}=getPlantData('boxHedge',{plan,lod})
      const p=a.position
      assert.ok(index.length<last)
      last=index.length
      let low=Infinity,top=-Infinity,gap=0
      for(let i=0;i<p.length;i+=3){
        const y=p[i+1]-.31,r=Math.hypot(p[i]-2,p[i+2]-3)
        for(let k=0;k<3;k++)assert.ok(p[i+k]>=min[k]-1e-6&&p[i+k]<=max[k]+1e-6)
        low=Math.min(low,y);top=Math.max(top,y)
        if(y<.899){gap++;assert.ok(r<.09,'only the trunk stands below the crown')}
      }
      assert.ok(gap>0&&Math.abs(low)<1e-6&&Math.abs(top-plan.height)<.055)
    }
    const raw=getPlantTemplate('boxHedge',{plan,lod:'near'}).attributes
    for(let i=0;i<raw.position.count;i++)if(raw.position.getY(i)<1.2){
      assert.equal(raw.organ.getX(i),1)
      assert.equal(raw.hinge.getX(i),raw.position.getX(i))
      assert.ok(Math.abs(raw.organ.getW(i)-.31)<1e-6)
    }
  }
  for(const options of [{stem:.4},{shape:'ball',stem:-1},{shape:'ball',stem:NaN},{shape:'cone',stem:1,height:1.05}])
    assert.throws(()=>getHedgePlan(options))
})

test('hedge plans reject invalid cuts, singular bends and crossing runs',()=>{
  for(const options of [
    {gaps:[{segment:1,from:0,to:1}]},{gaps:[{segment:0,from:1,to:3}]},{width:-1},
    {path:[[0,0],[0,0]]},{path:[[0,0],[1,1],[0,1],[1,0]]},{path:[[0,0],[1,0],[.5,0]]},
    {path:[[0,0],[3,0],[3,.23],[0,.23]]},{shape:'cone',path:gate.path}
  ])assert.throws(()=>getHedgePlan(options))
  assert.throws(()=>getPlantData('boxHedge',{span:12}))
  assert.throws(()=>getPlantData('yewHedge',{plan:getHedgePlan()}))
  assert.equal(getPlantData('boxHedge',{gaps:[{segment:0,from:0,to:2.3}]}).index.length,0)
})

test('cross-slope contact stays planted as the clipped crown grows',()=>{
  const plan=getHedgePlan({heightAt:(x,z)=>.16*z,width:.6})
  for(const growth of [.17,.8,1]){
    const {attributes:a}=getPlantData('boxHedge',{lod:'stand',plan,growth})
    let contacts=0
    for(let i=0;i<a.organ.length;i++){
      const delta=a.position[i*3+1]-.16*a.position[i*3+2]
      assert.ok(delta>=-1e-6)
      if(Math.abs(delta)<1e-6)contacts++
    }
    assert.ok(contacts>=4)
  }
})

test('the renderer streams one draw per hedge and releases each requested detail mesh once',()=>{
  const parent=new Group(),camera=new PerspectiveCamera(50,1,.01,90)
  const field=createHedge({species:'yewHedge',path:[[-1,0],[1,0]],distance:32})
  parent.position.set(6,1,-2);parent.rotation.y=.27
  parent.add(field.group)
  const visible=d=>{
    camera.position.set(6,1.8,d-2)
    camera.lookAt(6,1.8,-2)
    field.update(camera,1.5,.4)
    return field.group.children.filter(m=>m.visible)
  }
  assert.equal(visible(42).length,0)
  assert.equal(field.group.children.length,0)
  const rendered=new Set()
  let disposed=0
  for(const [d,tier] of [[22,'stand'],[12,'far'],[6,'mid'],[2,'near']]){
    const active=visible(d)
    assert.equal(active.length,1)
    const mesh=active[0]
    assert.ok(mesh.name.endsWith(tier))
    assert.equal(mesh.geometry.userData.spans.length,1)
    assert.equal(mesh.geometry.index.count,getPlantTemplate('yewHedge',{plan:field.plan,lod:tier}).count)
    mesh.geometry.addEventListener('dispose',()=>disposed++)
    rendered.add(mesh)
  }
  field.setConditions({season:'winter',drought:.2,wetness:.6})
  field.setHeight(2)
  assert.ok(rendered.has(visible(22)[0]))
  field.setGrowth(0)
  assert.equal(visible(2).length,0)
  field.dispose();field.dispose()
  assert.equal(disposed,4)
  assert.equal(parent.children.length,0)
  assert.equal(visible(2).length,0)
  assert.throws(()=>createHedge({lod:'macro'}))
})

test('a loose hornbeam hedge swells inside its nominal size and stays closed between tiers',()=>{
  const options={species:'hornbeamHedge',path:[[0,0],[4,0],[4,3]],width:.9,height:1.4,seed:5,heightAt:(x,z)=>.05*x-.04*z}
  const plan=getHedgePlan(options)
  assert.equal(plan.looseness,hedgeProfiles.hornbeamHedge.looseness)
  assert.equal(getHedgePlan().looseness,undefined)
  const joints=plan.spans.map(({index})=>core(getPlantData('hornbeamHedge',{plan,span:index,lod:tiers[index%4]})))
  for(let i=1;i<joints.length;i++)assert.ok([...joints[i-1]].filter(k=>joints[i].has(k)).length>=9,'open seam at '+i)
  let last=Infinity
  for(const lod of tiers){
    const d=getPlantData('hornbeamHedge',{plan,lod}),p=d.attributes.position
    assert.ok(d.index.length<last);last=d.index.length
    for(const {start,count,bounds:{min,max}} of d.spans)for(const v of d.index.subarray(start,start+count))
      for(let j=0;j<3;j++)assert.ok(p[v*3+j]>=min[j]-1e-6&&p[v*3+j]<=max[j]+1e-6)
  }
  const crest=looseness=>{
    const {attributes:{position:p}}=getPlantData('hornbeamHedge',{path:[[0,0],[12,0]],lod:'far',looseness})
    const tops=[];for(let i=0;i<p.length;i+=3)if(p[i+2]===0&&p[i+1]>.5)tops.push(p[i+1])
    return Math.max(...tops)-Math.min(...tops)
  }
  assert.ok(crest(1)>crest(0)+.1)
  assert.notEqual(plan.spans[0].key,getHedgePlan({...options,looseness:.2}).spans[0].key)
  for(const looseness of [-.1,1.1,NaN])assert.throws(()=>getHedgePlan({looseness}))
  assert.equal(getHedgePlan({species:'hornbeamHedge',shape:'ball'}).looseness,undefined)
})
