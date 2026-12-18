import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createHash} from 'node:crypto'
import {Group,PerspectiveCamera,Vector3} from 'three/webgpu'
import {createGrass,createGrassWind} from 'weedsjs'

function snapshot(grass){
  return grass.group.children.filter(m=>m.visible).map(({geometry:g})=>{
    const {root,field}=g.attributes
    const values=root.array.subarray(0,g.instanceCount*root.data.stride)
    return [field.getZ(0),field.getW(0),g.instanceCount,g.drawRange.count,
      createHash('sha256').update(values).digest('hex')]
  }).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
}

test('masks, non-tile-aligned boundaries, inclined ground and bounds agree',()=>{
  const camera=new PerspectiveCamera()
  const extent=3.45
  const grass=createGrass({extent,heightAt:(x,z)=>{
    assert.ok(Math.max(Math.abs(x),Math.abs(z))<=extent)
    return 2*x-.7*z
  },densityAt:(x,z)=>Math.abs(x+z)>.44?1:0})
  grass.update(camera,0)
  let n=0
  for(const {geometry:g} of grass.group.children){
    const {root,ground:slope}=g.attributes
    for(let i=0;i<g.instanceCount;i++){
      const p=new Vector3().fromBufferAttribute(root,i)
      assert.ok(Math.abs(p.x+p.z)>.43999)
      assert.ok(Math.abs(p.y-2*p.x+.7*p.z)<1e-5)
      assert.ok(Math.abs(slope.getX(i)-2)<1e-5&&Math.abs(slope.getY(i)+.7)<1e-5)
      assert.ok(g.boundingSphere.containsPoint(p))
      n++
    }
  }
  assert.ok(n>1000)
  grass.dispose()
})

test('camera rig and plot can share a translated, scaled and rotated parent',()=>{
  const camera=new PerspectiveCamera(), grass=createGrass({extent:6,quality:0,seed:52})
  camera.position.set(.9,2,3.8)
  grass.update(camera,0)
  const expected=snapshot(grass)
  const parent=new Group(), rig=new Group()
  parent.add(grass.group,rig)
  parent.position.set(45,-2,71)
  parent.rotation.y=.72
  parent.scale.setScalar(1.7)
  rig.add(camera)
  rig.position.z=3
  camera.position.z=.8
  grass.update(camera,1)
  assert.deepEqual(snapshot(grass),expected)
  const old=grass.group.children[0]
  let disposed=0
  old.material.addEventListener('dispose',()=>disposed++)
  grass.dispose()
  grass.dispose()
  grass.update(camera,2)
  assert.equal(grass.group.parent,null)
  assert.equal(grass.group.children.length,0)
  assert.equal(disposed,1)
})

test('large fields reuse bounded buffers and restore the same tufts after a round trip',()=>{
  const camera=new PerspectiveCamera()
  let calls=0
  const grass=createGrass({extent:500,distance:11,seed:561,quality:0,
    densityAt:(x,z)=>{calls++;return Math.sin(x*.47+z)>.4?.16:.82}})
  grass.update(camera,0)
  const expected=snapshot(grass)
  const first=calls
  assert.ok(first>0&&first<60000)
  grass.update(camera,10,1.3)
  assert.equal(calls,first)
  for(const x of [3.2,6.3,12.4,64.7,100,-342.2,-4.2,0]){
    camera.position.x=x
    grass.update(camera,11)
    assert.ok(grass.group.children.length<80)
  }
  assert.deepEqual(snapshot(grass),expected)
  grass.dispose()
})

// Collect the full progressive sequence once per tile. The distance cutoff
// suppresses the other tiles without biasing density at the observation point.
function fullPlot(options,visit){
  const camera=new PerspectiveCamera()
  const grass=createGrass({extent:9,distance:2.66,...options})
  let count=0
  for(let x=-7.5;x<9;x+=3)for(let z=-7.5;z<9;z+=3){
    camera.position.set(x,1,z)
    grass.update(camera,0)
    const {geometry:g}=grass.group.children.find(m=>m.visible)
    const {field}=g.attributes
    assert.equal(field.getZ(0),x)
    assert.equal(field.getW(0),z)
    for(let i=0;i<g.instanceCount;i++){
      visit(g.attributes,i)
      count++
    }
  }
  grass.dispose()
  return count
}

