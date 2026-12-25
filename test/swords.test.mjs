import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import {growSwordPlant,swordForms} from '../src/swords.js'

const triangles=g=>g.attributes.position.count/3,box=g=>new THREE.Box3().setFromBufferAttribute(g.attributes.position)
test('every form is finite, stands on the ground and faces outwards',()=>{
  for(const form of Object.keys(swordForms)){
    const plant=growSwordPlant(form,{seed:3})
    for(const g of [plant.wood,plant.leaves]){for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite),form);for(let i=0;i<g.attributes.normal.count;i+=7){const n=new THREE.Vector3().fromBufferAttribute(g.attributes.normal,i);assert.ok(Math.abs(n.length()-1)<1e-3,form)}}
    const b=box(plant.leaves),f=swordForms[form];assert.ok(b.max.y>f.stem+f.leaf[0]*.5&&b.max.y<f.stem*1.1+f.leaf[0]*1.3,form+' '+b.max.y);assert.ok(Math.abs(box(plant.wood).min.y)<.09,form)
  }
})
test('detail gets lighter and keeps the outline',()=>{
  const [full,mid,low]=['full','mid','low'].map(detail=>growSwordPlant('dracaena',{detail})),n=p=>triangles(p.wood)+triangles(p.leaves)
  assert.ok(n(mid)<n(full)*.5&&n(low)<n(mid)*.4);const a=box(full.leaves).getSize(new THREE.Vector3()),b=box(low.leaves).getSize(new THREE.Vector3());assert.ok(b.y>a.y*.7&&b.x>a.x*.7)
})
test('lean moves the head aside, heads fork the stem',()=>{
  const middle=p=>box(p.leaves).getCenter(new THREE.Vector3()),off=v=>Math.hypot(v.x,v.z)
  assert.ok(off(middle(growSwordPlant('dracaena',{lean:1})))>off(middle(growSwordPlant('dracaena',{lean:0})))+.3)
  assert.ok(triangles(growSwordPlant('dracaena',{form:{heads:3}}).leaves)>triangles(growSwordPlant('dracaena').leaves)*2.5)
})
test('the same seed grows the same plant, nonsense is refused',()=>{
  assert.deepEqual(growSwordPlant('yucca',{seed:5}).leaves.attributes.position.array,growSwordPlant('yucca',{seed:5}).leaves.attributes.position.array)
  for(const f of [()=>growSwordPlant('palm'),()=>growSwordPlant('yucca',{detail:'far'}),()=>growSwordPlant('yucca',{lean:2}),()=>growSwordPlant('yucca',{form:{count:0}})])assert.throws(f,RangeError)
})
test('nonsense form fields are refused before they reach the mesh',()=>{
  const bad=[{widest:1},{widest:NaN},{widest:-0.1},{leaf:[Infinity,1]},{leaf:[1]},{leaf:[0,1]},{leaf:undefined},{lift:[Infinity,0]},{lift:[NaN,0]},{lift:[0]},
    {stem:Infinity},{stem:-1},{girth:Infinity},{girth:0},{fork:Infinity},{fork:2},{fork:-1},{sag:NaN},{fold:Infinity},{thick:-1},{thick:Infinity},
    {dead:NaN},{dead:2},{heads:1.5},{heads:Infinity},{heads:0},{count:1.5},{count:Infinity},{green:[]},{green:NaN},{bark:NaN}]
  for(const form of bad)assert.throws(()=>growSwordPlant('dracaena',{form}),RangeError,JSON.stringify(form))
  for(const fork of [0,1])for(const g of Object.values(growSwordPlant('dracaena',{form:{heads:2,fork,dead:0,widest:0}})))for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
})
