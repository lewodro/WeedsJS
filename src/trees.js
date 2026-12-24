// Trees with real branches and leaf blades. CPU only: no renderer, shader or DOM. Metres, y up, stem base at the origin.
import * as THREE from 'three'

function stream(seed) {
  let a = seed >>> 0
  const next = () => {
    a = a + 0x6d2b79f5 | 0
    let t = Math.imul(a ^ a >>> 15, 1 | a)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
  next.range = (a, b) => a + (b - a) * next()
  next.pick = list => list[Math.floor(next() * list.length)]
  return next
}

/** Lengths in metres. `points` and `step` set how fine the branches are, `clusters` how dense the leaves. */
export const treeForms = {
  apple: { trunk: 1.7, crown: [2.7, 1.9, 2.7], centre: 3.5, points: 520, step: 0.2, reach: 1.1, kill: 0.36, crook: 0.35, leaf: [0.125, 0.08], clusters: 18, green: [0x55702c, 0x68823a, 0x4a6428], bark: 0x5d5244, tip: 0.007 },
  pear: { trunk: 1.9, crown: [2.1, 3.0, 2.1], centre: 4.9, points: 560, step: 0.22, reach: 1.2, kill: 0.38, crook: 0.22, leaf: [0.115, 0.075], clusters: 18, green: [0x4c6b2c, 0x5d7d37, 0x42592a], bark: 0x54493d, tip: 0.007 },
  cherry: { trunk: 2.0, crown: [3.0, 2.6, 3.0], centre: 4.9, points: 600, step: 0.24, reach: 1.3, kill: 0.42, crook: 0.2, leaf: [0.15, 0.08], clusters: 17, green: [0x46622b, 0x557334, 0x3a5325], bark: 0x5a4238, tip: 0.008 },
  broad: { trunk: 2.6, crown: [4.6, 4.4, 4.6], centre: 7.0, points: 900, step: 0.36, reach: 2.0, kill: 0.62, crook: 0.22, leaf: [0.21, 0.16], clusters: 15, green: [0x3f5c28, 0x4d6c30, 0x344d24], bark: 0x5a5146, tip: 0.012 },
  poplar: { trunk: 1.4, crown: [1.7, 9.5, 1.7], centre: 11, points: 900, step: 0.4, reach: 1.9, kill: 0.55, crook: 0.08, leaf: [0.17, 0.15], clusters: 16, green: [0x40592c, 0x4f6a34, 0x354c27], bark: 0x5c5648, tip: 0.012, up: 0.55, leader: 17 },
  shrub: { trunk: 0.15, crown: [1.35, 1.0, 1.35], centre: 1.1, points: 330, step: 0.13, reach: 0.75, kill: 0.24, crook: 0.4, leaf: [0.085, 0.05], clusters: 11, green: [0x4d6b2f, 0x5f7f3b, 0x3f5a29], bark: 0x5b5040, tip: 0.005, stems: 5 }
}

function skeleton(f, r) {
  const nodes = [], add = (p, parent, dir) => nodes.push({ p, parent, dir, n: 0, pull: new THREE.Vector3() }) - 1
  const stems = f.stems ?? 1
  for (let s = 0; s < stems; s++) {
    const a = r() * 6.28, d = new THREE.Vector3(stems > 1 ? Math.cos(a) * 0.5 : r.range(-0.12, 0.12), 1, stems > 1 ? Math.sin(a) * 0.5 : r.range(-0.12, 0.12)).normalize()
    let last = add(new THREE.Vector3(stems > 1 ? Math.cos(a) * 0.12 : 0, -0.1, stems > 1 ? Math.sin(a) * 0.12 : 0), -1, d)
    for (let y = 0; y < (f.leader ?? f.trunk); y += f.step) {
      d.x += r.range(-1, 1) * f.crook * 0.25; d.z += r.range(-1, 1) * f.crook * 0.25; d.y = 1; d.normalize()
      last = add(nodes[last].p.clone().addScaledVector(d, f.step), last, d.clone())
    }
    // Scaffold limbs, so that the crown opens instead of following one leader.
    const limbsHere = stems > 1 ? 1 : f.up ? 9 : 5, turn = r() * 6.28
    for (let b = 0; b < limbsHere; b++) {
      const az = turn + b * 2.4 + r.range(-0.3, 0.3), rise = f.up ? 1.6 : r.range(0.45, 1.0), dir = new THREE.Vector3(Math.cos(az), rise, Math.sin(az)).normalize()
      let at = last - (stems > 1 ? 0 : f.up ? b * 3 : b % 3)
      const count = Math.round(f.crown[0] * r.range(0.45, 0.65) / f.step)
      for (let i = 0; i < count; i++) {
        dir.x += r.range(-1, 1) * f.crook * 0.7; dir.y += r.range(-1, 1) * f.crook * 0.7; dir.z += r.range(-1, 1) * f.crook * 0.7; dir.normalize()
        at = add(nodes[at].p.clone().addScaledVector(dir, f.step), at, dir.clone())
      }
    }
  }
  // Attraction points, denser towards the outside so that the crown reads as a shell with light inside.
  let targets = []
  while (targets.length < f.points) {
    const u = new THREE.Vector3(r.range(-1, 1), r.range(-1, 1), r.range(-1, 1)), l = u.length()
    if (l > 1 || r() > 0.25 + l * l) continue
    const lump = 1 + 0.16 * Math.sin(u.x * 5 + f.points) * Math.cos(u.z * 4.2) + 0.1 * Math.sin(u.y * 6)
    targets.push(new THREE.Vector3(u.x * f.crown[0] * lump, f.centre + u.y * f.crown[1] * (u.y < 0 ? 0.85 : 1), u.z * f.crown[2] * lump))
  }
  for (let round = 0; round < 90 && targets.length; round++) {
    const live = new Set()
    for (const t of targets) {
      let best = -1, d = (round < 3 ? f.crown[0] : f.reach) ** 2
      for (let i = 0; i < nodes.length; i++) { const e = nodes[i].p.distanceToSquared(t); if (e < d) { d = e; best = i } }
      if (best >= 0) { const n = nodes[best]; n.pull.add(t.clone().sub(n.p).normalize()); n.n++; live.add(best) }
    }
    const fresh = []
    for (const i of live) {
      const n = nodes[i], d = n.pull.clone().normalize().multiplyScalar(0.62).addScaledVector(n.dir, 0.38)
      d.x += r.range(-1, 1) * f.crook; d.y += r.range(-1, 1) * f.crook + (f.up ?? 0); d.z += r.range(-1, 1) * f.crook
      d.normalize(); n.pull.set(0, 0, 0); n.n = 0
      // Balanced pulls would sprout the same twig for ever.
      if (n.grown?.some(g => g.dot(d) > 0.82) || n.grown?.length > 2) continue
      ;(n.grown ??= []).push(d)
      fresh.push(add(n.p.clone().addScaledVector(d, f.step), i, d))
    }
    if (!fresh.length) break
    targets = targets.filter(t => !fresh.some(i => nodes[i].p.distanceToSquared(t) < f.kill ** 2))
    if (nodes.length > 5000) break
  }
  const area = new Float32Array(nodes.length)
  nodes.forEach(n => { n.kids = [] })
  nodes.forEach((n, i) => { if (n.parent >= 0) nodes[n.parent].kids.push(i) })
  for (let i = nodes.length - 1; i >= 0; i--) {
    if (!area[i]) area[i] = f.tip ** 2.3
    nodes[i].radius = area[i] ** (1 / 2.3)
    if (nodes[i].parent >= 0) area[nodes[i].parent] += area[i] * 1.02
  }
  return nodes
}

function limbs(nodes, f) {
  const pos = [], nor = [], uv = [], col = [], c = new THREE.Color(f.bark), x = new THREE.Vector3(), z = new THREE.Vector3()
  const ringAt = (n, d, sides) => {
    x.set(1, 0, 0).addScaledVector(d, -d.x); if (x.lengthSq() < 0.05) x.set(0, 0, 1).addScaledVector(d, -d.z)
    x.normalize(); z.crossVectors(x, d)
    return Array.from({ length: sides + 1 }, (_, i) => {
      const a = i / sides * Math.PI * 2, o = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(z, Math.sin(a)), flare = n.p.y < 0.35 ? 1 + (0.35 - n.p.y) * 1.1 : 1
      return { p: n.p.clone().addScaledVector(o, n.radius * flare), o, u: i / sides }
    })
  }
  nodes.forEach(n => {
    if (n.parent < 0) return
    const a = nodes[n.parent], sides = n.radius > 0.05 ? 10 : n.radius > 0.02 ? 6 : 4, thin = a.radius > n.radius * 1.9 ? { ...a, radius: n.radius * 1.25 } : a
    const A = ringAt(thin, a.parent < 0 ? n.dir : a.dir, sides), B = ringAt(n, n.dir, sides)
    for (let i = 0; i < sides; i++) for (const [q, v] of [[A[i], 0], [A[i + 1], 0], [B[i + 1], 1], [A[i], 0], [B[i + 1], 1], [B[i], 1]]) {
      pos.push(...q.p.toArray()); nor.push(...q.o.toArray()); uv.push(q.u * Math.max(0.15, n.radius * 6), q.p.y * 1.0); const k = 0.85 + 0.15 * v; col.push(c.r * k, c.g * k, c.b * k)
    }
  })
  return build(pos, nor, uv, col)
}
function build(pos, nor, uv, col) {
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  return g
}

// Blades in tufts along the thin wood. Normals lean outwards, so the crown shades as a volume.
function foliage(nodes, f, r, { density = 1, blossom = 0, blossomColour = 0xf4efe6 } = {}) {
  const pos = [], nor = [], uv = [], col = [], centre = new THREE.Vector3(0, f.centre - f.crown[1] * 0.25, 0), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), out = new THREE.Vector3(), white = new THREE.Color(blossomColour), eye = white.clone().multiplyScalar(0.55)
  const greens = f.green.map(g => new THREE.Color(g)), [L, W] = f.leaf
  const push = (o, x, y, z, c, n) => { pos.push(o.x + X.x * x + Y.x * y + Z.x * z, o.y + X.y * x + Y.y * y + Z.y * z, o.z + X.z * x + Y.z * y + Z.z * z); nor.push(n.x, n.y, n.z); uv.push(x, y); col.push(c.r, c.g, c.b) }
  for (const n of nodes) {
    if (n.radius > f.tip * 2.6 || n.parent < 0) continue
    const a = nodes[n.parent], count = Math.round(f.clusters * density * (n.kids.length ? 0.8 : 1.5) * r.range(0.6, 1.3)), flower = r() < blossom
    for (let i = 0; i < count; i++) {
      const o = a.p.clone().lerp(n.p, r()), side = r() * 6.28
      Y.set(Math.cos(side), r.range(-0.55, 0.55), Math.sin(side)).addScaledVector(n.dir, 0.5).normalize()
      o.addScaledVector(Y, r.range(0.01, 0.55) * f.step)
      X.set(r.range(-1, 1), r.range(-0.4, 0.4), r.range(-1, 1)).cross(Y).normalize(); Z.crossVectors(X, Y)
      if (Z.y < 0) { Z.negate(); X.negate() }
      out.copy(o).sub(centre).normalize()
      const nn = Z.clone().multiplyScalar(0.55).addScaledVector(out, 0.75).normalize(), k = r.range(0.72, 1.2)
      if (flower && r() < 0.55) {
        // Small open flowers: five petals round a darker eye.
        for (let b = 0; b < 3; b++) {
          const q = o.clone().addScaledVector(X, r.range(-1, 1) * L * 0.5).addScaledVector(Y, r.range(0, 1) * L * 0.5).addScaledVector(Z, 0.02), size = L * r.range(0.17, 0.23), turn = r() * 6.28
          for (let e = 0; e < 5; e++) {
            const at = (a, d) => [Math.cos(turn + e * 1.2566 + a) * size * d, Math.sin(turn + e * 1.2566 + a) * size * d, d * size * 0.35]
            for (const [t, c] of [[at(0, 0), eye], [at(-0.52, 0.75), white], [at(0, 1), white], [at(0, 0), eye], [at(0, 1), white], [at(0.52, 0.75), white]]) push(q, ...t, c, nn)
          }
        }
        continue
      }
      const c = r.pick(greens).clone().multiplyScalar(k), l = L * r.range(0.7, 1.15), w = W * r.range(0.8, 1.1) / 2, cup = w * 0.45, d = c.clone().multiplyScalar(0.9)
      for (const s of [-1, 1]) {
        const tri = [[0, 0, 0], [s * w * 0.8, l * 0.28, cup], [s * w, l * 0.55, cup], [0, 0, 0], [s * w, l * 0.55, cup], [0, l, -l * 0.12]]
        for (const t of tri) push(o, ...t, s > 0 ? c : d, nn)
      }
    }
  }
  return build(pos, nor, uv, col)
}

