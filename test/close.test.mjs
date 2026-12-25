import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { growTree } from '../src/trees.js'
import { growShrub } from '../src/shrubs.js'
import { closeBark, closeLeaves, closePlant } from '../src/close.js'

const count = g => g.attributes.position.count / 3
test('the close level keeps the crown and gives every blade an outline', () => {
  for (const [grow, form] of [[growTree, 'apple'], [growTree, 'shrub'], [growShrub, 'wildRose'], [growShrub, 'chinaRose']]) {
    const full = grow(form, { seed: 3 }), close = grow(form, { seed: 3, detail: 'close' })
    assert.equal(close.nodes, full.nodes)
    assert.ok(count(close.leaves) > count(full.leaves) * 1.4 && count(close.wood) > count(full.wood) * 1.5, form)
    full.leaves.computeBoundingBox(); close.leaves.computeBoundingBox()
    assert.ok(full.leaves.boundingBox.max.distanceTo(close.leaves.boundingBox.max) < 0.12, form)
    for (const g of [close.wood, close.leaves]) for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite), form)
    const uv = close.leaves.attributes.uv.array
    for (let i = 0; i < uv.length; i += 2) assert.ok(uv[i + 1] === -1 || (uv[i + 1] >= 0 && uv[i + 1] <= 1 && uv[i] >= 0 && uv[i] < 64), form)
  }
})
test('bent limbs end where the plain ones do', () => {
  const full = growTree('apple', { seed: 2 }).wood, close = growTree('apple', { seed: 2, detail: 'close' }).wood
  full.computeBoundingBox(); close.computeBoundingBox()
  assert.ok(full.boundingBox.max.distanceTo(close.boundingBox.max) < 0.08)
})
test('close materials extend what a material already compiles', () => {
  const calls = [], m = new THREE.MeshStandardMaterial()
  m.onBeforeCompile = () => calls.push('own'); m.customProgramCacheKey = () => 'own'
  closeLeaves(m)
  const s = { vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader, uniforms: {} }
  m.onBeforeCompile(s)
  assert.deepEqual(calls, ['own']); assert.match(s.fragmentShader, /weedBump\(normal/); assert.match(s.vertexShader, /vWeed=uv/)
  assert.match(m.customProgramCacheKey(), /leaf.*own/); assert.notEqual(m.customProgramCacheKey(), closeBark(new THREE.MeshStandardMaterial()).customProgramCacheKey())
})
test('garden plants take the leaf map that belongs to them', () => {
  const s = () => ({ vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader, uniforms: {} })
  const cabbage = closePlant(new THREE.MeshStandardMaterial(), 'cabbage'), chard = closePlant(new THREE.MeshStandardMaterial(), 'chard'), carrot = closePlant(new THREE.MeshStandardMaterial(), 'carrot'), a = s(), b = s()
  cabbage.onBeforeCompile(a); chard.onBeforeCompile(b)
  assert.equal(a.uniforms.weedMap.value, b.uniforms.weedMap.value); assert.match(a.fragmentShader, /texture2D\(weedMap/)
  assert.notEqual(cabbage.customProgramCacheKey(), carrot.customProgramCacheKey()); assert.throws(() => closePlant(new THREE.MeshStandardMaterial(), 'stone'))
})
