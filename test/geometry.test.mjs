import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {Vector3} from 'three'
import {plantCatalog,plantTaxa,surfaceProfiles,getHedgePlan,createPlantGeometry,getPlantData,getPlantTemplate,getPlantMap,getStandData,createStandGeometry} from 'weedsjs/geometry'

test('every plant and surface preset carries a scoped scientific name',()=>{
  const keys=[...Object.keys(plantCatalog),...Object.keys(surfaceProfiles)]
  assert.deepEqual(Object.keys(plantTaxa).sort(),keys.sort())
  assert.ok(Object.isFrozen(plantTaxa))
  for(const id of keys){
    const taxon=plantTaxa[id],entry=plantCatalog[id]??surfaceProfiles[id]
    assert.ok(Object.isFrozen(taxon))
    assert.match(taxon.scientificName,/^(?:\u00d7 )?[A-Z][a-z]+(?: [a-z.\u00d7-]+)*$/,id)
    assert.ok(['species','subspecies','genus','family','hybrid','aggregate','reference'].includes(taxon.nameScope),id)
    for(const key of ['scientificName','nameScope']){
      assert.equal(entry[key],taxon[key],id)
      if(entry.profile)assert.equal(entry.profile[key],taxon[key],id)
    }
  }
  assert.equal(plantCatalog.maize.scientificName,'Zea mays')
  assert.equal(plantCatalog.ivy.scientificName,'Hedera helix')
  assert.equal(plantCatalog.houseVine.scientificName,plantCatalog.vineyard.scientificName)
  assert.equal(plantCatalog.kale.scientificName,plantCatalog.cauliflower.scientificName)
  assert.equal(plantCatalog.meadow.nameScope,'family')
  assert.equal(plantCatalog.sedge.nameScope,'genus')
  assert.equal(plantCatalog.dandelion.nameScope,'aggregate')
  assert.equal(plantCatalog.strawberry.nameScope,'hybrid')
  assert.equal(plantCatalog.emmer.nameScope,'subspecies')
  for(const p of Object.values(surfaceProfiles))assert.equal(p.nameScope,'reference')
})

test('baked geometries and dormant plants retain their botanical identity',()=>{
  const options={season:'summer',roots:[{x:0,z:0}]}
  const specimen=createPlantGeometry('wildGarlic',options)
  const stand=createStandGeometry('wildGarlic',options)
  for(const data of [specimen.userData,stand.userData,getPlantData('wildGarlic',options),getStandData('wildGarlic',options)]){
    assert.equal(data.species,'wildGarlic')
    assert.equal(data.scientificName,'Allium ursinum')
    assert.equal(data.nameScope,'species')
  }
  assert.equal(stand.index.count,0)
  specimen.dispose()
  stand.dispose()
})

function audit(d){
  const {attributes:a,index,components,bounds,material}=d
  const size=a.position.length/3,used=new Set(index)
  assert.equal(index.length%3,0)
  assert.equal(used.size,size,d.species+' has orphan vertices')
  for(const [key,values] of Object.entries(a)){
    assert.equal(values.length,size*components[key])
    assert.ok(values.every(Number.isFinite),d.species+' '+key)
  }
  assert.ok(a.organ.every(id=>id<material.organs.length))
  assert.ok(index.every(n=>n<size))
  const p=new Vector3(),q=new Vector3(),r=new Vector3(),normal=new Vector3(),tmp=new Vector3()
  for(let i=0;i<size;i++){
    assert.ok(Math.abs(normal.fromArray(a.normal,3*i).length()-1)<1e-5)
    for(let k=0;k<3;k++){
      const v=a.position[3*i+k]
      assert.ok(v>=bounds.min[k]&&v<=bounds.max[k])
    }
  }
  for(let i=0;i<index.length;i+=3){
    const x=index[i]*3,y=index[i+1]*3,z=index[i+2]*3
    p.fromArray(a.position,x);q.fromArray(a.position,y);r.fromArray(a.position,z)
    q.sub(p).cross(r.sub(p))
    assert.ok(q.lengthSq()>1e-24)
    normal.fromArray(a.normal,x).add(tmp.fromArray(a.normal,y)).add(tmp.fromArray(a.normal,z))
    assert.ok(normal.dot(q)>=-1e-13,d.species+' face winding')
  }
}