// Distant crown: broad sprigs along the same twigs, darker inside, with a tapered stem and a few limbs.
function distant(nodes, f, r, density) {
  const pos = [], nor = [], uv = [], col = [], tones = f.green.map(g => new THREE.Color(g)), twigs = nodes.filter(n => n.parent >= 0 && n.radius < f.tip * 2.6 && n.p.y > 0.2)
  const middle = twigs.reduce((a, n) => a.add(n.p), new THREE.Vector3()).divideScalar(twigs.length), size = Math.cbrt(f.crown[0] * f.crown[1] * f.crown[2]), n = new THREE.Vector3(), c = new THREE.Color(), v = new THREE.Vector3()
  const depth = p => Math.hypot((p.x - middle.x) / f.crown[0], (p.y - middle.y) / f.crown[1], (p.z - middle.z) / f.crown[2]), count = Math.round(290 * density)
  for (let i = 0; i < count; i++) {
    const twig = twigs[Math.floor((i + r()) / count * twigs.length)], o = nodes[twig.parent].p.clone().lerp(twig.p, r()), y = new THREE.Vector3(r.range(-1, 1), r.range(-0.5, 0.9), r.range(-1, 1)).normalize(), l = size * r.range(0.2, 0.34), w = l * r.range(0.32, 0.46)
    o.addScaledVector(y, -l * 0.3); n.copy(o).sub(middle).normalize()
    // Faces turn towards the outside, so that few of them are seen on edge.
    const x = new THREE.Vector3(r.range(-1, 1), r.range(-1, 1), r.range(-1, 1)).multiplyScalar(0.7).add(n).cross(y).normalize(), k = r.range(0.75, 1.2) * Math.min(1.1, 0.55 + 0.5 * depth(o)); n.y += 0.4; n.normalize(); c.copy(r.pick(tones))
    const a = r.range(0.3, 0.5), b = r.range(0.45, 0.7), cup = l * 0.16, z = new THREE.Vector3().crossVectors(x, y), q = [[0, 0, 0], [w, l * a, cup], [0, l, 0], [-w, l * b, cup]]
    for (const e of [0, 1, 2, 0, 2, 3]) { const [u, t, h] = q[e]; v.copy(o).addScaledVector(x, u).addScaledVector(y, t).addScaledVector(z, h); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push(u, t); const g = k * (e ? 1 : 0.7); col.push(c.r * g, c.g * g, c.b * g) }
  }
  const wood = { pos: [], nor: [], uv: [], col: [] }, bark = new THREE.Color(f.bark), girth = Math.max(...nodes.map(k => k.radius))
  const rod = (a, b, ra, rb) => { const y = b.clone().sub(a).normalize(), x = new THREE.Vector3(Math.abs(y.x) < 0.9 ? 1 : 0, 0, Math.abs(y.x) < 0.9 ? 0 : 1).cross(y).normalize(), z = new THREE.Vector3().crossVectors(x, y); for (let i = 0; i < 5; i++) { const O = j => x.clone().multiplyScalar(Math.cos(j * 1.25664)).addScaledVector(z, -Math.sin(j * 1.25664)), A = O(i), B = O(i + 1); for (const [q, e, w] of [[A, a, ra], [B, b, rb], [A, b, rb], [A, a, ra], [B, a, ra], [B, b, rb]]) { wood.pos.push(e.x + q.x * w, e.y + q.y * w, e.z + q.z * w); wood.nor.push(q.x, q.y, q.z); wood.uv.push(0, e.y); wood.col.push(bark.r, bark.g, bark.b) } } }
  const foot = new THREE.Vector3(0, -0.1, 0), fork = new THREE.Vector3(middle.x * 0.4, Math.max(f.trunk, 0.1), middle.z * 0.4)
  rod(foot, fork, girth, girth * 0.7); for (let i = 0; i < 4; i++) rod(fork, twigs[Math.floor((i + 0.5) / 4 * twigs.length)].p, girth * 0.55, girth * 0.15); if (f.leader) rod(fork, new THREE.Vector3(middle.x, f.leader, middle.z), girth * 0.7, girth * 0.2)
  return { wood: build(wood.pos, wood.nor, wood.uv, wood.col), leaves: build(pos, nor, uv, col) }
}

