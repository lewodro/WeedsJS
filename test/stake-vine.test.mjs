import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {createWildPlant,createCrop} from 'weedsjs'
import {plantCatalog,getPlantData,getPlantTemplate,getStandData,createPlantGeometry} from 'weedsjs/geometry'

const name='stakeVine',lods=['stand','far','mid','near']
const triangles=d=>d.index.length/3
const has=(d,part)=>d.attributes.organ.includes(part)

function outline(d,part){
  const {organ,position:p}=d.attributes
  let low=Infinity,high=-Infinity
  const radii=[]
  for(let i=0;i<organ.length;i++)if(organ[i]===part){
    low=Math.min(low,p[i*3+1]);high=Math.max(high,p[i*3+1])
    radii.push(Math.hypot(p[i*3],p[i*3+2]))
  }
  radii.sort((a,b)=>a-b)
  return {low,high,radius:radii[Math.floor(radii.length*.9)]}
}

test('a staked vine has a cheap stand and one outline at every level',()=>{
  assert.equal(plantCatalog[name].scientificName,'Vitis vinifera')
  assert.equal(plantCatalog[name].variants,3)
  const shapes=new Set()
  for(let variant=0;variant<3;variant++){
    const levels=lods.map(lod=>getPlantData(name,{lod,variant}))
    const [stand,far,mid,near]=levels.map(triangles)
    assert.ok(stand>=40&&stand<=60,'stand '+stand)
    assert.ok(far<2300&&far<mid&&mid<near&&near<17000)
    const full=outline(levels[3],1)
    assert.ok(full.radius>.25&&full.radius<.38,'narrow bush '+full.radius)
    for(const d of levels){
      const leaves=outline(d,1),wood=outline(d,0),grapes=outline(d,4)
      assert.ok(wood.high>=1.5&&wood.high<=1.8)
      assert.ok(wood.high>leaves.high,'the tip of the stake is visible')
      assert.ok(wood.low<-.1,'the foot reaches into a slope')
      assert.ok(Math.abs(leaves.high-full.high)<.12&&Math.abs(leaves.low-full.low)<.15)
      assert.ok(Math.abs(leaves.radius-full.radius)<.06)
      assert.ok(grapes.low>0&&grapes.high<.9)
    }
    shapes.add(outline(levels[3],0).high)
  }
  assert.equal(shapes.size,3)
})

test('bunches keep their clocks across the levels and picking leaves the vine',()=>{
  for(let variant=0;variant<3;variant++){
    const clocks=lod=>{
      const t=getPlantTemplate(name,{lod,variant}),a=t.attributes.organ,set=new Set()
      for(let i=t.start;i<t.start+t.count;i++){
        const k=t.index.getX(i)
        if(a.getX(k)===4)set.add(a.getW(k))
      }
      return [...set].sort()
    }
    for(const lod of lods)assert.deepEqual(clocks(lod),clocks('near'))
    assert.equal(clocks('near').length,6)
    for(const lod of lods){
      const full=getPlantData(name,{lod,variant}),bare=getPlantData(name,{lod,variant,fruit:0})
      assert.ok(has(full,4)&&!has(bare,4)&&has(bare,1))
    }
  }
})

test('the stake and old wood stay at full size through winter, drought and growth',()=>{
  for(const lod of lods){
    const top=getPlantData(name,{lod}).bounds.max[1]
    for(const o of [{growth:0},{growth:.4},{season:'winter'},{drought:1}]){
      const d=getPlantData(name,{lod,...o})
      assert.equal(outline(d,0).high,top)
      assert.equal(has(d,1),!(o.growth===0||o.season==='winter'))
    }
  }
  assert.ok(triangles(getPlantData(name,{season:'winter'}))>triangles(getPlantData(name,{growth:0})),'unpruned shoots')
  assert.ok(has(getPlantData(name,{maturity:.35}),3),'flower heads')
})

test('seeds repeat a vine, and hosts get one mesh with plain vertex colours',()=>{
  assert.deepEqual(getPlantData(name,{seed:4}),getPlantData(name,{seed:4}))
  assert.notDeepEqual(getPlantData(name,{seed:4}).bounds,getPlantData(name,{seed:5}).bounds)
  const g=createPlantGeometry(name,{variant:1,lod:'stand'})
  assert.deepEqual(Object.keys(g.attributes).sort(),['color','joint','normal','organ','position','transmission','uv'])
  assert.equal(g.userData.material.map,'climber')
  g.dispose()
  const patch=getStandData(name,{roots:[{x:0,z:0},{x:1.3,z:0},{x:0,z:1.2}],heightAt:x=>x*.7})
  assert.equal(patch.roots,3)
  assert.equal(triangles(patch),168)
})

test('the field keeps a dormant vine, and the default stand starts at distance',()=>{
  const camera=new PerspectiveCamera(50,1.6,.05,60)
  const look=z=>{camera.position.set(0,1.4,z);camera.lookAt(0,.8,0);camera.updateMatrixWorld()}
  for(const create of [createWildPlant,createCrop]){
    const f=create({species:name,roots:[{x:0,z:0,variant:0}],distance:30})
    const drawn=()=>f.group.children.filter(m=>m.visible).map(m=>m.geometry.drawRange.count/3)
    look(3);f.update(camera,0)
    const close=drawn()
    assert.equal(close.length,1)
    f.setGrowth(0);look(2.9);f.update(camera,1)
    assert.deepEqual(drawn(),close)
    f.setGrowth(1);look(10);f.update(camera,2)
    assert.ok(drawn()[0]>1000)
    look(20);f.update(camera,3)
    assert.deepEqual(drawn(),[56])
    f.dispose()
  }
})