test('standalone geometry imports and runs in Node without renderer modules or a DOM',()=>{
  const script=`
    import {registerHooks} from 'node:module'
    registerHooks({resolve(id,context,next){
      if(id==='three/webgpu'||id==='three/tsl')throw Error('renderer dependency')
      return next(id,context)
    }})
    const api=await import('weedsjs/geometry')
    const g=api.createPlantGeometry('dandelion')
    if(!g.isBufferGeometry||!g.index.count||g.isInstancedBufferGeometry)throw Error('invalid plant')
    g.dispose()
    const field=api.createStandGeometry('lavender',{roots:[{x:0,z:0},{x:.5,z:0}]})
    if(!field.index.count||field.userData.roots!==2)throw Error('invalid stand')
    field.dispose()
  `
  execFileSync(process.execPath,['--input-type=module','-e',script])
})

test('a worker can receive a hedge plan and transfer the posed garden buffers without a renderer',async()=>{
  const {Worker}=await import('node:worker_threads')
  const {once}=await import('node:events')
  const plan=getHedgePlan({species:'yewHedge',path:[[-3,0],[3,0]],gaps:[{segment:0,from:2,to:4}]})
  const body=`
    import {workerData,parentPort} from 'node:worker_threads'
    import {registerHooks} from 'node:module'
    registerHooks({resolve(id,context,next){
      if(id==='three/webgpu'||id==='three/tsl')throw Error('renderer dependency')
      return next(id,context)
    }})
    const {getPlantData}=await import(workerData.entry)
    const hedge=getPlantData('yewHedge',{plan:workerData.plan,lod:'stand',span:1})
    const rose=getPlantData('climbingRose',{seed:39,lod:'stand',bloom:'cream'})
    const buffers=[hedge,rose].flatMap(d=>[d.index.buffer,...Object.values(d.attributes).map(a=>a.buffer)])
    parentPort.postMessage([hedge,rose],buffers)
  `
  const url=new URL('data:text/javascript,'+encodeURIComponent(body))
  const worker=new Worker(url,{workerData:{plan,entry:import.meta.resolve('weedsjs/geometry')}})
  try{
    const [[hedge,rose]]=await once(worker,'message')
    assert.deepEqual(hedge,getPlantData('yewHedge',{plan,lod:'stand',span:1}))
    assert.deepEqual(rose,getPlantData('climbingRose',{seed:39,lod:'stand',bloom:'cream'}))
    assert.ok(hedge.spans[0].key===plan.spans[1].key&&rose.index.length>0)
  }finally{await worker.terminate()}
})

test('all 186 entries expose independent, finite and indexed detail levels',()=>{
  assert.equal(Object.keys(plantCatalog).length,188)
  assert.ok(Object.isFrozen(plantCatalog))
  for(const [species,info] of Object.entries(plantCatalog)){
    assert.ok(Object.isFrozen(info)&&Object.isFrozen(info.lods))
    for(let variant=0;variant<info.variants;variant++){
      for(const lod of info.stand?[...info.lods,'stand']:info.lods){
        const raw=getPlantTemplate(species,{variant,lod})
        assert.equal(raw.scientificName,info.scientificName)
        assert.equal(raw.nameScope,info.nameScope)
        const buffers=new Set(Object.values(raw.attributes).map(a=>a.array))
        for(const buffer of buffers)assert.ok(buffer.every(Number.isFinite),species+' '+lod+' raw attributes')
        const d=getPlantData(species,{lod,variant})
        assert.equal(d.scientificName,info.scientificName)
        assert.equal(d.nameScope,info.nameScope)
        assert.ok(d.index.length)
        assert.ok(d.material.doubleSided)
        assert.equal(d.material.colorSpace,'linear-srgb')
        audit(d)
      }
    }
  }
})