/**
 * Grows one tree towards points spread through its crown. Returns `{ wood, leaves, nodes }`, two geometries with vertex colours.
 * `detail` is `full`, `low` beyond about 60 m or `far` for whole landscapes: under 700 triangles with the same outline, without blossom.
 * `form` is a key of `treeForms` or an object with the same fields, `options.form` changes single fields.
 */
export function growTree(form = 'apple', { seed = 1, density = 1, blossom = 0, blossomColour, form: changes, detail = 'full' } = {}) {
  if (typeof form === 'string' && !Object.hasOwn(treeForms, form)) throw new RangeError('Unknown tree form: ' + form)
  for (const [k, v] of Object.entries({ density, blossom })) if (!(v >= 0) || !Number.isFinite(v)) throw new RangeError(k + ' must be zero or more')
  const f = { ...(typeof form === 'string' ? treeForms[form] : form) }
  // Fewer, larger leaves on fewer twigs keep the same outline and shade.
  if (!['full', 'mid', 'low', 'far'].includes(detail)) throw new RangeError('Unknown tree detail: ' + detail)
  if (detail === 'mid') Object.assign(f, { points: Math.round(f.points * 0.6), step: f.step * 1.3, reach: f.reach * 1.25, kill: f.kill * 1.25, tip: f.tip * 1.5, clusters: Math.round(f.clusters * 0.62), leaf: f.leaf.map(v => v * 1.8) })
  else if (detail !== 'full') Object.assign(f, { points: Math.round(f.points * 0.3), step: f.step * 1.8, reach: f.reach * 1.6, kill: f.kill * 1.7, tip: f.tip * 2.2, clusters: Math.round(f.clusters * 0.45), leaf: f.leaf.map(v => v * 3) })
  Object.assign(f, changes)
  const r = stream(seed * 7919 + 13), nodes = skeleton(f, r)
  if (detail === 'far') return { ...distant(nodes, f, r, density), nodes: nodes.length }
  return { wood: limbs(nodes, f), leaves: foliage(nodes, f, r, { density, blossom, blossomColour }), nodes: nodes.length }
}

