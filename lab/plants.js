import {cropSets,families} from './crop-sets.js'
import * as T from 'three/webgpu'
import {bindQuality} from './quality.js'
import {plantCatalog,plantSeasons,sampleClimberPath} from 'weedsjs'
import {habitats,buildHabitat,buildSpecimen,housePath} from './stages.js'
import {harvestSites} from './harvest.js'
import {createDisplay} from './display.js'

const $=q=>document.querySelector(q),params=new URLSearchParams(location.search)
const own=(o,k)=>Object.hasOwn(o,k)
const param=(key,fallback,min,max)=>{
  const raw=params.get(key)
  return raw!==null&&raw.trim()!==''&&Number.isFinite(+raw)?T.MathUtils.clamp(+raw,min,max):fallback
}
function option(id,key){
  const el=$(id)
  const value=params.get(key)
  if([...el.options].some(o=>o.value===value))el.value=value
  return el.value
}
let view=option('#gardenView','view'),tier=option('#tier','tier')
let forestView=option('#forestView','view'),scale=option('#scale','scale')
const forest=()=>!species&&site==='primeval'
let shape=option('#shape','shape'),stem=option('#stem','stem'),bloom=option('#bloom','bloom')
const formal=()=>!species&&site==='formal'
const hedging=()=>plantCatalog[species]?.group==='hedge'
const standing=own(habitats,params.get('site'))?params.get('site'):'pasture'
let site=standing,species=own(plantCatalog,params.get('species'))?params.get('species'):null
let variant=Math.floor(param('variant',0,0,2)),wire=false
let pause=params.has('pause')
let growth=param('growth',100,0,100)/100
const cutHeight=()=>species?plantCatalog[species].profile.cutHeight??.022:site==='hayfield'?.035:.022
const defaultSeason=key=>habitats[key]?.season??'peak'
let season=plantSeasons.includes(params.get('season'))?params.get('season'):species?'peak':defaultSeason(site)
let fruit=param('fruit',100,0,100)/100
const bed=()=>!species&&own(harvestSites,site)
const rootBed=()=>bed()&&!!harvestSites[site].cutaway
const cameraFor=name=>Object.keys(habitats[name].views??{})[0]
let bedView=bed()&&own(habitats[site].views,params.get('view'))?params.get('view'):cameraFor(site)
let underground=rootBed()?params.get('underground')!=='0':params.has('underground')&&params.get('underground')!=='0'
let returning=false
const picked=new Map()
let noticeTimer
function clearPicks(){
  for(const {name,index} of picked.values())world.setFruitAt(name,index,1)
  picked.clear()
  $('#notice').hidden=true
  data.picked='0'
}
const lifted=()=>plantCatalog[species]?.profile.harvest==='lift'
const harvestable=()=>!!plantCatalog[species]?.profile.harvest||species==='redCurrant'
let wide=params.has('wide')&&!species&&!!habitats[site].wide
const ageFor=key=>plantCatalog[key].profile.harvest?.79:key==='houseVine'||key==='vineyard'||key==='bramble'?.86:
  plantCatalog[key].profile.pads?.54:key==='redCurrant'?.68:key==='shrubRose'?.6:key==='virginiaCreeper'||key==='bostonIvy'?.89:key==='maize'?.93:plantCatalog[key].group==='crop'?.61:.46