test('arrowhead leaves share one curved midrib and stay attached at the petiole',()=>{
  for(let variant=0;variant<3;variant++){
    const {attributes:{position:p,organ,hinge},index,ranges}=getPlantTemplate('arrowhead',{variant})
    const point=(a,i)=>[a.getX(i),a.getY(i),a.getZ(i)].join(',')
    const faces=new Set(),ridge=new Map(),roots=new Set()
    let start=0
    for(const [level,count] of ranges.entries()){
      for(let j=start;j<count;j+=3){
        if(organ.getX(index.getX(j))!==1)continue
        const ids=Array.from(index.array.subarray(j,j+3))
        const face=ids.map(i=>point(p,i)).sort().join(';')
        assert.ok(!faces.has(face),'coincident leaf triangles')
        faces.add(face)
        const side=Math.sign(ids.map(i=>organ.getZ(i)).find(x=>x!==0))
        assert.ok(side)
        for(const i of ids){
          const edge=organ.getZ(i)
          assert.ok(edge*side>=0,'a triangle crosses the midrib')
          if(edge!==0)continue
          const key=point(p,i)
          if(!ridge.has(key))ridge.set(key,{i,sides:new Set()})
          const v=ridge.get(key)
          assert.equal(v.i,i,'both halves must use the same vertex')
          v.sides.add(side)
          if(key===point(hinge,i)){
            assert.equal(organ.getY(i),0,'petiole cannot droop away from its stalk')
            roots.add(i)
          }
        }
      }
      assert.equal(roots.size,[4,8,10][level])
      assert.ok(ridge.size>=4*roots.size)
      for(const v of ridge.values())assert.equal(v.sides.size,2)
      start=count
    }
    assert.ok(getPlantData('arrowhead',{variant,lod:'stand'}).index.length<=60*3)
  }
})

test('lily pads retain their open seam and waterline when reduced to the stand mesh',()=>{
  for(const name of ['whiteWaterLily','yellowPondLily'])for(let variant=0;variant<3;variant++){
    const inspect=lod=>{
      const raw=getPlantTemplate(name,{variant,lod,seed:288})
      const {organ,position,hinge}=raw.attributes
      const centers=new Set()
      for(let j=raw.start;j<raw.start+raw.count;j+=3){
        const ids=raw.index.array.subarray(j,j+3)
        if(organ.getX(ids[0])!==1)continue
        const angles=[]
        for(const i of ids){
          assert.ok(position.getY(i)>0)
          centers.add([hinge.getX(i),hinge.getY(i),hinge.getZ(i)].join('/'))
          const x=organ.getY(i)-.5,y=organ.getZ(i)
          if(x||y)angles.push(Math.atan2(y,x))
        }
        // No triangle spans both banks of the gap at the negative axis.
        assert.ok(Math.max(...angles)-Math.min(...angles)<Math.PI)
      }
      assert.ok(centers.size>=5)
      return {centers,triangles:raw.count/3}
    }
    const a=inspect('near'),b=inspect('stand')
    assert.deepEqual(b.centers,a.centers)
    assert.ok(b.triangles<a.triangles*.2)
    assert.equal(getPlantData(name,{season:'winter'}).index.length,0)
  }
})

test('public template ranges and maps preserve the shader inputs',()=>{
  for(const [species,profile] of Object.entries(plantCatalog)){
    for(const [level,lod] of profile.lods.entries()){
      const raw=getPlantTemplate(species,{lod})
      assert.equal(raw.lod,lod)
      assert.equal(raw.level,level)
      assert.ok(raw.count>0&&raw.start+raw.count<=raw.index.count)
      assert.ok(raw.attributes.position.count>0)
      for(const a of Object.values(raw.attributes))assert.equal(a.count,raw.attributes.position.count)
    }
  }
  for(const name of ['reefSkin','tissue','vine','pad','palmate','strap','boxHedge','yewHedge','hornbeamHedge']){
    const map=getPlantMap(name)
    assert.equal(map.data.length,map.width*map.height*4)
    assert.equal(map.channels.length,4)
    assert.ok(map.data.some(v=>v>0))
    const b=getPlantMap(name)
    assert.deepEqual(map.data,b.data)
    assert.notEqual(map.data.buffer,b.data.buffer)
  }
})

