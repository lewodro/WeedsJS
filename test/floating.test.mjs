import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { createFloating } from '../src/floating.js'
import { createPlantGeometry } from '../src/geometry.js'
import { random } from '../src/seed.js'

const lily = [0, 1, 2].map(variant => createPlantGeometry('yellowPondLily', { lod: 'near', variant }))
function patch(count, size, options) {
  const r = random(5), water = createFloating(options), out = []
  for (let i = 0; i < count; i++) {
    const variant = i % 3, place = water.add(lily[variant], { at: [(r() - 0.5) * size, -1.2, (r() - 0.5) * size], turn: r() * 6.28, scale: 0.7 + 0.45 * r() })
    if (place) out.push({ variant, place })
  }
  return { water, out }
}
const mesh = ({ variant, place }) => {
  const m = new THREE.Mesh(lily[variant], new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))
  m.position.set(...place.at); m.rotation.y = place.turn; m.scale.setScalar(place.scale); m.updateMatrixWorld()
  return m
}
test('leaves of neighbours never pass through each other', () => {
  const { out } = patch(160, 3), meshes = out.map(mesh), ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0)
  assert.ok(out.length > 10 && out.length < 120, `${out.length} plants`)
  // Seen from above, every column of points holds the whole of one plant above the whole of the other, in the same order.
  const boxes = meshes.map(m => new THREE.Box3().setFromObject(m))
  let shared = 0
  for (let i = 0; i < meshes.length; i++) for (let j = 0; j < i; j++) {
    const b = boxes[i].clone().intersect(boxes[j]); if (b.isEmpty()) continue
    for (let x = b.min.x; x < b.max.x; x += 0.015) for (let z = b.min.z; z < b.max.z; z += 0.015) {
      ray.set(new THREE.Vector3(x, 1, z), down)
      const a = ray.intersectObject(meshes[j]), c = ray.intersectObject(meshes[i]); if (!a.length || !c.length) continue
      shared++
      assert.ok(Math.min(...c.map(h => h.point.y)) > Math.max(...a.map(h => h.point.y)), `plants ${j} and ${i}`)
    }
  }
  assert.ok(shared > 0, 'some rims lie on each other')
})
test('plants stay near the water and leave no room to small floats', () => {
  const { water, out } = patch(120, 3, { lift: 0.012 }), weed = createPlantGeometry('duckweed', { lod: 'near' })
  for (const { place } of out) assert.ok(place.at[1] >= -1.2 && place.at[1] <= -1.188)
  const [x, , z] = out[0].place.at
  assert.equal(water.add(weed, { at: [x + 0.1, -1.2, z] }, { overlap: 0 }), null)
  assert.ok(water.add(weed, { at: [9, -1.2, 9] }, { overlap: 0 }))
  const near = Array.from({ length: 400 }, (_, i) => water.covered(8.9 + (i % 20) / 100, 8.9 + Math.floor(i / 20) / 100))
  assert.ok(near.includes(true) && near.includes(false) && !water.covered(20, 20))
})
test('wrong input is named', () => {
  assert.throws(() => createFloating({ overlap: 2 }), /overlap/)
  for (const o of [{ overlap: NaN }, { overlap: Infinity }, { lift: Infinity }, { lift: -1 }, { gap: Infinity }, { gap: -1 }]) assert.throws(() => createFloating(o), /overlap/)
  assert.throws(() => createFloating().add({}, { at: [0, 0, 0] }), /geometry/)
  assert.throws(() => createFloating().add(null, { at: [0, 0, 0] }), /geometry/)
  assert.throws(() => createFloating().add(lily[0], { at: [0, NaN, 0] }), /position/)
  assert.throws(() => createFloating().add(lily[0]), /position/)
  for (const at of [[0, 0], [0, 0, 0, 0], [0, Infinity, 0]]) assert.throws(() => createFloating().add(lily[0], { at }), /position/)
  for (const p of [{ turn: Infinity }, { turn: NaN }, { scale: Infinity }, { scale: 0 }, { scale: -1 }, { tall: Infinity }, { tall: 0 }]) assert.throws(() => createFloating().add(lily[0], { at: [0, 0, 0], ...p }), /position/)
  for (const limits of [{ overlap: 2 }, { overlap: -1 }, { overlap: NaN }, { lift: -1 }, { lift: Infinity }, { lift: NaN }]) assert.throws(() => createFloating().add(lily[0], { at: [0, 0, 0] }, limits), /overlap|limits/)
  const broken = new THREE.BufferGeometry(); broken.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 0, Infinity], 3))
  assert.throws(() => createFloating().add(broken, { at: [0, 0, 0] }), /finite/)
})