let age=param('maturity',100*(species?ageFor(species):habitats[site].age),0,100)/100
let wind=param('wind',47,0,125)/100
const seed=Math.floor(param('seed',0,0,2147483647))
let world,path=housePath(),editing=false
let seconds=2.21,last=0,frame=0,growing=false,refresh=false
const display=await createDisplay($('#stage'),params.has('gl'))
const {scene,camera,canvas}=display
let quality=bindQuality(display.renderer,params,level=>{
  quality=level
  if(species&&!pinned)lod=defaultLod(species)
  prepare(false)
  display.setQuality(quality,$('#light').value)
})
const defaultLod=name=>quality===2?plantCatalog[name]?.lods.at(-1):plantCatalog[name]?.kingdom==='Animalia'?'macro':'near'
let pinned=params.has('lod'),lod=params.get('lod')??defaultLod(species)
const data=canvas.dataset
const select=(id,active)=>$(id).setAttribute('aria-pressed',String(active))
const label=(id,value)=>{$(id).textContent=value}
function hideGuide(){
  $('#guides').toggleAttribute('hidden',!editing)
  document.body.classList.toggle('editing',editing)
}
const low=()=>site==='pasture'||site==='path'||site==='hayfield'
const catalogs=[
  ['Vegetable garden','vegetables'],['Fruit garden','fruitGarden'],['Root vegetables','rootBed'],
  ['Alliums','bulbBed'],['Turnips & radishes','turnipBed'],['Heritage roots','heritageRoots'],['Brassicas','brassicas'],
  ['Garden greens','leafBed'],['Salad rows','saladBed'],['Kitchen herbs','potHerbs'],['Perennial vegetables','perennialBed'],
  ['Hay meadow','hayfield'],['Spring bulbs','bulbs'],['Window boxes','window'],['Kitchen garden','border'],['Bedding and pots','bedding'],
  ['Wild shrubs','scrub'],['Clipped hedges','hedge'],['River bank','bank'],['Floating','floating'],['Pond surface','pond'],['Shallow water','shallows'],['Seagrass & algae','lagoon'],['Reef animals','animals'],
  ['Spring woodland','spring'],['Dry stems','dried'],
  ['Pasture','pasture'],['Climbers','climber'],['Masonry','wall'],['Field margins','verge'],['Farmyard edges','waste'],
  ['Primeval woodland','primeval'],['Woodland','woodland'],['Wetland','water'],['Grass','grass'],['Tall grasses','tall'],
  ...cropSets.map((keys,i)=>[families[i],keys]),['Wildflowers','flower'],['Understory','understory']
]
const list=[]
for(const [title,name] of catalogs){
  const g=document.createElement('optgroup')
  g.label=title
  const members=Array.isArray(name)?name.map(key=>plantCatalog[key]):Object.values(plantCatalog).filter(item=>
    (item.kingdom==='Animalia'?'animals':item.group)===name)
  for(const item of members){
    const option=new Option(item.label,item.species)
    option.title=item.scientificName
    g.append(option);list.push(item.species)
  }
  $('#catalog').append(g)
}
function button(parent,text,key,fn){
  const el=document.createElement('button')
  el.textContent=text;el.dataset.key=key;el.onclick=fn
  parent.append(el)
  return el
}
const sites=Object.keys(habitats)
for(const key of sites)$('#habitat').append(new Option(habitats[key].title,key))
for(const key of plantSeasons){
  const title=key==='peak'?'In season':key[0].toUpperCase()+key.slice(1)
  $('#season').append(new Option(title,key))
}
$('#habitat').onchange=e=>showSite(e.target.value)
function stepSite(by){showSite(sites[(sites.indexOf(site)+sites.length+by)%sites.length])}
$('#prevSite').onclick=()=>stepSite(-1)
$('#nextSite').onclick=()=>stepSite(1)
$('#light').value=['cloud','sunset','noon'].includes(params.get('light'))?params.get('light'):'noon'
$('#wind').value=String(wind*100)