test('clumps vary in density without lining up at either placement interval',()=>{
  // Fourier amplitude along each cell axis, corrected for the finite plot.
  // Emptying the clumps would pass that check alone, so also check local density.
  for(const seed of [713,91,144]){
    const bins=new Uint16Array(36*36)
    const waves=[2.65,.46].map(period=>({k:2*Math.PI/period,rx:0,ix:0,rz:0,iz:0}))
    const n=fullPlot({seed},({root},i)=>{
      const x=root.getX(i),z=root.getZ(i)
      bins[Math.floor((x+9)*2)+36*Math.floor((z+9)*2)]++
      for(const w of waves){
        w.rx+=Math.cos(w.k*x)
        w.ix+=Math.sin(w.k*x)
        w.rz+=Math.cos(w.k*z)
        w.iz+=Math.sin(w.k*z)
      }
    })
    assert.equal(n,46332)
    const mean=n/bins.length
    const cv=Math.sqrt(bins.reduce((sum,c)=>sum+(c-mean)**2,0)/bins.length)/mean
    assert.ok(cv>.24&&cv<.46)
    for(const [i,w] of waves.entries()){
      const flat=Math.sin(w.k*9)/(w.k*9), limit=i===0?.042:.014
      assert.ok(Math.hypot(w.rx/n-flat,w.ix/n)<limit)
      assert.ok(Math.hypot(w.rz/n-flat,w.iz/n)<limit)
    }
  }
})

test('intersecting clumps stay inside the plot and retain a bounded lean',()=>{
  for(const [patchSize,clumpSize] of [[5,.20],[1,.90],[2.65,.46]]){
    const n=fullPlot({seed:91,patchSize,clumpSize,clumping:1},({root,ground},i)=>{
      const x=root.getX(i),z=root.getZ(i),tx=ground.getZ(i),tz=ground.getW(i)
      assert.ok(Math.abs(x)<=9&&Math.abs(z)<=9)
      assert.ok(Math.hypot(tx,tz)<1)
    })
    assert.equal(n,46332)
  }
})

test('opposite tiles use distinct streams and clustering redistributes rather than adds roots',()=>{
  function collect(clumping){
    const patterns=new Set(), bins=new Uint16Array(18*18)
    const count=fullPlot({clumping},({root,info},i)=>{
      if(i===0)patterns.add(Array.from({length:8},(_,j)=>info.getX(j)).join(','))
      const a=Math.floor(root.getX(i))+9,b=Math.floor(root.getZ(i))+9
      assert.ok(a>=0&&a<18&&b>=0&&b<18)
      bins[a+b*18]++
    })
    assert.equal(patterns.size,36)
    return {count,variance:bins.reduce((sum,n)=>sum+(n-count/bins.length)**2,0)/bins.length}
  }
  const even=collect(0), wild=collect(.66)
  assert.equal(even.count,wild.count)
  assert.ok(wild.variance>even.variance*10)
})

test('shrinking and regrowing masked prefixes reproduces every attribute',()=>{
  const camera=new PerspectiveCamera()
  const grass=createGrass({seed:438,extent:9,distance:23,quality:0,
    densityAt:(x,z)=>Math.sin(x*.71+z)>.12?.84:.19,
    heightScaleAt:(x,z)=>x+z<-.5?.47:1})
  const move=x=>{camera.position.set(x,1,1.5);grass.update(camera,0)}
  move(1.5)
  const expected=snapshot(grass)
  const slots=()=>grass.group.children.filter(m=>m.visible)
  const capacity=()=>slots().find(({geometry:{attributes:{field}}})=>
    field.getZ(0)===1.5&&field.getW(0)===1.5).geometry.attributes.root.count
  const sizes=new Set([capacity()])
  for(const x of [12,22,14,9,5,1.5]){
    move(x)
    sizes.add(capacity())
  }
  assert.equal(sizes.size,3)
  assert.deepEqual(snapshot(grass),expected)
  grass.dispose()
})

function centerTile(options={}){
  const grass=createGrass({extent:3,...options})
  const camera=new PerspectiveCamera()
  camera.position.set(1.5,1,1.5)
  grass.update(camera,0)
  const {geometry:g}=grass.group.children.find(({visible,geometry:{attributes:{field}}})=>visible&&
    field.getZ(0)===1.5&&field.getW(0)===1.5)
  const {root,info,ground}=g.attributes
  const samples=Array.from({length:g.instanceCount},(_,i)=>({
    x:root.getX(i),z:root.getZ(i),scale:root.getW(i),pigment:info.getZ(i),
    detail:Math.abs(info.getW(i)),head:info.getW(i)<0,lay:[ground.getZ(i),ground.getW(i)]
  }))
  grass.dispose()
  return samples
}