/**
 * Instances a few grown trees at many places `{ at: [x, y, z], turn, scale, tall, tone, tree }`. `tree` is the index of the
 * prototype, `tall` stretches the height, `tone` brightens or darkens. Two draws per prototype.
 */
export function plantTrees(prototypes, places, { wood, leaves }) {
  if (places.some(p => !prototypes[p.tree ?? 0])) throw new RangeError('A place names a tree that does not exist')
  const group = new THREE.Group()
  prototypes.forEach((t, i) => {
    const mine = places.filter(p => (p.tree ?? 0) === i)
    if (!mine.length) return
    for (const [g, m] of [[t.wood, wood], [t.leaves, leaves]]) {
      const mesh = new THREE.InstancedMesh(g, m, mine.length), o = new THREE.Object3D()
      mine.forEach((p, j) => {
        o.position.set(...p.at); o.rotation.set(0, p.turn ?? 0, 0); const k = p.scale ?? 1; o.scale.set(k, k * (p.tall ?? 1), k); o.updateMatrix()
        mesh.setMatrixAt(j, o.matrix)
        mesh.setColorAt(j, new THREE.Color().setScalar(p.tone ?? 1))
      })
      mesh.castShadow = mesh.receiveShadow = true
      mesh.computeBoundingSphere()
      group.add(mesh)
    }
  })
  return group
}