function labels(){
  for(const [id,value] of [['age',age],['growth',growth],['wind',wind]]){
    const percent=Math.round(value*100)
    $('#'+id).value=String(percent)
    label('#'+id+'Val',percent+'%')
  }
  label('#pause',pause?'Resume':'Pause')
  const animal=species?plantCatalog[species].kingdom==='Animalia':site==='coralGarden'
  $('#season').hidden=animal
  label('#ageLabel',animal?'Color':'Maturity')
  $('#season').value=season
  $('#shape').hidden=!hedging()
  $('#stem').hidden=!hedging()||shape==='hedge'
  $('#bloom').hidden=!formal()&&species!=='climbingRose'
  $('#gardenControls').hidden=$('#gardenCost').hidden=!formal()
  $('#forestControls').hidden=!forest()
  if(forest()){data.view=forestView;data.scale=scale}
  else delete data.scale
  $('#wide').hidden=!!species||!habitats[site].wide
  select('#wide',wide)
  label('#wide',wide?'Close view':'Wide view')
  const produce=bed()||!!plantCatalog[species]?.profile.harvest
  const lift=lifted()||rootBed()
  $('#bedControls').hidden=!bed()&&!lifted()
  $('#bedView').hidden=!bed()
  if(bed())data.view=bedView
  $('#underground').hidden=!lift
  data.underground=String(lift&&underground)
  select('#underground',underground)
  label('#underground',underground?'Hide roots':'Show roots')
  $('#yieldLine').hidden=!produce||lifted()||season==='winter'
  label('#yieldLine span',lift?'Plants':plantCatalog[species]?.profile.harvest==='head'?'Head':plantCatalog[species]?.profile.harvest==='cut'?'Foliage':bed()&&site!=='fruitGarden'?'Produce':'Fruit')
  const amount=Math.round(fruit*100)
  $('#yield').value=String(amount)
  label('#yieldVal',amount+'%')
  $('#harvest').hidden=!(produce||species==='redCurrant'||!species&&site==='cottage')||season==='winter'
  label('#harvest',returning?'Stop':fruit?'Harvest':produce?lift?'Replant':'Regrow':'Restore')
  $('#dormant').hidden=species?world.triangles!==0:(site!=='windowBox'&&site!=='pond'&&!(bed()&&site!=='fruitGarden'))||season!=='winter'
  if(!$('#dormant').hidden){
    const noGrowth=species&&growth===0&&!plantCatalog[species].profile.basal
    const picked=lifted()&&fruit===0&&season!=='winter'
    label('#dormant span',picked?'Harvested':noGrowth?'Cut to ground':'Out of season')
    label('#wake',picked?'Replant':noGrowth?'Restore plant':'Show in season')
  }
  data.season=season;data.fruit=String(fruit);data.wide=String(wide)
  label('#regrow',growing?'Stop':'Regrow')
  if(species)label('#variant','Variant '+(variant+1))
  label('#edit',editing?'Done':'Edit vine')
  select('#edit',editing);select('#wire',wire)
  label('#reset',editing?'Reset vine':'Reset')
  $('#hint span').textContent=editing?'Drag the control points':bed()&&fruit&&season!=='winter'?
    'Tap a plant to harvest or restore · Drag to orbit':'Drag to orbit · Scroll to zoom'
}
function url(){
  if(!location.protocol.startsWith('http'))return
  const p=new URLSearchParams()
  p.set('site',site)
  if(species){p.set('species',species);p.set('lod',lod);p.set('variant',variant)}
  if(formal()){p.set('view',view);p.set('tier',tier)}
  if(site==='primeval'){
    if(forestView!=='trail')p.set('view',forestView)
    if(scale!=='natural')p.set('scale',scale)
  }
  if(bed()){
    p.set('view',bedView)
    if(picked.size)p.set('picked',[...picked.keys()].join(','))
  }
  if(lifted()&&underground)p.set('underground','1')
  if(rootBed()&&!underground)p.set('underground','0')
  if(hedging())p.set('shape',shape)
  if(hedging()&&shape!=='hedge'&&+stem)p.set('stem',stem)
  if(formal()||species==='climbingRose')p.set('bloom',bloom)
  if(pause)p.set('pause','')
  if(params.has('q')||params.has('eco'))p.set('q',quality)
  if(season!==(species?'peak':defaultSeason(site)))p.set('season',season)
  if(fruit!==1)p.set('fruit',Math.round(fruit*100))
  if(wide)p.set('wide','')
  if(seed)p.set('seed',seed)
  const training=species==='vineyard'&&speciesOptions().training
  if(training)p.set('training',training)
  p.set('maturity',Math.round(age*100))
  if(growth!==1)p.set('growth',Math.round(growth*100))
  if(wind!==.47)p.set('wind',Math.round(wind*100))
  p.set('light',$('#light').value)
  if(params.has('gl'))p.set('gl','')
  history.replaceState(null,'','?'+p)
}
function speciesOptions(){
  const o={lod,variant,maturity:age}
  if(season!=='peak')o.season=season
  if(harvestable()&&fruit!==1)o.fruit=fruit
  if(lifted()&&underground)o.underground=true
  if(seed)o.seed=seed
  if(hedging())o.shape=shape
  if(hedging()&&shape!=='hedge'&&+stem)o.stem=+stem
  if(species==='climbingRose')o.bloom=bloom
  if(growth!==1)o.growth=growth
  if(plantCatalog[species].profile.basal&&growth!==1)o.cutHeight=cutHeight()
  if(species==='vineyard'&&['arch','y','lyre'].includes(params.get('training')))o.training=params.get('training')
  return o
}
function prepare(reset=true){
  if(species){
    const info=plantCatalog[species]
    if(!info.lods.includes(lod)&&!(lod==='stand'&&info.stand))lod='near'
    variant%=info.variants
  }
  const next=species?buildSpecimen(species,speciesOptions()):buildHabitat(site,
    {age,quality,seed:seed||habitats[site].seed,growth,cut:cutHeight(),path,season,fruit,tier,bloom,scale,underground:rootBed()&&underground})
  world?.dispose();world=next
  if(bed()){
    if(!data.planted&&params.has('picked')){
      for(const token of params.get('picked').split(',')){
        const [name,i]=token.split('.')
        if(own(world.plan.roots,name)&&String(+i)===i&&world.plan.roots[name][+i]){
          picked.set(name+'.'+i,{name,index:+i})
        }
      }
    }
    for(const {name,index} of picked.values())world.setFruitAt(name,index,0)
  }
  $('#notice').hidden=true
  data.picked=String(bed()?picked.size:0)
  scene.add(world.group)
  if(reset)display.setup(species??site,quality,$('#light').value,world.mesh,forest()?forestView:bed()?bedView:view)
  else if(species)display.frameSpecimen(world.mesh)
  if(reset&&wide)display.distance(true)
  if(species){
    world.mesh.material.wireframe=wire
    $('#singleCut').hidden=!plantCatalog[species].profile.basal
    label('#singleCut',growth===0?'Restore':'Mow')
    const formatter=new Intl.NumberFormat('en-US')
    const measure=world.height<1?Math.round(world.height*1000)/10+' cm':world.height.toFixed(2)+' m'
    label('#metrics',measure+' · '+formatter.format(world.triangles)+' triangles · '+(world.bytes/1024).toFixed(1)+' KiB')
    label('#kicker',(plantCatalog[species].kingdom==='Animalia'?'Reef animal ':'Specimen ')+String(list.indexOf(species)+1).padStart(2,'0')+' / '+list.length)
    const {label:title,scientificName,nameScope}=plantCatalog[species]
    label('#title',title)
    label('#scientific',scientificName)
    label('#nameScope',({genus:'Genus',family:'Family',reference:'Reference'})[nameScope]??'')
    $('#catalog').value=species
    $('#lod').replaceChildren()
    const tiers=[...plantCatalog[species].lods].reverse()
    if(plantCatalog[species].stand)tiers.push('stand')
    for(const tier of tiers){
      const el=button($('#lod'),tier[0].toUpperCase()+tier.slice(1),tier,()=>{lod=tier;pinned=true;prepare(false)})
      el.setAttribute('aria-pressed',String(lod===tier))
    }
  }else{
    const h=habitats[site]
    if(bed()){
      $('#bedView').replaceChildren()
      for(const [id,preset] of Object.entries(h.views))$('#bedView').append(new Option(preset.label,id))
      $('#bedView').value=bedView
    }
    label('#title',h.title)
    label('#kicker','Habitat '+String(Object.keys(habitats).indexOf(site)+1).padStart(2,'0')+' / '+sites.length)
    $('#links').replaceChildren()
    for(const id of h.species){
      const a=document.createElement('a')
      a.href='?site='+site+'&species='+id+(seed?'&seed='+seed:'')
      a.textContent=plantCatalog[id].label
      a.title=plantCatalog[id].scientificName
      a.onclick=e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();showPlant(id,true)}
      $('#links').append(a)
    }
  }
  label('#flowLabel',habitats[site].submerged?'Current':'Wind')
  $('#habitat').value=site
  document.body.classList.toggle('harvest',bed())
  document.body.classList.toggle('cut',!species&&low())
  document.body.classList.toggle('wall',!species&&site==='gateway')
  document.body.classList.toggle('single',!!species)
  select('#habitats',!species);select('#specimens',!!species)
  $('#snippet').hidden=true
  hideGuide();labels();url()
  data.site=site;data.species=species??'';data.lod=species?lod:formal()?tier:'auto'
  if(!formal())for(const key of ['plantTriangles','plantBytes','plantDraws'])delete data[key]
  if(!formal()&&!forest()&&!bed())delete data.view
  data.planted=String(1+Number(data.planted||0))
  request(true)
}
let previousSite
function showPlant(name,match=false){
  if(!species)previousSite={age,growth,season,fruit,wide,underground,bedView}
  if(!own(plantCatalog,name))return
  returning=false
  underground=match&&rootBed()&&underground&&plantCatalog[name].profile.harvest==='lift'
  species=name;age=match?age:ageFor(name);growth=match&&plantCatalog[name].profile.basal?growth:1
  season=match?season:'peak';fruit=match?fruit:1;wide=false
  variant=0;pinned=false;lod=defaultLod(name)
  growing=false;editing=false;prepare()
}
function showSite(name){
  const restore=species&&name===site?previousSite:null
  if(!restore)picked.clear()
  site=name;species=null;age=restore?.age??habitats[name].age
  returning=false;underground=restore?.underground??rootBed()
  bedView=restore?.bedView??cameraFor(name)
  growth=restore?.growth??1;growing=false;editing=false
  season=restore?.season??defaultSeason(site);fruit=restore?.fruit??1;wide=restore?.wide??false
  prepare()
}

