import assert from 'node:assert/strict'
import test from 'node:test'
import {createPlantGeometry,plantCatalog} from '../src/geometry.js'

for(const [kind,height,spread,budget] of [['dock',.98,.26,[900,2600,9000]],['burdock',1.46,.42,[1300,3600,14000]]]){
  test(`${kind} keeps its size and roots at every level`,()=>{
    assert.equal(plantCatalog[kind].variants,3)
    for(let variant=0;variant<3;variant++){
      const spans=['far','mid','near'].map((level,i)=>{
        const g=createPlantGeometry(kind,{lod:level,variant,seed:4}),p=g.attributes.position
        assert.ok(p.array.every(Number.isFinite)&&g.attributes.normal.array.every(Number.isFinite))
        const count=(g.index?.count??p.count)/3
        assert.ok(count<budget[i],`${kind} ${level}: ${count} triangles`)
        g.computeBoundingBox()
        const {min,max}=g.boundingBox
        assert.ok(min.y>-.09,`${kind} ${level} sinks to ${min.y}`)
        assert.ok(Math.abs(max.y-height)<.2,`${kind} ${level} stands ${max.y}`)
        assert.ok(max.x-min.x>spread)
        return count
      })
      assert.ok(spans[0]<spans[1]&&spans[1]<spans[2])
    }
  })
}