test('Eco uses a stable subset and seed heads do not reshuffle any traits',()=>{
  const high=centerTile(),eco=centerTile({quality:0})
  assert.deepEqual(high.slice(0,eco.length),eco)
  assert.ok(high.some(p=>p.head)&&high.some(p=>!p.head))
  assert.ok(high.some(p=>Math.hypot(...p.lay)>.03))
  for(const seedHeads of [0,1]){
    assert.deepEqual(centerTile({seedHeads}),high.map(p=>({...p,head:!!seedHeads})))
  }
  assert.ok(centerTile({style:'lawn',seedHeads:1}).every(p=>!p.head))
  assert.ok(centerTile({clumping:0}).every(p=>Math.hypot(...p.lay)===0))
})

test('height maps follow final root positions without changing density or pigment',()=>{
  const reference=centerTile({heightVariation:0})
  const heightScaleAt=(x,z)=>x<.5?0:Math.min(1,.15+z*z*.25)
  const cut=centerTile({heightVariation:0,heightScaleAt})
  let index=0
  for(const p of reference){
    assert.ok(Math.abs(p.scale-.92)<1e-6)
    const factor=heightScaleAt(p.x,p.z)
    if(!factor)continue
    const q=cut[index++]
    assert.deepEqual({...q,scale:p.scale},p)
    assert.ok(Math.abs(p.scale*factor-q.scale)<1e-6)
  }
  assert.equal(index,cut.length)
  assert.ok(index>0&&index<reference.length)
  const spread=a=>Math.max(...a.map(p=>p.scale))-Math.min(...a.map(p=>p.scale))
  assert.ok(spread(centerTile())>spread(centerTile({style:'lawn'}))*3)
})

test('detail levels use matching ring endpoints and the original triangle budget',()=>{
  const camera=new PerspectiveCamera(),grass=createGrass({extent:3})
  camera.position.set(1.5,1,1.5)
  grass.update(camera,0)
  const signature=(d,simplify,flatten)=>{
    camera.position.x=1.5+d
    grass.update(camera,d)
    const {geometry:g}=grass.group.children.find(({visible,geometry:{attributes:{field}}})=>visible&&
      field.getZ(0)===1.5&&field.getW(0)===1.5)
    const {position,shape}=g.attributes
    const {start,count}=g.drawRange
    const triangles=[]
    for(let i=start;i<start+count;i+=3){
      const ids=[]
      for(let j=0;j<3;j++){
        const k=g.index.getX(i+j)
        const t=position.getY(k)+(simplify?position.getZ(k):0)
        ids.push([shape.getZ(k),position.getX(k),Math.round((flatten?Math.min(1,2*t):t)*1e5)].join(':'))
      }
      if(new Set(ids).size===3)triangles.push(ids)
    }
    return triangles
  }
  assert.equal(signature(0,false,false).length,56)
  assert.deepEqual(signature(6.199,true,false),signature(6.201,true,false))
  assert.equal(signature(7,true,false).length,28)
  assert.deepEqual(signature(10.999,true,true),signature(11.001,true,true))
  assert.equal(signature(12,true,true).length,14)
  grass.dispose()
})

test('invalid field parameters fail before corrupting GPU data',()=>{
  for(const key of ['clumping','heightVariation','widthVariation','seedHeads']){
    for(const n of [-.01,1.01,NaN])assert.throws(()=>createGrass({[key]:n}),new RegExp(key))
  }
  for(const key of ['clumpSize','patchSize'])assert.throws(()=>createGrass({[key]:0}),new RegExp(key))
  for(const n of [-.1,NaN])assert.throws(()=>centerTile({heightScaleAt:()=>n}),/heightScaleAt/)
})

test('changing wind advances exactly once per time step and settles to rest',()=>{
  function run(fps){
    const wind=createGrassWind(.3,-.48)
    for(const [x,z] of [[.7,.2],[-.2,1.3],[.03,.82]]){
      for(let i=0;i<fps;i++)wind.advance(1/fps,x,z)
    }
    return wind
  }
  const a=run(30),b=run(60)
  for(const key of ['x','z','offsetX','offsetZ'])assert.ok(Math.abs(a[key]-b[key])<1e-10)
  const before={...a}
  a.advance(0,-1.7,-.3)
  assert.deepEqual({...a},before)
  a.advance(2,0,0)
  assert.equal(a.x,0)
  assert.equal(a.z,0)
  const settled={...a}
  a.advance(12,0,0)
  assert.deepEqual({...a},settled)
  assert.throws(()=>a.advance(-1),/deltaSeconds/)
})