function request(shadow=false){
  refresh||=shadow
  if(!frame&&!document.hidden)frame=requestAnimationFrame(draw)
  data.loopRunning=String(!!frame)
}
const numbers=new Intl.NumberFormat('en-US')
function report(){
  const {triangles,draws,bytes}=world.totals
  if(+data.plantBytes===bytes&&+data.plantDraws===draws&&+data.plantTriangles===triangles)return
  Object.assign(data,{plantTriangles:triangles,plantDraws:draws,plantBytes:bytes})
  const memory=bytes>=1048576?(bytes/1048576).toFixed(2)+' MiB':(bytes/1024).toFixed(1)+' KiB'
  label('#gardenCost',numbers.format(triangles)+' triangles · '+draws+(draws===1?' draw':' draws')+' · '+memory)
  $('#gardenCost').title=numbers.format(bytes)+' bytes of visible plant geometry, excluding scenery and shadow passes'
}
function draw(now){
  frame=0
  if(document.hidden)return
  const gap=now-last
  if(gap<1000/(quality?60:30)-.35){request();return}
  last=now
  const dt=Math.min(.06,gap*.001)
  if(!pause&&!species){
    seconds+=dt
    if(returning){
      const before=fruit
      fruit=Math.min(1,fruit+dt/4)
      if(fruit===1){returning=false;url()}
      world.setConditions({fruit})
      if(Math.floor(before*32)!==Math.floor(fruit*32)||!returning)refresh=true
      labels()
    }
    if(growing){
      const before=growth,duration=rootBed()?4:7
      growth=Math.min(1,growth+dt/duration)
      if(growth===1){growing=false;url()}
      world.setGrowth(growth,cutHeight())
      labels()
      // Cache the light for ordinary wind. Refresh during regrowth at 8 Hz.
      if(Math.floor(before*duration*8)!==Math.floor(growth*duration*8)||!growing)refresh=true
    }
  }
  world.update?.(camera,seconds,wind)
  if(formal()){if(data.view!==view)data.view=view;report()}
  if(refresh)display.invalidateShadow()
  refresh=false
  display.draw()
  if(editing)arrange()
  label('#stats',data.backend+' · '+display.range().toFixed(1)+' m · '+(quality?'60':'30')+' FPS cap')
  $('#status').hidden=true
  data.growth=growth.toFixed(4)
  data.range=display.range().toFixed(2)
  data.frames=String(1+Number(data.frames||0))
  if(!species&&!pause&&(wind>0||growing||returning))request()
  else data.loopRunning='false'
}

