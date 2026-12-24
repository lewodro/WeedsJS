import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {plantCatalog} from 'weedsjs/geometry'

const fallback=process.argv.includes('--gl')
const capture=process.env.WEEDSJS_CAPTURE==='1'
const browser=await chromium.launch({channel:'chrome'})
const backend=fallback?'WebGL 2':'WebGPU'
const base=new URL('../dist/plants.html',import.meta.url)
const errors=[]
try{
  const p=await browser.newPage({viewport:{width:1220,height:752}})
  p.setDefaultTimeout(27000)
  p.on('pageerror',e=>errors.push(String(e)))
  p.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text().slice(0,320))})
  const canvas=p.locator('canvas')
  const idle=async()=>{
    await p.waitForSelector('canvas[data-backend][data-loop-running=false]')
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    return canvas.evaluate(el=>({...el.dataset}))
  }
  const shot=async label=>{
    await p.mouse.move(2,2)
    const d=await idle()
    assert.equal(d.backend,backend)
    const path=capture?'test-results/'+(fallback?'gl-':'gpu-')+label+'.jpg':undefined
    const image=await p.screenshot({path,type:'jpeg',quality:90})
    assert.ok(image.length>12000)
    return d
  }
  const slide=async (id,v)=>{
    await p.locator('#'+id).evaluate((el,val)=>{
      el.value=val
      el.dispatchEvent(new Event('input',{bubbles:true}))
      el.dispatchEvent(new Event('change',{bubbles:true}))
    },String(v))
    return idle()
  }
  await p.goto(base.href+'?pause'+(fallback?'&gl':''))
  const first=await shot('pasture')
  await p.waitForTimeout(140)
  assert.equal((await idle()).frames,first.frames)
  await p.click('#mow')
  const cut=await shot('mown')
  assert.equal(+cut.growth,0)
  assert.equal(cut.planted,first.planted)
  await p.locator('#links a').last().click()
  assert.equal((await shot('rosette')).species,'dandelion')
  assert.equal(await p.textContent('#singleCut'),'Restore')
  await p.click('#singleCut')
  await slide('age',99)
  await shot('pappus')
  await p.click('#copy')
  assert.match(await p.textContent('#code'),/createPlantGeometry\('dandelion'/)
  await p.click('#dismiss')
  await p.click('#habitats')
  assert.equal(+(await idle()).growth,0)
  await p.click('#regrow')
  await p.waitForFunction(()=>Number(document.querySelector('canvas').dataset.growth)>.04)
  await p.click('#pause')
  const hold=await idle()
  assert.ok(+hold.growth<1)
  await p.waitForTimeout(120)
  assert.equal((await idle()).growth,hold.growth)
  await slide('growth',100)
  for(const name of ['path','verge','woodland','wetland','gateway']){
    await p.selectOption('#habitat',name)
    assert.equal((await shot(name)).site,name)
  }
  await p.click('#edit')
  await shot('guide')
  const handle=p.locator('circle[data-point="4"]')
  const rect=await handle.boundingBox()
  const [x,y]=[rect.x+rect.width/2,rect.y+rect.height/2]
  const before=await idle()
  await p.mouse.move(x,y);await p.mouse.down()
  await p.mouse.move(x+55,y-57,{steps:9})
  assert.equal(await canvas.getAttribute('data-planted'),before.planted)
  await p.mouse.up()
  assert.equal(+(await shot('trained')).planted,+before.planted+1)
  await p.click('#pathCode')
  const sample=await p.textContent('#code')
  assert.ok(sample.includes('houseVine')&&!sample.includes('[0.02,2.85]'))
  await p.click('#dismiss');await p.click('#reset');await p.click('#edit')

  const additions=['saxonGarden','leafBed','saladBed','potHerbs','perennialBed','turnipBed','bulbBed','heritageRoots','brassicas']
  assert.equal(await p.locator('#habitat option').count(),23+additions.length)
  for(const name of ['hayfield','vineFloor','windowBox','cottage','backwater','pond','shallows','lagoon','reef','coralGarden','formal','primeval','vegetables','fruitGarden','rootBed',...additions,'springWood','winterEdge']){
    await p.selectOption('#habitat',name)
    const view=await shot(name)
    assert.equal(view.site,name)
    assert.ok(+view.triangles<1800000,name+' triangle budget')
    if(additions.includes(name)){
      assert.ok(+view.triangles<250000,name+' bed budget')
      const lift=['turnipBed','bulbBed','heritageRoots','saxonGarden'].includes(name)
      assert.equal(view.underground,String(lift))
      await p.click('#harvest')
      assert.equal((await idle()).fruit,'0')
      await p.click('#harvest')
      assert.equal((await idle()).fruit,'1')
      for(const id of await p.locator('#bedView option').evaluateAll(nodes=>nodes.map(n=>n.value))){
        await p.selectOption('#bedView',id)
        assert.equal((await idle()).planted,view.planted)
      }
      if(lift){
        await p.click('#underground')
        assert.equal((await idle()).underground,'false')
        await p.click('#underground')
        assert.equal((await idle()).underground,'true')
      }
    }
    if(name==='lagoon'||name==='reef'||name==='coralGarden'){
      assert.equal(await p.textContent('#flowLabel'),'Current')
      assert.equal(await p.locator('#links a').count(),name==='coralGarden'?9:6)
      assert.equal((await slide('wind',0)).planted,view.planted)
      assert.equal((await slide('wind',85)).planted,view.planted)
      await p.click('#wide')
      const wide=await shot(name+'-wide')
      assert.equal(wide.planted,view.planted)
      assert.ok(+wide.range>5&&+wide.triangles<+view.triangles)
      await p.click('#wide')
      await slide('wind',47)
    }
    if(name==='formal')assert.equal(await p.textContent('#flowLabel'),'Wind')
    if(name==='hayfield'){
      await p.click('#mow')
      assert.equal(+(await idle()).growth,0)
      await slide('growth',100)
      await p.click('#wide')
      const wide=await shot('hayfield-wide')
      assert.equal(wide.planted,view.planted)
      assert.ok(+wide.range>9)
      await p.click('#wide')
    }
    if(name==='cottage'){
      await p.click('#harvest')
      assert.equal((await idle()).fruit,'0')
      await p.click('#harvest')
      assert.equal((await idle()).fruit,'1')
    }
    if(name==='windowBox'){
      await p.selectOption('#season','winter')
      await idle()
      assert.equal(await p.isVisible('#wake'),true)
      await p.click('#wake')
      assert.equal((await idle()).season,'peak')
    }
    if(['springWood','vineFloor'].includes(name)){
      assert.equal(view.season,'spring')
      await p.selectOption('#season','summer')
      const summer=await shot(name+'-summer')
      assert.equal(summer.planted,view.planted)
      assert.equal(summer.season,'summer')
      await p.selectOption('#season','spring')
      const restored=await idle()
      assert.equal(restored.triangles,view.triangles)
    }
    if(['vegetables','fruitGarden','rootBed'].includes(name)){
      assert.equal(await p.locator('#bedView option').count(),5)
      const lift=name==='rootBed'
      assert.equal(view.underground,String(lift))
      // Harvest one crown, then touch the same spot to restore it.
      await p.mouse.click(610,326)
      const single=await idle()
      assert.equal(single.picked,'1',name+' individual harvest')
      assert.equal(single.planted,view.planted)
      await p.mouse.click(610,326)
      assert.equal((await idle()).picked,'0')
      assert.equal((await slide('yield',58)).fruit,'0.58')
      await p.click('#harvest')
      const picked=await idle()
      assert.equal(picked.planted,view.planted)
      assert.equal(picked.fruit,'0')
      if(lift)assert.ok(+picked.triangles<+view.triangles)
      await p.click('#harvest')
      assert.equal((await idle()).fruit,'1')
      const detail=lift?'tubers':name==='vegetables'?'greens':'figs'
      await p.selectOption('#bedView',detail)
      assert.equal((await shot(detail)).view,detail)
      for(const preset of await p.locator('#bedView option').evaluateAll(nodes=>nodes.map(n=>n.value))){
        await p.selectOption('#bedView',preset)
        assert.equal((await idle()).planted,view.planted)
      }
      if(lift){
        await p.click('#underground')
        assert.equal((await idle()).underground,'false')
        await p.click('#underground')
        assert.equal((await idle()).underground,'true')
      }
    }
    if(name==='primeval'){
      assert.equal(view.view,'trail')
      assert.equal(view.scale,'natural')
      assert.equal(await p.locator('#links a').count(),6)
      const planted=view.planted
      await p.selectOption('#scale','monumental')
      const taller=await shot('woodland-monumental')
      assert.equal(taller.planted,planted)
      assert.equal(taller.range,view.range)
      assert.equal(taller.scale,'monumental')
      for(const v of ['ridge','shelter','canopy','trail']){
        await p.selectOption('#forestView',v)
        const d=await shot('woodland-'+v)
        assert.equal(d.view,v)
        assert.equal(d.planted,planted)
      }
      await p.selectOption('#season','winter')
      assert.ok(+(await shot('woodland-winter')).triangles<+taller.triangles)
      await p.selectOption('#season','peak')
      await p.selectOption('#scale','natural')
      const restored=await idle()
      assert.equal(restored.planted,planted)
      assert.equal(restored.triangles,view.triangles)
    }
    if(name==='formal'){
      let triangles=Infinity,bytes=Infinity
      for(const lod of ['near','mid','far','stand']){
        await p.selectOption('#tier',lod)
        const d=await idle()
        assert.equal(d.lod,lod)
        assert.equal(+d.plantDraws,7)
        assert.ok(+d.plantTriangles>0&&+d.plantTriangles<triangles)
        assert.ok(+d.plantBytes>0&&+d.plantBytes<bytes)
        triangles=+d.plantTriangles;bytes=+d.plantBytes
      }
      assert.ok(triangles<5000&&bytes<524288)
      await p.selectOption('#tier','auto')
      await p.selectOption('#bloom','cream')
      const planted=(await idle()).planted
      for(const view of ['gate','above','garden']){
        await p.selectOption('#gardenView',view)
        const d=await shot('formal-'+view)
        assert.equal(d.view,view)
        assert.equal(d.planted,planted)
      }
      await slide('age',99)
      await p.selectOption('#season','winter')
      assert.equal((await shot('formal-winter')).planted,planted)
      await p.selectOption('#season','peak')
    }
    if(name==='winterEdge'){
      assert.equal(view.season,'winter')
      await p.selectOption('#light','sunset')
      await shot('winter-sunset')
    }
  }
  await p.click('#prevSite')
  assert.equal((await idle()).site,'springWood')
  await p.click('#nextSite')
  assert.equal((await idle()).site,'winterEdge')
  await p.selectOption('#quality','0');await idle()
  await p.selectOption('#light','sunset');await shot('evening')
  await p.click('#specimens')
  assert.ok(await p.isVisible('#quality'))
  await p.selectOption('#quality','2')
  for(const name of ['maize','bramble','seaAnemone']){
    await p.selectOption('#catalog',name)
    assert.equal((await idle()).lod,'macro')
  }
  await p.click('#lod [data-key=far]')
  await p.selectOption('#quality','0')
  assert.equal((await idle()).lod,'far','an explicit tier survives a quality switch')
  assert.equal(await p.locator('#catalog option').count(),Object.keys(plantCatalog).length)
  for(const [key,info] of Object.entries(plantCatalog)){
    await p.selectOption('#catalog',key)
    const d=await idle()
    assert.equal(d.species,key)
    if(info.kingdom==='Animalia'){
      assert.equal(d.lod,'macro')
      assert.equal(await p.textContent('#ageLabel'),'Color')
      assert.equal(await p.locator('#season').isVisible(),false)
    }
    assert.equal(await p.locator('#scientific').innerText(),info.scientificName)
    assert.ok(+d.triangles>10)
    assert.equal(await p.locator('#lod button').count(),info.lods.length+Number(info.stand))
  }
  await p.selectOption('#catalog','boxHedge')
  for(const shape of ['ball','cone']){
    await p.selectOption('#shape',shape)
    await shot('box-'+shape)
    await p.click('#copy')
    assert.ok((await p.textContent('#code')).includes('shape: "'+shape+'"'))
    await p.click('#dismiss')
    await p.selectOption('#stem','0.9')
    await shot('box-'+shape+'-stem')
    await p.click('#copy')
    assert.match(await p.textContent('#code'),/stem: 0\.9/)
    await p.click('#dismiss')
    await p.selectOption('#stem','0')
  }
  await p.selectOption('#catalog','climbingRose')
  await p.selectOption('#bloom','red')
  await p.click('#lod [data-key=stand]')
  await shot('rose-stand')
  await p.click('#copy')
  assert.match(await p.textContent('#code'),/bloom: "red"/)
  await p.click('#dismiss')
  await p.selectOption('#catalog','grapeHyacinth')
  await p.selectOption('#season','summer')
  await idle()
  assert.equal(await p.isVisible('#dormant'),true)
  await p.click('#wake')
  assert.ok(+(await idle()).triangles>10)
  await p.selectOption('#catalog','potato')
  const tops=await idle()
  assert.equal(tops.underground,'false')
  await p.click('#underground')
  const tubers=await shot('potato-cutaway')
  assert.ok(+tubers.triangles>+tops.triangles)
  await p.click('#copy')
  assert.match(await p.locator('#code').innerText(),/underground: true/)
  await p.click('#dismiss')
  await p.click('#harvest')
  assert.equal((await idle()).fruit,'0')
  await p.click('#wake')
  assert.equal((await idle()).triangles,tubers.triangles)
  await p.selectOption('#catalog','tomato')
  assert.equal((await idle()).underground,'false')
  const trusses=await idle()
  assert.ok(+(await slide('yield',0)).triangles<+trusses.triangles)
  await p.selectOption('#catalog','redCurrant')
  const crop=await shot('currants')
  await p.click('#harvest')
  assert.ok(+(await idle()).triangles<+crop.triangles)
  await p.click('#copy')
  assert.match(await p.textContent('#code'),/fruit: 0/)
  await p.click('#dismiss')
  await p.selectOption('#catalog','lavender')
  await p.click('#lod [data-key=far]')
  const full=await idle()
  await p.click('#lod [data-key=stand]')
  const stand=await shot('stand')
  assert.ok(+stand.triangles<+full.triangles*.35)
  await p.selectOption('#catalog','maize')
  await p.click('#lod [data-key=macro]')
  await p.click('#variant')
  assert.equal(await p.textContent('#variant'),'Variant 2')
  await p.click('#wire')
  const macro=await shot('macro')
  await p.click('#lod [data-key=far]')
  const far=await idle()
  assert.ok(+far.triangles<+macro.triangles)
  await p.click('#wire')
  await p.setViewportSize({width:375,height:812})
  await p.selectOption('#catalog','dandelion')
  await shot('narrow-specimen')
  await p.click('#habitats')
  await p.selectOption('#habitat','pasture')
  await shot('narrow-pasture')
  await p.selectOption('#habitat','formal')
  await p.selectOption('#gardenView','above')
  const fitsScreen=async()=>{
    assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('button,select,input')].filter(e=>{
      const b=e.getBoundingClientRect()
      return b.width&&(b.x<-.5||b.right>innerWidth+.5||b.bottom>innerHeight+.5)
    }).map(e=>e.id||e.textContent)),[])
  }
  await shot('narrow-formal')
  await fitsScreen()
  await p.selectOption('#habitat','primeval')
  const compact=await shot('narrow-woodland')
  assert.equal(compact.scale,'natural')
  assert.ok(+compact.triangles<900000)
  await fitsScreen()
  for(const name of ['vegetables','fruitGarden','rootBed']){
    await p.selectOption('#habitat',name)
    await p.selectOption('#bedView','overhead')
    await shot('narrow-'+name)
    await fitsScreen()
    if(name==='fruitGarden'){
      // The camera is just above the gooseberries in this view.
      await p.selectOption('#bedView','canes')
      await idle()
      await p.mouse.click(180,293)
      assert.equal((await idle()).picked,'1')
      assert.match(await p.textContent('#notice'),/Raspberry/)
      await p.mouse.click(180,293)
      assert.equal((await idle()).picked,'0')
    }
  }
  assert.deepEqual(errors,[])
  console.log(backend+' · 32 habitats, '+Object.keys(plantCatalog).length+' specimens, seasons, harvest, growth, path editing, LODs, mobile, idle frames passed')
}finally{
  await browser.close()
}