test('reef skin preserves wrapped pore and noise samples and fine mottling',()=>{
  const {data,width,height}=getPlantMap('reefSkin')
  assert.equal(width,128)
  assert.equal(height,128)
  const pixel=(x,y)=>{
    const start=(y*width+x)*4
    return Array.from(data.subarray(start,start+4))
  }
  // Opposite edges contribute to these texels even though the tile is sampled at pixel centres.
  assert.deepEqual(pixel(127,1),[1,14,205,202])
  assert.deepEqual(pixel(115,127),[1,2,72,119])
  assert.deepEqual(pixel(127,127),[0,0,179,201])
  // Rounding the noise grid to float32 moves this channel from 126 to 125.
  assert.equal(pixel(98,56)[3],126)
})

test('growth, seasonal change and cuts do not leave stranded vertices',()=>{
  for(const species of Object.keys(plantCatalog)){
    for(const [growth,maturity] of [[0,0],[.27,.14],[.68,.7],[1,.99]]){
      const d=getPlantData(species,{growth,maturity,lod:'mid',seed:714,wetness:.71,drought:.28})
      audit(d)
    }
  }
})

test('mowing clears stems above the cut and preserves the exact basal points',()=>{
  const basal=d=>{
    const {position,organ}=d.attributes,plants=[]
    for(let i=0;i<organ.length;i++)if(organ[i]===1)plants.push(...position.subarray(i*3,i*3+3))
    return plants
  }
  for(const key of ['whiteClover','daisy','plantain','dandelion']){
    for(let variant=0;variant<3;variant++){
      const full=getPlantData(key,{variant})
      const cut=getPlantData(key,{variant,growth:0,cutHeight:.022})
      assert.ok(full.bounds.max[1]>.02&&full.bounds.max[1]<.15)
      assert.ok(basal(cut).length>=18)
      assert.deepEqual(basal(full),basal(cut))
      assert.ok(cut.attributes.organ.every(id=>id<2))
      assert.ok(cut.index.length<full.index.length)
      assert.ok(cut.bounds.max[1]<full.bounds.max[1])
    }
  }
  const fresh=getPlantData('dandelion',{maturity:.42})
  const ripe=getPlantData('dandelion',{maturity:1})
  assert.ok(fresh.attributes.organ.includes(3)&&!fresh.attributes.organ.includes(4))
  assert.ok(!ripe.attributes.organ.includes(3)&&ripe.attributes.organ.includes(4))
})

test('the public mesh uses fresh buffers and works with standard vertex colours',()=>{
  for(const name of ['whiteClover','poppy','houseVine','meadow','vineyard','maize']){
    const opts={variant:1,seed:132,lod:'mid'}
    const data=getPlantData(name,opts)
    const g=createPlantGeometry(name,opts)
    assert.deepEqual(data.attributes.color,g.attributes.color.array)
    assert.deepEqual(data.attributes.position,g.attributes.position.array)
    assert.deepEqual(data.index,g.index.array)
    assert.notEqual(data.index.buffer,g.index.array.buffer)
    assert.deepEqual(structuredClone(data),data)
    assert.ok(g.boundingSphere.radius>0)
    g.dispose()
  }
  for(const training of ['arch','y','lyre']){
    const vine=createPlantGeometry('vineyard',{training,growth:0})
    assert.ok(vine.index.count>0)
    assert.ok(vine.attributes.organ.array.every(id=>id!==2&&id!==3))
    vine.dispose()
  }
})

test('invalid selectors and growth values fail before returning data',()=>{
  for(const key of ['no-such-species','__proto__','constructor'])assert.throws(()=>getPlantData(key))
  for(const options of [{lod:'macro'},{lod:-1},{variant:3},{height:0},{seed:.5},{wetness:2},{growth:-1},{cutHeight:-1}]){
    assert.throws(()=>createPlantGeometry('daisy',options))
  }
  assert.throws(()=>getPlantMap('unknown'))
})

