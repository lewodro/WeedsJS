import test from 'node:test'
import assert from 'node:assert/strict'
import {createPlantGeometry,plantCatalog} from '../src/geometry.js'

const keys=['blueFescue','variegatedSedge','threadleafCoreopsis','petunia','potChrysanthemum']
const mean=(g,pick)=>{
  const {color,normal}=g.attributes,sum=[0,0,0];let n=0
  for(let i=0;i<color.count;i++)if(pick(i)){sum[0]+=color.getX(i);sum[1]+=color.getY(i);sum[2]+=color.getZ(i);n++}
  assert.ok(n>0&&normal.count===color.count)
  return sum.map(v=>v/n)
}

test('bedding plants stay low, rooted and cheap at distance',()=>{
  for(const key of keys)for(let variant=0;variant<plantCatalog[key].variants;variant++){
    const sizes=['far','mid','near'].map(lod=>{
      const g=createPlantGeometry(key,{lod,variant,season:'summer'}),b=g.boundingBox
      assert.ok(b.min.y>-.12&&b.max.y<.62,key+' '+b.min.y+' '+b.max.y)
      assert.ok(Math.max(b.max.x,-b.min.x,b.max.z,-b.min.z)<.42,key)
      const n=g.index.count/3;g.dispose();return n
    })
    assert.ok(sizes[0]<1500&&sizes[0]<sizes[1]&&sizes[1]<sizes[2]&&sizes[2]<5200,key+' '+sizes)
  }
})

test('grass crowns are even on all sides',()=>{
  for(const key of ['blueFescue','variegatedSedge']){
    const {position}=createPlantGeometry(key).attributes,count=[0,0,0,0]
    for(let i=0;i<position.count;i++)if(Math.hypot(position.getX(i),position.getZ(i))>.08)
      count[(position.getX(i)>0)*2+(position.getZ(i)>0)]++
    assert.ok(Math.min(...count)>.6*Math.max(...count),key+' '+count)
  }
})

test('foliage and flowers carry their own pigments',()=>{
  const [r,,b]=mean(createPlantGeometry('blueFescue'),()=>true)
  assert.ok(b>r,'glaucous leaves')
  const petunia=createPlantGeometry('petunia',{variant:0})
  const [pr,pg,pb]=mean(petunia,i=>petunia.attributes.color.getZ(i)>petunia.attributes.color.getY(i)*2)
  assert.ok(pb>pr&&pr>pg)
  const gold=createPlantGeometry('threadleafCoreopsis')
  const [gr,gg,gb]=mean(gold,i=>gold.attributes.color.getX(i)>.6)
  assert.ok(gr>gg&&gg>gb*4)
})