$('#specimens').onclick=()=>{if(!species)showPlant(habitats[site].species[0])}
$('#habitats').onclick=()=>{if(species)showSite(site)}
$('#catalog').onchange=e=>showPlant(e.target.value)
function step(delta){showPlant(list[(list.indexOf(species)+list.length+delta)%list.length])}
$('#prev').onclick=()=>step(-1)
$('#next').onclick=()=>step(1)
$('#singleCut').onclick=()=>{growth=growth===0?1:0;prepare(false)}
$('#variant').onclick=()=>{variant=(variant+1)%plantCatalog[species].variants;prepare(false)}
$('#wire').onclick=()=>{
  wire=!wire;world.mesh.material.wireframe=wire
  world.mesh.material.needsUpdate=true
  labels();request(true)
}
function conditions(){
  if(species)prepare(false)
  else{
    world.setConditions({season,fruit})
    labels();url();request(true)
  }
}
$('#season').onchange=e=>{season=e.target.value;returning=false;conditions()}
$('#wake').onclick=()=>{season='peak';growth=1;fruit=1;conditions()}
$('#yield').oninput=e=>{
  if(bed())clearPicks()
  returning=false;fruit=+e.target.value/100
  if(species)labels()
  else{world.setConditions({fruit});labels();request(true)}
}
$('#yield').onchange=()=>{if(species)prepare(false);else url()}
$('#underground').onclick=()=>{underground=!underground;prepare(false)}
$('#bedView').onchange=e=>{
  bedView=e.target.value
  $('#notice').hidden=true
  display.setup(site,quality,$('#light').value,null,bedView)
  labels();url();request(true)
}
$('#harvest').onclick=()=>{
  if(bed())clearPicks()
  if(returning)returning=false
  else if(fruit){
    fruit=0
    if(rootBed()){growing=false;growth=1;world.setGrowth(1)}
  }else if(!bed()||pause)fruit=1
  else if(rootBed()){
    fruit=1;growth=0;growing=true;world.setGrowth(0)
  }else returning=true
  conditions()
}
$('#wide').onclick=()=>{
  wide=!wide;display.distance(wide);labels();url();request(true)
}
$('#light').onchange=e=>{display.light(e.target.value);url();request(true)}
$('#scale').onchange=e=>{
  scale=e.target.value;world.setScale(scale)
  labels();url();request(true)
}
$('#forestView').onchange=e=>{
  forestView=e.target.value
  display.setup('primeval',quality,$('#light').value,null,forestView)
  labels();url();request(true)
}
$('#gardenView').onchange=e=>{
  view=e.target.value
  display.setup('formal',quality,$('#light').value,null,view)
  url();request(true)
}
$('#bloom').onchange=e=>{
  bloom=e.target.value
  if(species)prepare(false)
  else{world.setBloom(bloom);url();request(true)}
}
$('#tier').onchange=e=>{
  tier=e.target.value;data.lod=tier
  world.setTier(tier);url();request(true)
}
$('#shape').onchange=e=>{shape=e.target.value;prepare(false)}
$('#stem').onchange=e=>{stem=e.target.value;prepare(false)}
$('#pause').onclick=()=>{pause=!pause;labels();url();request()}
$('#wind').oninput=e=>{wind=+e.target.value/100;labels();request()}
$('#wind').onchange=url
$('#age').oninput=e=>{
  age=+e.target.value/100
  labels()
  if(!species){world.setAge(age);request(true)}
}
$('#age').onchange=()=>{if(species)prepare(false);else url()}
function cutTo(value,play=false){
  growth=value;growing=play
  if(growing)pause=false
  world.setGrowth(value,cutHeight());labels();url();request(true)
}
$('#growth').oninput=e=>cutTo(+e.target.value/100)
$('#mow').onclick=()=>cutTo(0)
$('#regrow').onclick=()=>cutTo(growing?growth:growth>=1?0:growth,!growing)
$('#reset').onclick=()=>{
  if(editing){path=housePath();prepare(false)}
  else{wide=false;display.reset();labels();url();request(true)}
}