/** Pine or spruce for whole woods: straight stem and whorls of drooping boughs, a few hundred triangles. Returns `{ wood, leaves }`. */
export function growConifer({ seed = 1, height = 18, spread = 2.5, whorls = 15, arms = 8, green = [0x2f4327, 0x3a5030, 0x283a24] } = {}) {
  const r = stream(seed), pos = [], col = [], c = new THREE.Color(), tones = green.map(g => new THREE.Color(g))
  for (let w = 0; w < whorls; w++) {
    const t = w / (whorls - 1), y = height * (0.2 + 0.78 * t), reach = spread * (1 - t) ** 0.8 * r.range(0.8, 1.15) + 0.25, turn = r() * 6.28
    for (let i = 0; i < arms; i++) {
      const a = turn + i / arms * 6.28 + r.range(-0.25, 0.25), l = reach * r.range(0.75, 1.15), half = l * 0.34, drop = l * r.range(0.25, 0.5), cos = Math.cos(a), sin = Math.sin(a), P = (d, s, h) => [cos * d - sin * s, y + h, sin * d + cos * s]
      c.copy(r.pick(tones)).multiplyScalar(r.range(0.75, 1.2))
      for (const [p, q, s] of [[P(0, 0, 0.35), P(l * 0.55, half, -drop * 0.6), P(l, 0, -drop)], [P(0, 0, 0.35), P(l, 0, -drop), P(l * 0.55, -half, -drop * 0.6)], [P(l * 0.1, 0, 0.3), P(l * 0.5, 0, -drop * 0.2 - 0.5), P(l * 0.95, 0, -drop * 0.9)]]) {
        pos.push(...p, ...q, ...s)
        for (const k of [0.45, 0.95, 1.1]) col.push(c.r * k, c.g * k, c.b * k)
      }
    }
  }
  const leaves = new THREE.BufferGeometry()
  leaves.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); leaves.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); leaves.computeVertexNormals()
  // Normals lean outwards and up, so that a crown shades as one body.
  const n = leaves.attributes.normal, v = new THREE.Vector3()
  for (let i = 0; i < n.count; i++) { v.set(pos[i * 3], 0, pos[i * 3 + 2]).normalize().multiplyScalar(0.8); n.setXYZ(i, v.x, 0.75, v.z) }
  leaves.normalizeNormals()
  const wood = new THREE.CylinderGeometry(0.03, height * 0.012, height * 0.9, 7, 1, true).translate(0, height * 0.45, 0), bark = new THREE.Color(0x57453a), m = wood.attributes.position.count
  wood.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: m }, () => bark.toArray()).flat(), 3))
  return { wood, leaves }
}