test('mowing and regrowing keep the root data, reuse buffers and refresh bounds',()=>{
  let samples=0
  const camera=new PerspectiveCamera()
  camera.position.set(1.5,1,1.5)
  const grass=createGrass({extent:3,densityAt:()=>{samples++;return 1}})
  grass.update(camera,0)
  const roots=snapshot(grass),n=samples, first=grass.group.children[0].geometry
  const buffer=first.attributes.root.data,version=buffer.version
  const radius=first.boundingSphere.radius
  const perTuft=()=>first.drawRange.count/3
  assert.equal(perTuft(),56)
  grass.setHeight(1.3)
  assert.ok(first.boundingSphere.radius>radius)
  grass.setGrowth(0,.045)
  grass.update(camera,0)
  assert.equal(perTuft(),42)
  for(const g of [.09,.259,.26,.261,.4,.7,.98,1]){
    grass.setGrowth(g)
    grass.update(camera,1)
    assert.equal(perTuft(),g<=.26?42:56)
    assert.deepEqual(snapshot(grass).map(a=>a.at(-1)),roots.map(a=>a.at(-1)))
  }
  grass.setGrowth(0,0)
  grass.update(camera,2)
  assert.equal(snapshot(grass).length,0)
  grass.setGrowth(1)
  grass.update(camera,3)
  assert.deepEqual(snapshot(grass),roots)
  assert.equal(samples,n)
  assert.equal(buffer.version,version)
  assert.throws(()=>grass.setGrowth(1.1),/growth/)
  assert.throws(()=>grass.setGrowth(.4,-1),/cutHeight/)
  assert.throws(()=>grass.setHeight(0),/height/)
  grass.dispose()
})

test('a shelter map follows final roots and is sampled only during placement',()=>{
  let calls=0
  const grass=createGrass({extent:3,windExposureAt:(x,z)=>{calls++;return x*.35+z*.2+.5}})
  const camera=new PerspectiveCamera()
  grass.update(camera,0)
  const n=calls
  for(const m of grass.group.children){
    const {root,windExposure}=m.geometry.attributes
    for(let i=0;i<m.geometry.instanceCount;i++){
      const expected=Math.min(1,Math.max(0,root.getX(i)*.35+root.getZ(i)*.2+.5))
      assert.ok(Math.abs(windExposure.getX(i)-expected)<1e-6)
    }
  }
  const wind=createGrassWind(.4,-.7)
  const original=snapshot(grass)
  for(let i=0;i<90;i++)grass.update(camera,i/30,wind.advance(1/30,-1,.3))
  assert.equal(calls,n)
  assert.deepEqual(snapshot(grass),original)
  grass.dispose()
})

test('dense clusters do not collapse into stacks of nearly coincident roots',()=>{
  for(const seed of [713,144,91]){
    const points=centerTile({seed})
    let close=0
    for(let i=0;i<points.length;i++){
      const a=points[i]
      for(let j=0;j<i;j++){
        const b=points[j]
        if((a.x-b.x)**2+(a.z-b.z)**2<.0001)close++
      }
    }
    assert.ok(close<=points.length*.003)
  }
})

test('weather samples the same world point on translated, rotated and scaled plots',()=>{
  const rig=new Group(), camera=new PerspectiveCamera()
  const grass=createGrass({extent:3})
  rig.add(camera,grass.group)
  const wind=createGrassWind(.8,-.4)
  wind.advance(1.5,-.35,.8)
  const sample=new Vector3(1.2,.09,.75)
  for(const [x,z,angle,size] of [[0,0,0,1],[1,.3,1.3,1.7],[-.35,1.5,-.62,.8]]){
    rig.rotation.y=angle
    rig.position.set(x,0,z)
    rig.scale.setScalar(size)
    grass.update(camera,7,wind)
    const p=grass.group.worldToLocal(sample.clone())
    // Read the two affine transforms actually connected to the vertex node.
    const rows=new Set()
    grass.group.children[0].material.positionNode.traverse(node=>{
      if(node.isUniformNode&&node.value?.isVector4)rows.add(node.value)
    })
    const actual=[...rows].map(v=>v.x*p.x+v.y*p.y+v.z*p.z+v.w).sort((a,b)=>a-b)
    const expected=[sample.x-wind.offsetX,sample.z-wind.offsetZ].sort((a,b)=>a-b)
    assert.equal(actual.length,2)
    for(let i=0;i<2;i++)assert.ok(Math.abs(actual[i]-expected[i])<1e-10)
  }
  grass.dispose()
})

