import test from 'node:test'
import assert from 'node:assert/strict'
import {plantCatalog,getPlantData,getStandData} from 'weedsjs/geometry'

const triangles=d=>d.index.length/3
const organs=d=>new Set(d.attributes.organ)

test('wild shrubs keep their crown while each level sheds detail',()=>{
  for(const name of ['hazel','blackthorn']){
    const {height,variants}=plantCatalog[name]
    for(let variant=0;variant<variants;variant++){
      const [far,mid,near]=['far','mid','near'].map(lod=>getPlantData(name,{variant,lod,maturity:.5}))
      assert.ok(triangles(far)<6500&&triangles(far)<triangles(mid)*.6,name+' far '+triangles(far))
      assert.ok(triangles(mid)<triangles(near)*.95&&triangles(near)<30000,name+' near '+triangles(near))
      for(const d of [far,mid,near]){
        assert.ok(d.bounds.max[1]>height*.85&&d.bounds.max[1]<height*1.1)
        // Stems leave the ground at the root, with nothing buried or floating.
        assert.ok(Math.abs(d.bounds.min[1])<.03)
      }
    }
  }
})

test('wild shrubs drop their leaves in winter and stand as a light thicket',()=>{
  const roots=Array.from({length:12},(_,i)=>({x:i%4*1.3,z:Math.floor(i/4)*1.3,yaw:i*2.4,variant:i%3}))
  for(const name of ['hazel','blackthorn']){
    const area=season=>triangles(getPlantData(name,{season,maturity:.9}))
    assert.ok(area('winter')<area('summer')*.6,name)
    assert.ok(organs(getPlantData(name,{season:'winter',maturity:.9})).has(0))
    const stand=getStandData(name,{roots}),far=getStandData(name,{roots,lod:'far'})
    const each=triangles(stand)/roots.length
    assert.ok(each>400&&each<800,name+' stand '+each)
    assert.ok(Math.abs(stand.bounds.max[1]/far.bounds.max[1]-1)<.12)
  }
})