async function copy(code){
  label('#code',code);$('#snippet').hidden=false
  let copied=false
  try{await navigator.clipboard.writeText(code);copied=true}catch{}
  label('#copyNote',copied?'Copied to clipboard':'Select and copy the code')
}
$('#copy').onclick=()=>{
  const keys=Object.entries(speciesOptions()).map(([k,v])=>k+': '+JSON.stringify(v)).join(', ')
  copy("import { createPlantGeometry } from 'weedsjs/geometry'\n\nconst geometry = createPlantGeometry('"+species+"', {\n  "+keys+"\n})")
}
$('#pathCode').onclick=()=>copy("import { createWallPlant } from 'weedsjs'\n\nconst grapevine = createWallPlant({\n  species: 'houseVine',\n  path: "+JSON.stringify(path)+",\n  seed: "+(seed||habitats.gateway.seed)+",\n  allowAt: (x, y) => Math.hypot(x, Math.max(0, y - 1.55)) > 0.855,\n  maturity: "+age+"\n})")
$('#dismiss').onclick=()=>$('#snippet').hidden=true
const guides=$('#guides'),route=$('#route')
const handles=path.map((_,i)=>{
  const c=document.createElementNS('http://www.w3.org/2000/svg','circle')
  c.setAttribute('r','9');c.dataset.point=i
  c.setAttribute('tabindex','0');c.setAttribute('aria-label','Path point '+(i+1))
  guides.append(c)
  return c
})
function project(p){
  const pos=new T.Vector3(p[0],p[1],.035).project(camera)
  return [(1+pos.x)*.5*innerWidth,(1-pos.y)*.5*innerHeight]
}
function arrange(){
  const {samples}=sampleClimberPath(path,.045)
  route.setAttribute('d','M'+samples.map(v=>project([v.x,v.y]).join(',')).join('L'))
  for(const [i,p] of path.entries()){
    const [x,y]=project(p)
    handles[i].setAttribute('cx',x);handles[i].setAttribute('cy',y)
  }
}
$('#edit').onclick=()=>{
  editing=!editing;hideGuide();labels()
  display.editPath(editing)
  if(editing)arrange()
  request(true)
}
let active=null
const surface=new T.Plane(new T.Vector3(0,0,1),-.035)
const probe=new T.Raycaster(),hit=new T.Vector3()
function setPoint(i,x,y){
  x=T.MathUtils.clamp(x,-3.36,3.36)
  const lintel=Math.abs(x)<.96?1.55+Math.sqrt(.96*.96-x*x):0
  y=i===0?0:T.MathUtils.clamp(y,Math.max(.09,lintel),3.7)
  if(i===0)x=Math.min(-.99,x)
  const next=path.slice()
  next[i]=[Math.round(x*100)/100,Math.round(y*100)/100]
  if([next[i-1],next[i+1]].some(p=>p&&Math.hypot(p[0]-x,p[1]-y)<.09))return
  try{
    const {samples}=sampleClimberPath(next,.05)
    if(samples.some(p=>Math.hypot(p.x,Math.max(0,p.y-1.55))<.893))return
  }catch{return}
  path=next;arrange()
}
for(const [i,el] of handles.entries()){
  el.onpointerdown=e=>{
    el.setPointerCapture(e.pointerId)
    active={id:e.pointerId,i,old:path}
  }
  el.onpointermove=e=>{
    if(active?.id!==e.pointerId||i!==active.i)return
    probe.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
    if(probe.ray.intersectPlane(surface,hit))setPoint(i,hit.x,hit.y)
  }
  el.onpointerup=el.onlostpointercapture=e=>{
    if(active?.id!==e.pointerId)return
    const dirty=path!==active.old
    active=null
    if(dirty)prepare(false)
  }
  el.onpointercancel=()=>{if(active){path=active.old;active=null;arrange()}}
  el.onkeydown=e=>{
    const d={ArrowLeft:[-.03,0],ArrowRight:[.03,0],ArrowUp:[0,.03],ArrowDown:[0,-.03]}[e.key]
    if(!d)return
    e.preventDefault();setPoint(i,path[i][0]+d[0],path[i][1]+d[1])
  }
  el.onkeyup=e=>{if(e.key.startsWith('Arrow'))prepare(false)}
}