test('lifting the camera retires blade geometry and lowering it restores the same tufts',()=>{
  const c=new PerspectiveCamera(),field=createGrass({extent:30,distance:18,heightAt:(x,z)=>.16*x+.05*z})
  const at=y=>{c.position.set(1,y,1);field.update(c,0);return snapshot(field)}
  const triangles=rows=>rows.reduce((n,[,,count,range])=>n+count*range/3,0)
  const first=at(1)
  assert.ok(triangles(at(14))<triangles(first)*.26)
  assert.equal(triangles(at(32)),0)
  assert.deepEqual(at(1),first)
  field.dispose()
})

test('a long sightline batches distant tufts, reculls on rotation and keeps their original masks',()=>{
  const camera=new PerspectiveCamera(55,1.8,.04,90)
  camera.position.set(1.4,1.4,3.8)
  const field=createGrass({seed:853,density:.61,quality:0,extent:1024,distance:52,
    heightAt:(x,z)=>.16*Math.sin(.53*x+.26*z),densityAt:x=>x>-.5&&x<.5?0:1})
  function sweep(x,z){
    camera.lookAt(x,.5,z)
    field.update(camera,0)
    const points=[]
    let far=0
    for(const mesh of field.group.children){
      if(!mesh.visible)continue
      const {geometry:g}=mesh
      if(mesh.name==='Grass · distant')far++
      const {root}=g.attributes
      assert.ok(g.instanceCount<=root.count)
      for(let i=0;i<g.instanceCount;i++){
        const a=root.getX(i),b=root.getZ(i)
        assert.ok(Math.abs(a)>=.5)
        points.push(a+','+b)
      }
    }
    assert.ok(far>0&&far<8)
    assert.equal(new Set(points).size,points.length)
    return points.sort()
  }
  const first=sweep(0,-35)
  const versions=()=>field.group.children.map(m=>m.geometry.attributes.root.data.version)
  const v=versions()
  field.update(camera,1,1.85)
  assert.deepEqual(versions(),v)
  assert.notDeepEqual(sweep(0,35),first)
  for(const x of [3,20,45,91,20]){
    camera.position.x=x
    sweep(x,-35)
  }
  camera.position.x=1.4
  assert.deepEqual(sweep(0,-35),first)
  field.dispose()
})

test('a grow budget spreads distant planting over updates and ends on the same field',()=>{
  const camera=new PerspectiveCamera()
  camera.position.set(0,1.6,0)
  let samples=0
  const options={extent:24,distance:20,quality:0,seed:31,densityAt:()=>{samples++;return 1}}
  const whole=createGrass(options), paced=createGrass(options)
  whole.update(camera,0)
  const expected=snapshot(whole), total=samples
  const step=time=>{
    samples=0
    paced.update(camera,time,.65,null,false,1600)
    return samples
  }
  const first=step(0)
  assert.ok(first<total)
  assert.notDeepEqual(snapshot(paced),expected)
  let updates=1
  for(let n;(n=step(updates))>0;updates++){
    assert.ok(n<1800)
    assert.ok(updates<1000)
  }
  assert.ok(updates>2)
  assert.deepEqual(snapshot(paced),expected)
  whole.dispose()
  paced.dispose()
})

test('mowing to the ground hides a field that is still filling',()=>{
  const camera=new PerspectiveCamera()
  const grass=createGrass({extent:24,distance:20,quality:0,seed:31})
  grass.update(camera,0,.65,null,false,200)
  assert.ok(grass.group.children.some(mesh=>mesh.visible))
  grass.setGrowth(0,0)
  grass.update(camera,1,.65,null,false,200)
  assert.ok(grass.group.children.every(mesh=>!mesh.visible))
  for(const bad of [0,-1,NaN])assert.throws(()=>grass.update(camera,2,.65,null,false,bad),RangeError)
  grass.dispose()
})