test('a stand bakes the selected roots and reuses the same indexed material contract',()=>{
  const roots=[{x:-1,z:.25,yaw:Math.PI/2,variant:1,scale:.82},{x:1,y:.3,z:.5,variant:2}]
  let hits=0
  const stand=getStandData('lavender',{roots,surfaceAt(x,z,out){
    hits++;out.height=.125;out.normal.set(0,1,0)
  }})
  assert.equal(hits,1)
  audit(stand)
  const first=getPlantData('lavender',{lod:'stand',variant:1})
  assert.equal(stand.roots,2)
  assert.equal(stand.lod,'stand')
  assert.deepEqual(stand.material,first.material)
  const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6)
  for(const key of ['position','joint','normal']){
    const p=first.attributes[key],q=stand.attributes[key],normal=key==='normal'
    for(let i=0;i<p.length;i+=3){
      near(q[i],normal?-p[i+2]:-1-.82*p[i+2])
      near(q[i+1],normal?p[i+1]:.125+.82*p[i+1])
      near(q[i+2],normal?p[i]:.25+.82*p[i])
    }
  }
  const mesh=createStandGeometry('lavender',{roots,heightAt:()=>.125})
  assert.deepEqual(mesh.attributes.position.array,stand.attributes.position)
  assert.deepEqual(mesh.index.array,stand.index)
  assert.equal(mesh.userData.roots,2)
  mesh.dispose()
  const empty=getStandData('wildGarlic',{roots,season:'summer'})
  assert.equal(empty.index.length,0)
  assert.deepEqual(empty.bounds,{min:[0,0,0],max:[0,0,0]})
  for(const roots of [undefined,{},[{}],[{x:0,z:0,scale:0}],[{x:0,z:0,variant:3}]]){
    assert.throws(()=>getStandData('lavender',{roots}))
  }
})

test('baked stands retain their crown height, surface normals and 32-bit indices',()=>{
  const roots=Array.from({length:18},(_,i)=>({x:i%6,z:Math.floor(i/6),yaw:i*2.4,variant:i%3}))
  const species=['lavender','greatBurnet','brownKnapweed','oxeyeDaisy','redClover','redCurrant',
    'shrubRose','wildGarlic','grapeHyacinth','teasel','thistle','dryStems','purpleLoosestrife','fiddlehead']
  for(const name of species){
    const far=getStandData(name,{roots,lod:'far'})
    const reduced=getStandData(name,{roots})
    const height=reduced.bounds.max[1]/far.bounds.max[1]
    assert.ok(height>.89&&height<1.12,name+' canopy height')
    assert.ok(reduced.index.length<far.index.length*.59,name+' reduction')
    for(const axis of [0,2])for(const end of ['min','max']){
      assert.ok(Math.abs(reduced.bounds[end][axis]-far.bounds[end][axis])<.24,name+' footprint')
    }
    assert.ok(reduced.attributes.color.some(v=>v>0))
  }
  const sloping=getStandData('lavender',{roots,surfaceAt:(x,z)=>({height:x*.12-z*.23,normal:[-.12,1,.23]})})
  audit(sloping)
  const many=getStandData('greatBurnet',{roots:Array.from({length:1100},(_,i)=>({x:i%50,z:i%37}))})
  assert.ok(many.index instanceof Uint32Array&&many.index.some(i=>i>65535))
  assert.ok(many.index.every(i=>i<many.attributes.organ.length))
})

test('the compact stand keeps berry groups intact during a harvest',()=>{
  const roots=[{x:0,z:0,variant:1}]
  const counts=[0,.5,1].map(fruit=>getStandData('redCurrant',{roots,fruit,maturity:.85})
    .attributes.organ.filter(v=>v===4).length)
  assert.ok(counts[0]===0&&counts[1]>0&&counts[2]>counts[1])
  const cut=getStandData('redClover',{roots,growth:0})
  assert.ok(cut.attributes.organ.includes(1))
  assert.ok(!cut.attributes.organ.includes(3)&&!cut.attributes.organ.includes(9))
})