function pickPlant(e){
  if(!bed()||season==='winter'||!fruit||growth<.4||growing||returning)return
  probe.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera)
  const target=world.plantAt(probe.ray)
  if(!target)return
  const {name,index}=target,key=name+'.'+index
  const restore=picked.delete(key)
  if(!restore)picked.set(key,target)
  world.setFruitAt(name,index,restore?1:0)
  data.picked=String(picked.size)
  label('#notice',plantCatalog[name].label+' · '+(restore?'Restored':'Harvested'))
  $('#notice').hidden=false
  clearTimeout(noticeTimer)
  noticeTimer=setTimeout(()=>{$('#notice').hidden=true},1540)
  url();request(true)
}
const pointers=new Map()
function spacing(){
  const [a,b]=pointers.values()
  return b?Math.hypot(a.x-b.x,a.y-b.y):0
}
canvas.onpointerdown=e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,travel:0})
  if(pointers.size>1)for(const p of pointers.values())p.travel=Infinity
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
  const pt=pointers.get(e.pointerId)
  if(!pt)return
  const dx=e.clientX-pt.x,dy=e.clientY-pt.y,d=spacing()
  pt.travel+=Math.hypot(dx,dy)
  pt.x=e.clientX;pt.y=e.clientY
  if(pointers.size===1)display.drag(dx,dy)
  else if(d>1)display.drag(0,0,d/Math.max(1,spacing()))
  request(true)
}
canvas.onpointerup=e=>{
  const tap=pointers.get(e.pointerId)?.travel<=5
  pointers.delete(e.pointerId)
  if(tap)pickPlant(e)
}
canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId)
canvas.addEventListener('wheel',e=>{
  e.preventDefault()
  display.drag(0,0,Math.exp(T.MathUtils.clamp(e.deltaY*.0012,-.37,.37)))
  request(true)
},{passive:false})
window.addEventListener('resize',()=>{display.resize();request(true)})
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    $('#snippet').hidden=true
    if(editing)$('#edit').click()
    else if(species)showSite(site)
  }
})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){cancelAnimationFrame(frame);frame=0;data.loopRunning='false'}
  else{last=performance.now();request()}
})
prepare()