/**
 * Columnar evergreen such as the Mediterranean cypress: a spindle of steep sprays around a dark core. `spread` is the largest
 * radius, `foot` the height of the lowest sprays, `ragged` loosens the outline. Returns `{ wood, leaves }`.
 */
export function growCypress({ seed = 1, height = 14, spread = 1.15, foot = 0.5, ragged = 0.5, detail = 'full', green = [0x2c3d24, 0x36482a, 0x24331f, 0x3f4f2e] } = {}) {
  for (const [k, v] of Object.entries({ height, spread })) if (!(v > 0) || !Number.isFinite(v)) throw new RangeError(k + ' must be more than zero')
  if (!(foot >= 0 && foot < height)) throw new RangeError('foot must lie between zero and the height')
  const r = stream(seed * 6151 + 5), far = detail === 'far', low = far || detail === 'low', pos = [], nor = [], col = [], tones = green.map(g => new THREE.Color(g)), c = new THREE.Color()
  // Few strong limbs run up the column and leave shallow furrows between them.
  const ribs = Array.from({ length: 7 }, () => ({ a: r() * 6.28, twist: r.range(-0.35, 0.35), k: r.range(0.1, 0.24) }))
  const crown = height - foot
  const outline = t => (0.5 + 0.5 * Math.min(1, t / 0.2) ** 0.6) * Math.max(0, 1 - t ** 1.7) ** 0.72 + 0.015
  const radius = (t, a) => {
    let k = 0.86
    for (const b of ribs) k += b.k * (Math.max(0, Math.cos(a - b.a - b.twist * t * 6)) ** 6 - 0.16)
    return spread * outline(t) * k * (1 + ragged * 0.09 * Math.sin(t * 31 + a * 2 + seed))
  }
  const put = (p, n, k) => { pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); col.push(c.r * k, c.g * k, c.b * k) }
  const at = (t, a, k) => { const q = radius(t, a) * k; return new THREE.Vector3(Math.cos(a) * q, foot + t * crown, Math.sin(a) * q) }
  // Dark core, so that no daylight shows through.
  const rings = far ? 6 : low ? 8 : 18, sides = far ? 6 : low ? 7 : 12
  c.copy(tones[2]).multiplyScalar(0.55)
  for (let j = 0; j < rings; j++) for (let i = 0; i < sides; i++) {
    const P = (u, v) => at(v / rings, u / sides * 6.2832, 0.8), q = [P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j)]
    for (const k of [0, 1, 2, 0, 2, 3]) put(q[k], new THREE.Vector3(q[k].x, spread * 0.3, q[k].z).normalize(), 1)
  }
  // Sprays: pointed blades in pairs, pressed to the column, tips standing free.
  const count = Math.round((far ? 9 : low ? 70 : 420) * crown * Math.sqrt(spread)), size = far ? 3.6 : low ? 2.1 : 1, side = new THREE.Vector3(), up = new THREE.Vector3(), out = new THREE.Vector3(), n = new THREE.Vector3()
  for (let i = 0; i < count; i++) {
    const t = r() ** 1.12 * 0.985, a = r() * 6.2832, o = at(t, a, r.range(0.76, 1)), l = size * r.range(0.2, 0.46) * (1 - t * 0.35), w = l * r.range(0.13, 0.2)
    out.set(Math.cos(a), 0, Math.sin(a)); side.set(-out.z, 0, out.x)
    up.set(0, 1, 0).addScaledVector(out, r.range(0.04, 0.34) - 0.3 * Math.max(0, t - 0.6)).addScaledVector(side, r.range(-0.22, 0.22)).normalize()
    side.applyAxisAngle(up, r.range(-1.1, 1.1))
    c.copy(r.pick(tones)).multiplyScalar(r.range(0.75, 1.3))
    n.copy(out).multiplyScalar(0.9).addScaledVector(side, r.range(-0.35, 0.35)); n.y += 0.32; n.normalize()
    const tip = o.clone().addScaledVector(up, l), mid = o.clone().addScaledVector(up, l * 0.42)
    for (const s of [-1, 1]) {
      put(o, n, 0.55); put(mid.clone().addScaledVector(side, s * w).addScaledVector(out, 0.02), n, 0.95); put(tip, n, 1.2)
      if (!low) {
        const b = o.clone().addScaledVector(up, l * 0.12)
        put(b, n, 0.6); put(b.clone().addScaledVector(side, s * w * 1.7).addScaledVector(up, l * 0.5), n, 1.1); put(mid, n, 0.9)
      }
    }
  }
  const leaves = new THREE.BufferGeometry()
  for (const [k, v] of [['position', pos], ['normal', nor], ['color', col]]) leaves.setAttribute(k, new THREE.Float32BufferAttribute(v, 3))
  const long = Math.min(height * 0.6, foot + 2), stem = spread * 0.16
  const wood = new THREE.CylinderGeometry(stem * 0.7, stem, long + 0.1, low ? 6 : 10, 1, true).translate(0, long / 2 - 0.1, 0), bark = new THREE.Color(0x5b4b3e)
  wood.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: wood.attributes.position.count }, () => bark.toArray()).flat(), 3))
  return { wood, leaves }
}
