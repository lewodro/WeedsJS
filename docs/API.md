# WeedsJS API

[Field lab](https://maxliebscher.github.io/WeedsJS/) · [Plant library](https://maxliebscher.github.io/WeedsJS/plants.html) · [Quick start](../README.md#quick-start) · [Light study](https://maxliebscher.github.io/WeedsJS/example.html)

[Plants](#individual-plant-geometry) · [Harvest](#harvest) · [Terrain](#terrain-and-fixed-roots) · [Woodland](#primeval-woodland) · [Stands](#distant-stands) · [Seasons](#seasonal-collection) · [Grass](#grass-settings) · [Crops](#crops) · [Vineyards](#vineyards) · [Staked vines](#staked-vines) · [Biomes](#biomes) · [Flower strips](#flower-strips-and-habitat-masks) · [Surface](#surface-and-lighting) · [Growth](#growth-and-mowing) · [Wind](#shared-weather) · [Contact](#plant-contact) · [Performance](#costs-and-limits)

[Individual geometry](#individual-plant-geometry) · [Scientific names](#scientific-names) · [Typed arrays](#buffers-for-another-renderer) · [Raw templates](#original-template-attributes) · [Leaf coats](#leaf-coats) · [Mowing](#ground-cover-and-mowing) · [Ponds](#ponds-and-shallow-water) · [Formal gardens](#formal-gardens) · [Trees](#orchard-and-woodland-trees) · [Flowering shrubs](#flowering-shrubs) · [Sword-shaped leaves](#plants-with-sword-shaped-leaves) · [Turf for WebGL](#turf-for-the-classic-renderer) · [Row crops for WebGL](#row-crops-for-the-classic-renderer) · [Groves for WebGL](#groves-for-the-classic-renderer) · [Floating plants](#seats-for-floating-plants) · [Tree cards](#tree-cards) · [Wall plants](#wall-plants) · [Moss and lichens](#moss-and-lichens)

## Individual plant geometry

The subpath `weedsjs/geometry` needs the Three.js peer but has no dependency on `three/webgpu`, TSL, the DOM or a graphics device. Use it in Node, in a worker or with your own renderer. Build one template for each species, variant, detail level and growth stage you use. Share it across instances.

```js
import * as THREE from 'three'
import { plantCatalog, createPlantGeometry } from 'weedsjs/geometry'

const species = 'dandelion'
const geometry = createPlantGeometry(species, {
  variant: 1, lod: 'near', maturity: 0.96, growth: 1
})
const { roughness, metalness } = geometry.userData.material
const material = new THREE.MeshStandardMaterial({
  vertexColors: true, side: THREE.DoubleSide, roughness, metalness
})
const plant = new THREE.Mesh(geometry, material)
scene.add(plant)

console.log(plantCatalog[species].lods, geometry.boundingBox)
// On unload remove the mesh and dispose the geometry and material you own.
```

Plants use local meters with Y pointing up. Roots default to the origin. A wall guide starts at its first point. Hedges follow their path and topiary uses its center. The **Specimens** view in `plants.html` normalizes the model for inspection. Its height label shows the actual mesh height. **Copy JS** copies the exact selection. The unscaled geometry is suitable for instancing.

| Group | Catalog keys |
| --- | --- |
| Vegetable garden | `tomato`, `bellPepper`, `bean`, `cucumber`, `cabbage`, `pumpkin` |
| Fruit garden | `strawberry`, `blueberry`, `gooseberry`, `raspberry`, `fig` |
| Vineyard without wires | `stakeVine` ([details](#staked-vines)) |
| Root vegetables | `carrot`, `beetroot` (see also `potato` and `beet` below) |
| Hay meadows | `greatBurnet`, `brownKnapweed`, `redClover`, `oxeyeDaisy` |
| Spring bulbs | `grapeHyacinth` |
| Window boxes | `trailingPelargonium`, `uprightGeranium`, `nasturtium` |
| Kitchen gardens | `lavender`, `calendula`, `dahlia`, `redCurrant`, `shrubRose` |
| Bedding and pot plants | `blueFescue`, `variegatedSedge`, `threadleafCoreopsis`, `petunia`, `potChrysanthemum` |
| Wild shrubs | `hazel`, `blackthorn` |
| Quiet water | `meadowsweet`, `purpleLoosestrife`, `duckweed` |
| Submerged lagoon | `turtleGrass`, `seaFeather`, `scrollAlga`, `seaCactus`, `redOgo`, `blueFork` |
| Reef garden | `reefRose`, `coralWeed` plus `redOgo`, `blueFork`, `scrollAlga` and `seaFeather` |
| Coral garden | `seaAnemone`, `seaFan`, `tableCoral`, `brainCoral`, `seaStar`, `seaCucumber`, `cushionSponge`, `antlerAlga` and `turtleGrass` |
| Pond surface | `whiteWaterLily`, `yellowPondLily`, `frogbit`, `pondweed`, `waterCrowfoot` |
| Shallow water | `arrowhead`, `floweringRush`, `marshMarigold` |
| Spring woodland | `wildGarlic`, `woodAnemone`, `fiddlehead` |
| Winter margins | `teasel`, `thistle`, `dryStems` |
| Primeval woodland | `ostrichFern`, `bracken`, `royalFern`, `butterbur`, `giantHorsetail`, `hartsTongue` |
| Low cover | `whiteClover`, `daisy`, `plantain`, `dandelion` |
| Clipped hedges | `boxHedge`, `yewHedge`, `hornbeamHedge` |
| Wall climbers | `ivy`, `bostonIvy`, `virginiaCreeper`, `honeysuckle`, `clematis`, `houseVine`, `climbingRose` |
| Masonry joints | `stonecrop`, `wallFern` |
| Field margins | `wildCarrot`, `chicory`, `bugloss`, `mullein`, `yarrow` |
| Farmyard edges | `dock`, `burdock` |
| Woodland | `woodFern` |
| Wet ground | `sedge`, `rush`, `cattail`, `yellowIris` |
| Grass and tall stands | `meadow`, `painterly`, `lawn`, `hay`, `reeds` |
| Crops and vines | `maize`, `wheat`, `barley`, `rapeseed`, `sunflower`, `potato`, `beet`, `oats`, `rye`, `flax`, `buckwheat`, `vineyard` |
| Field flowers and borders | `poppy`, `cornflower`, `chamomile`, `bramble`, `nettle`, `hollyhock`, `sage` |

`plantCatalog[key]` is read-only. Each entry has a label, `scientificName`, `nameScope`, group, nominal height, profile, variant count and supported levels in ascending detail. Choose `'far'`, `'mid'` or `'near'` (default). Maize, blackberry and the seven [reef animals](#coral-garden) also have `'macro'`. Numeric indices follow the same order, starting at zero. `distances` contains suggested switch radii in descending meters. For example, below the first radius switch from far to mid. Use hysteresis when implementing your own LOD selection.

The integer `variant` ranges from 0 to `variants - 1`. Reeds have two common reed variants. Cattail has its own entry. An optional integer `seed` varies individual details in generators that use a random stream. The three vineyard stocks are fixed shapes. Use `training: 'arch' | 'y' | 'lyre'` to select the form. This returns the stock without posts, wires or ground cover. For a facade use `houseVine`. For one vine on its own stake use [`stakeVine`](#staked-vines).

The neutral pose bakes growth, cut height, maturity, wetness, drought, season and fruit retention. It excludes view-dependent effects, wind and contact. Hedge plans and baked stands can include terrain elevations. Normals and linear colors are ready to use. The field factories below animate the same source forms with per-instance variation. A standard material will respond to a scene differently from the field's thin-leaf shader.

### Scientific names

Use the asset ID for storage and the scientific name for display. Multiple assets can share a name. For example, kale and cauliflower have distinct IDs and both belong to *Brassica oleracea*.

```js
import { plantTaxa } from 'weedsjs/geometry'

const { scientificName, nameScope } = plantTaxa.ivy  // Hedera helix, species
const reference = plantTaxa.cushionMoss            // Leucobryum glaucum, reference
```

Both `weedsjs` and `weedsjs/geometry` export the read-only `plantTaxa` map. It covers the 191 entries in `plantCatalog` and the six presets in `surfaceProfiles`. The two fields also appear on each profile, plant template, plant or stand data object, and the `userData` of baked geometries. In mixed flower and reed stands, inspect each mesh. For surface cover, inspect the individual tuft batches in `getSurfaceData(...).tufts`. A mixed layer has no single scientific name.

| `nameScope` | What the name describes |
| --- | --- |
| `species`, `subspecies` | A named species or subspecies, such as [emmer](https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A77189274-1/general-information) |
| `genus`, `family` | A broader group, such as *Carex* for sedges or Poaceae for grass styles |
| `aggregate` | A group of closely related species, marked with `agg.` as in [water crowfoot](https://www.floraweb.de/php/artenhome.php?suchnr=23494) |
| `hybrid` | A hybrid name with a multiplication sign, such as *Fragaria × ananassa* |
| `reference` | A botanical model for a stylized form, such as [*Protoparmeliopsis muralis*](https://britishlichensociety.org.uk/resources/species-accounts/protoparmeliopsis-muralis) for silver lichen. The geometry alone cannot establish its species. |

### Buffers for another renderer

```js
import { getPlantData, getPlantMap } from 'weedsjs/geometry'

const plant = getPlantData('yellowIris', { lod: 'mid', maturity: 0.54 })
const { position, normal, color, uv, joint, organ, transmission } = plant.attributes
const triangles = plant.index.length / 3
const partName = plant.material.organs[organ[0]]
const bounds = plant.bounds
const detail = plant.material.map ? getPlantMap(plant.material.map) : null
```

`getPlantData` returns a structured-cloneable record. Every call owns fresh typed arrays. Transfer the attribute and index buffers to a worker if appropriate. Reuse the result across placements. No device, shader or texture upload is created.

| Channel | Layout and meaning |
| --- | --- |
| `position`, `normal` | Float32 × 3. Local positions and unit normals. |
| `color` | Float32 × 3. Linear sRGB pigment. No tone mapping or gamma conversion has been applied. |
| `uv` | Float32 × 2. Local procedural coordinates. Overlap and values outside the unit square are intentional. |
| `joint` | Float32 × 3. Attachment point in the same frame as the vertex. |
| `organ` | Uint8 × 1. Index into this plant's `material.organs` table. |
| `transmission` | Float32 × 1. Thin-tissue weight for custom leaf lighting. |
| `index` | Uint16 or Uint32 triangle indices. Element counts are given by `components` for the vertex channels. |
| `bounds` | `min` and `max` triples covering only referenced vertices. Fully absent geometry has empty arrays and zero bounds. |

`material` includes the color space, two-sided flag, roughness, metalness and optional detail map key. `getPlantMap('tissue')`, `getPlantMap('vine')`, `getPlantMap('boxHedge')`, `getPlantMap('yewHedge')` and `getPlantMap('hornbeamHedge')` generate 256 × 256 linear RGBA data on demand. The 128 × 128 `pad` map packs flecks, radial veins, petal folds and the leaf rim. Two 192 × 192 maps cover broad woodland leaves. `palmate` packs veins, rib relief, mottling and a rim mask for butterbur. `strap` packs veins, rib relief, underside spore stripes and a rim mask for hart’s-tongue fern. For both, sample the leaf UVs with clamped edges and mipmaps. Use the blue channel of `strap` only on back faces. The returned record includes channel labels, wrap mode, dimensions and pixel bytes. These are detail masks. Use vertex colors as the base color. Cache one copy of each required map in your asset manager.

### Original template attributes

```js
import { getPlantTemplate } from 'weedsjs/geometry'

const mesh = getPlantTemplate('maize', { variant: 2, lod: 'macro' })
const { attributes, index, start, count, material } = mesh
const visibleIndices = index.array.subarray(start, start + count)
const pos = attributes.position
console.log(pos.getX(visibleIndices[0]))
```

This is the low-level, unposed template used by the procedural systems. Select the draw range using **index** offsets `start` and `count`. Some near meshes skip a coarse hull stored at the front of the buffer. For example, `bramble` replaces the five-point canes at `near` and `macro` with a smoother curve through the same five points. With a Three.js `BufferGeometry`, call `geometry.setDrawRange(start, count)` to draw one surface. `getPlantData` already extracts the requested range.

Attributes can be interleaved, so respect `data.stride`, `offset` and `itemSize`, or use the standard attribute getters. Crop and wild plants use `tint` (fresh linear RGB and transmission), `ripeTint`, `organ` (part, longitudinal fraction, lateral coordinate, emergence), `hinge` (attachment and tier) and optional `anchor`. Maize and sunflowers include `curl` and `curlNormal` morph offsets. In a vineyard template, `spur` stores the shoot origin and part, `hinge` the local attachment and birth, and `organ` the detail UVs, tone and exposure. Grass uses parametric ribbon positions and a `shape` direction, blade number and role. Use `getPlantData` for conventional XYZ geometry.

## Terrain and fixed roots

Grass, field crops, wild plants, hedges, vineyards and biomes accept `surfaceAt(x, z, out)`. Use the same triangle to interpolate the local ground height and its upward normal. One callback replaces the height and four neighbouring height samples that grass otherwise needs for a slope. Masks reject candidates first. A stationary camera does not resample the terrain during wind or growth updates.

```js
import { createGrass } from 'weedsjs'

const sward = createGrass({
  extent: 24,
  surfaceAt(x, z, out) {
    // An analytic plane. A terrain system can fill both fields from one hit.
    out.height = 0.1 * x - 0.04 * z
    out.normal.set(-0.1, 1, 0.04).normalize()
  }
})
```

You can also return `{ height, normal }`. Use a vector or an XYZ array. All values must be finite and the normal must have a positive Y component. The generator reuses `out` for the next root. `surfaceAt` takes precedence over `heightAt`. Grass and low foliage follow the slope near the root. The upper canopy grows upright. Vineyard posts and stocks take the sampled height and stay vertical.

Pass `roots` to `createCrop`, `createWildPlant` or `createUnderstory` for exact placement. The array replaces the automatic lattice, density masks and spacing checks. Give each plant local `x` and `z` in meters. Optional fields are `y`, positive `scale` (default 1), `yaw` in radians (default 0, positive turns +X towards +Z), `variant` and `vigor` from 0 to 1. For fixed roots the position seed selects the variant. Explicit `y` skips terrain sampling. Supply a new array when rebuilding a changed planting.

## Distant stands

```js
import { createWildPlant } from 'weedsjs'
import { getStandData, createStandGeometry } from 'weedsjs/geometry'

const roots = Array.from({ length: 16 }, (_, i) => ({
  x: (i - 7.5) * 0.53, z: 0.08 * Math.sin(i),
  yaw: i * 2.4, variant: i % 3
}))

// A moving camera in the field renderer
const bed = createWildPlant({ species: 'lavender', roots, distance: 36, standAt: 10 })
scene.add(bed.group)
bed.update(camera, seconds, 0.45)

// The same layout as a static mesh or as raw arrays for another renderer
const geometry = createStandGeometry('lavender', { roots })
const patch = getStandData('lavender', { roots, season: 'summer' })
console.log(patch.roots, patch.lod, patch.index.length / 3)
```

The two geometry calls are alternatives for a host that manages its own chunks. They bake one indexed draw per species and patch. Each variant and retained fruit amount is built once per call. Positions and joints include each root transform. The arrays follow the [single-plant layout](#buffers-for-another-renderer) and switch to 32-bit indices above 65,535 vertices. A baked patch stores its root count in `roots` or `geometry.userData.roots`. It has no animated wind, contact, lighting, per-instance vigor or camera fades. Cache the result per chunk and dispose of the geometry when unloading it.

`plantCatalog[key].stand` indicates a compact representation for wild plants, understory plants, clipped hedges and wall climbers. It preserves the indexed detail levels in `lods` and adds the string selector `lod: 'stand'`. The shape groups leaves, stems and flower heads separately, keeping their height, pigment and growth channels. Wild shrubs use a closed crown of about 700 triangles with enlarged folded leaves, so a planted slope reads as a thicket from roughly ten meters. For other species the batch helpers use `'far'` by default. Pass `lod: 'near'` or any supported level to bake the same roots at that detail.

`standAt` sets the transition distance in meters for wild or understory plants. The renderer staggers a short overlap per root and narrows each layer around its attachment. Both layers share the material and weather. This can temporarily draw two forms of a root. The first thirteen groups of the [catalog](#individual-plant-geometry) use this automatically as single-species fields. Set `standAt: false` to keep the ordinary far mesh until the distance cutoff. A custom engine can choose its own switch distance and overlap using the two baked meshes.

## Harvest

| Bed | Plants | Default length | Row spacing |
| --- | --- | ---: | ---: |
| [Vegetable garden](https://maxliebscher.github.io/WeedsJS/plants.html?site=vegetables) | `tomato`, `bellPepper`, `bean`, `cucumber`, `pumpkin`, `cabbage` | 6.2 m | 1.24 m |
| [Fruit garden](https://maxliebscher.github.io/WeedsJS/plants.html?site=fruitGarden) | `strawberry`, `blueberry`, `gooseberry`, `raspberry`, `fig` | 6.6 m | 1.35 m |
| [Root vegetables](https://maxliebscher.github.io/WeedsJS/plants.html?site=rootBed) | `carrot`, `beetroot`, `potato`, `beet` | 4.24 m | 0.67 m |
| `bulbBed` | `onion`, `garlic`, `leek`, `chives` | 3.54 m | 0.49 m |
| `turnipBed` | `turnip` (May turnip), `swede`, `fodderBeet`, `radish`, `gardenRadish` | 4.35 m | 0.61 m |
| `heritageRoots` | `skirret`, `parsnip`, `salsify`, `horseradish` | 4.38 m | 0.69 m |
| `brassicas` | `savoy`, `redCabbage`, `kohlrabi`, `kale`, `cauliflower`, `brusselsSprouts` | 4.68 m | 0.78 m |
| `leafBed` | `orache`, `chard`, `spinach`, `goodKingHenry`, `sorrel` | 4.14 m | 0.67 m |
| `saladBed` | `lettuce`, `endive`, `cornSalad` | 2.52 m | 0.47 m |
| `potHerbs` | `dill`, `lovage`, `chervil`, `coriander`, `caraway`, `parsley` | 3.98 m | 0.65 m |
| `perennialBed` | `rhubarb`, `artichoke`, `asparagus` | 5.3 m | 1.26 m |
| `saxonGarden` | `orache`, `lovage`, `leek`, `savoy`, `redCabbage`, `onion`, `turnip`, `skirret`, `parsley` | 4.8 m | 0.82 m |

`createCrop` accepts any species in the table. Find the field crops in `cropProfiles` and garden plants in `wildPlantProfiles`. Use `plantCatalog[species].profile.harvest` to choose a game action.

| Action | Effect of setting `fruit` to zero |
| --- | --- |
| `pick` | Remove the fruit, including its attached calyx and seeds. Stems and leaves stay in place. |
| `head` | Cut a head, buds or upper leaves. Lower foliage remains. |
| `cut` | Harvest the leafy shoots. The young leaves or buds at the base (organ 9) stay in place. |
| `lift` | Lift the entire plant, including its crown and any underground organs. |

```js
import { createBiome } from 'weedsjs'

const plot = createBiome({ biome: 'vegetables', seed: 52, castShadow: true })
scene.add(plot.group)

// Index into plot.plan.roots.tomato, even after moving the camera.
plot.setFruitAt('tomato', 0, 0)

function frame(camera, elapsedSeconds, recovery) {
  plot.setFruitAt('tomato', 0, recovery) // 0 to 1, driven by the host clock
  plot.update(camera, elapsedSeconds, 0.45)
}
```

For one species pass `roots` to `createCrop` and call `setFruitAt(index, value)`. A root's optional initial `fruit` defaults to 1. The live field copies this value. Persist edits in your own save data when unloading a bed. The global `setConditions({ fruit })` multiplier applies on top of each root's value. With an automatic field lattice use this global control alone.

Three controls are independent. `setGrowth(progress)` grows the plant. `setConditions({ maturity })` opens flowers, sets fruit and changes color. `fruit` controls the remaining harvest. All three use a 0 to 1 range. Picking and restoring individual clusters follows a repeatable order across detail levels. A fractional value on a root vegetable stand retains a stable subset of whole plants. A single baked root crop is present for any positive value. For replanting a whole row, set growth to zero, restore its fruit and advance growth again. The renderer never advances a crop on its own.

### Planting plans

```js
import { getBedPlan, getStandData, getPlantData } from 'weedsjs/geometry'

const plan = getBedPlan({ biome: 'fruitGarden', seed: 327, length: 8 })
plan.roots.blueberry[0].fruit = 0

const patch = getStandData('blueberry', {
  seed: plan.seed, roots: plan.roots.blueberry, lod: 'stand'
})
const section = getPlantData('potato', { underground: true })
```

`getBedPlan` accepts the same layout settings as the live bed and returns plain data. Each of three rows runs along local X. Positive Z faces the front. Each section gives its `species`, X limits `start` and `end`, and the `offset` and `count` within `roots[species]`. The same result is available as `plot.plan`. Placement uses `biome`, integer `seed`, `length`, `rowSpacing`, `density`, `moisture` and `disturbance`. Optional `densityAt`, `moistureAt`, `disturbanceAt` and `heightScaleAt` callbacks receive local X and Z. Short sections can be empty. A mask removes plants without changing neighboring slots. Check the list length before using an index in a masked bed.

Beds are finite. Use one bed per garden or chunk. The live version samples `heightAt` or `surfaceAt` at each accepted root. Its `sample(x, z)` reports the section species and a local crown cover estimate. Supply your own soil and supports. The `pole` profile value gives the suggested support radius in meters for climbing beans and cucumbers. Place each pole at its root and scale the canopy height by `root.scale`.

### Garden bed costs

These counts cover one pass over the plants in a default bed. The camera sits at `(0, 2, 5)`, looks at `(0, 0.35, 0)` and has a 55° vertical field of view and 1.82 aspect ratio. The last column moves the camera to `(0, 2, 10)`. Soil, stakes, underground geometry and shadow passes are excluded.

| Bed and seed | Plants | High triangles | Eco triangles | High at 10 m |
| --- | ---: | ---: | ---: | ---: |
| `vegetables`, 52 | 24 | 43,816 | 13,346 | 13,346 |
| `fruitGarden`, 327 | 27 | 47,827 | 15,167 | 15,167 |
| `rootBed`, 151 | 42 | 12,168 | 11,520 | 8,328 |
| `bulbBed`, 265 | 42 | 5,238 | 5,238 | 5,238 |
| `turnipBed`, 532 | 46 | 3,976 | 3,976 | 3,976 |
| `heritageRoots`, 279 | 36 | 5,392 | 5,392 | 5,392 |
| `brassicas`, 778 | 23 | 5,526 | 5,526 | 5,526 |
| `leafBed`, 98 | 25 | 3,372 | 3,372 | 3,372 |
| `saladBed`, 458 | 24 | 2,864 | 2,864 | 2,864 |
| `potHerbs`, 205 | 30 | 8,356 | 8,356 | 8,356 |
| `perennialBed`, 312 | 17 | 2,040 | 2,040 | 2,040 |
| `saxonGarden`, 618 | 36 | 7,030 | 7,030 | 7,030 |

Use `quality: 0` for Eco. At this camera distance all nine smaller beds already use their compact meshes on both settings. Close-up and compact meshes overlap during a transition. A fixed layout limits each instance buffer to the largest group of roots sharing one variant, up to 2,048 slots per buffer. Wind alone never moves a root between batches.

### Below ground

By default root crops omit the underground mesh, its map and its shader code. Enable `underground: true` for a species with `harvest: 'lift'` or a bed whose profile has `cutaway: true`. In mixed beds this only adds geometry to liftable crops. Your scene must expose the soil face to see them. The lab opens this cutaway by default for beds with a visible root row. [Compare the closed row](https://maxliebscher.github.io/WeedsJS/plants.html?site=rootBed&underground=0) with [a potato cross section](https://maxliebscher.github.io/WeedsJS/plants.html?site=rootBed&view=tubers). `beet` is sugar beet and `beetroot` is red beet.

For a custom renderer, organ 10 identifies roots and stolons. Organ 11 identifies tubers. The optional `material.storageMap` is `rootSkin`, a 160 × 160 RGBA mask for scars, grain, eyes and eye rims.

### Garden surface maps

For pickable plants, `material.map` is `produce` (`climber` on `stakeVine`). A single 192 × 192 RGBA lookup supplies leaf veins and relief in red and green, fruit streaks and skin pores in blue and alpha. Apply the first pair to blades (organ 1) and the last pair to fruit (organ 4). The alpha channel contains detail, so keep the surface opaque. Use `material.fruitRoughness` as the base roughness for fruit. As the plant recedes, filter the fine highlights back to the base finish.

The 192 × 192 `gardenLeaf` map carries the central rib, puckering, side veins and margin of cabbage and beetroot leaves. Include cabbage wrappers (organ 2) in the leaf mask. Retrieve the maps with `getPlantMap`, upload as linear data and use clamped UVs and mipmaps.

## Seasonal collection

The host controls time. Set `season` initially or pass a partial change to `setConditions`. The available values are in `plantSeasons`. The default `'peak'` presents each species in season. The winter margin starts in `'winter'`.

| Season | Effect |
| --- | --- |
| `spring` | Grape hyacinth, wild garlic, wood anemone and fiddleheads join the persistent layers. |
| `summer` | The spring layer recedes. Mature wood ferns, grass and perennial cover stay. |
| `autumn` | Foliage cures and deciduous wall leaves turn. Use maturity to set flowers and fruit. |
| `winter` | Window box plants, calendula and floating cover disappear. Old wood, standing stems, evergreen foliage and some seed heads remain. Snow, thaw and tracks belong to the host. |

The geometry API takes the same season names. An absent species returns zero-length arrays and zero bounds. The unposed template exposes `present` so a custom shader can skip that draw. The raw `hinge.w` marker is −1 on a reduced stand. Red clover uses organ 1 for persistent basal leaves and organ 9 for its upper leaves.

```js
import { createWildPlant, createBiome, windowBoxLayout } from 'weedsjs'

const bush = createWildPlant({
  species: 'redCurrant', roots: [{ x: 0, z: 0 }], maturity: 0.64
})
bush.setConditions({ fruit: 0.5 }) // Keep a deterministic subset of racemes.
bush.setConditions({ fruit: 0 })   // Clear the fruit and leave the canes.
bush.setConditions({ season: 'winter' })

const border = createBiome({
  biome: 'cottage', width: 1.8,
  edgeAt: (x, z) => 4 - Math.hypot(x, z),
  densityAt: (x, z) => Math.abs(x) < 0.65 ? 0 : 1
})

const box = createBiome({ biome: 'windowBox', width: 1.65, seed: 41 })
const layout = windowBoxLayout({ width: 1.65, seed: 41 })
console.log(layout.depth, layout.roots.trailingPelargonium)
```

<p align="center">
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?species=redCurrant&amp;maturity=65"><img src="media/ripe.webp" width="32%" alt="A redcurrant bush with ripening fruit"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?species=redCurrant&amp;maturity=65&amp;fruit=0"><img src="media/picked.webp" width="32%" alt="The same bush after picking the berries"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?species=redCurrant&amp;season=winter"><img src="media/dormant.webp" width="32%" alt="The same canes in winter"></a>
</p>

Redcurrant `maturity` sets the overall ripeness. Individual racemes follow offset clocks. `fruit` ranges from 0 to 1 and defaults to 1. A fixed threshold removes whole racemes, so repeated frames and camera moves keep the same fruit. Restore the crop with `fruit: 1`. Rebuild or update the appropriate patch when your game changes the harvest.

Window boxes use a 19 cm deep footprint centred on the local origin. The soil plane is Y = 0 and the outside face points along +Z. Position or rotate the group with the sill. The lab supplies the planter and facade. `windowBoxLayout` returns the three root arrays for placing the same mix in another renderer.

## Ground cover and mowing

<p align="center">
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?species=dandelion&amp;growth=0"><img src="media/rosette.webp" width="32%" alt="Mown dandelion rosette"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?species=dandelion&amp;maturity=48"><img src="media/early.webp" width="32%" alt="Yellow dandelion in bloom"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?species=dandelion&amp;maturity=96"><img src="media/seedhead.webp" width="32%" alt="Dandelion seed head"></a>
</p>

```js
import { createBiome, createWildPlant } from 'weedsjs'

const field = createBiome({
  biome: 'pasture', seed: 331, extent: 12, distance: 7,
  heightAt: (x, z) => terrain.height(x, z),
  edgeAt: (x, z) => Math.abs(x - 0.2 * Math.sin(z)) - 0.65
})
scene.add(field.group)
field.setGrowth(0, 0.022)  // mow to 2.2 cm
field.setGrowth(0.35)      // advance the regrowth clock
field.update(camera, seconds, 0.5)

const singleSpecies = createWildPlant({ species: 'plantain', extent: 2 })
```

Use `createWildPlant` for a single-species stand from low cover, masonry, margins, woodland or wet ground. It shares the field controls, masks and lifecycle. `wildPlantProfiles` exposes the nominal sizes, protected root gaps and planting distances. The default pasture mixes a short sward with patches of clover, daisies, broadleaf plantain and dandelions. A negative `edgeAt` value marks the path. Density fades across a narrow transition at its edge. Set `disturbanceAt` to increase wear beside an entrance.

A cut shortens exposed stems while preserving the original basal leaves, petioles and roots. Protected leaves can project above the cut plane. At zero growth the four low species and red clover retain their crowns. Red clover has a default cut height of 3.5 cm. Its upright shoots return during regrowth. A dandelion at full growth opens yellow around `maturity: 0.45` and carries a pale seed head around `0.95`. Local vigor spreads that transition over a stand. `growth` and `maturity` are independent. Changing either keeps the seeded roots. A mixed pasture leaves short grass below broad rosettes and checks the spacing between plantain, dandelions and the smaller plants when a tile fills. Later calls to `setGrowth` keep the latest cut height until you pass another one.

| Biome | Planting behavior |
| --- | --- |
| [`hayfield`](https://maxliebscher.github.io/WeedsJS/plants.html?site=hayfield) | Great burnet favors damp ground. Oxeye daisies occupy the drier patches. Brown knapweed and red clover mix through the sward. Use `setGrowth(0, 0.035)` to mow. |
| [`vineFloor`](https://maxliebscher.github.io/WeedsJS/plants.html?site=vineFloor) | Short grass and spring hyacinths avoid wheel ruts and stocks. `rowSpacing` defaults to 2.25 m and `alleys` to `'alternate'`. Add your own vineyard with matching spacing. |
| [`windowBox`](https://maxliebscher.github.io/WeedsJS/plants.html?site=windowBox) | One shallow row of trailing pelargoniums and upright geraniums, with a nasturtium accent on wider sills. `width` defaults to 1.65 m. |
| [`cottage`](https://maxliebscher.github.io/WeedsJS/plants.html?site=cottage) | Lavender along the rim, calendula and dahlias behind it, then currants and roses. Use `edgeAt` from zero to `width` for a bed and `densityAt` to leave paths open. |
| [`backwater`](https://maxliebscher.github.io/WeedsJS/plants.html?site=backwater) | Meadowsweet, purple loosestrife and sedge meet at `edgeAt = 0`. Duckweed sits at `waterLevel` in meters on the negative side. Set `flowAt(x,z)` in [0, 1]. Values of 0.23 or more exclude island roots. For an open channel, pass `channelAt` as described [below](#ponds-and-shallow-water). |
| [`pond`](https://maxliebscher.github.io/WeedsJS/plants.html?site=pond) | White and yellow lilies, frogbit, floating pondweed and water crowfoot. Arrowhead, flowering rush and marsh marigolds share the [shallows](https://maxliebscher.github.io/WeedsJS/plants.html?site=shallows). |
| [`springWood`](https://maxliebscher.github.io/WeedsJS/plants.html?site=springWood) | A spring carpet of garlic, wood anemone and rolled fiddleheads under wood ferns. |
| [`winterEdge`](https://maxliebscher.github.io/WeedsJS/plants.html?site=winterEdge) | Dry teasel, thistle and broken grasses. Supply `edgeAt` to limit the seed stands to a verge. |
| `pasture` | Low cover for grazing, worn paths and driveways. Omit `edgeAt` for an uninterrupted pasture. |
| `verge` | Wild carrot, chicory, viper's bugloss, great mullein and yarrow. A signed `edgeAt` restricts the flowers to a strip of the requested `width`. |
| [`primeval`](#primeval-woodland) | Tall ferns and butterbur on damp banks, bracken in drier gaps and smaller plants near the trail. |
| `woodland` | Wood fern colonies on damp ground and yarrow in lighter gaps. |
| `wetland` | Cattails, rushes, sedges and yellow flag iris. The zero contour of `edgeAt` is the bank, with negative distances on the water side. Supply `moistureAt` for an explicit moisture map. The scene owns the water surface. |

`sample(x, z)` reports deterministic local weights before the individual root checks. Density, edge and moisture callbacks are sampled as tiles populate. The root checks leave room for crowns. Leaves and stems can still overlap.

### Primeval woodland

[Forest trail](https://maxliebscher.github.io/WeedsJS/plants.html?site=primeval) · [Fern hollow](https://maxliebscher.github.io/WeedsJS/plants.html?site=primeval&view=shelter) · [Root ridge](https://maxliebscher.github.io/WeedsJS/plants.html?site=primeval&view=ridge) · [Leaf canopy](https://maxliebscher.github.io/WeedsJS/plants.html?site=primeval&view=canopy)

<p align="center">
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=primeval&amp;species=ostrichFern"><img src="media/ostrich-fern.webp" width="32%" alt="Ostrich fern fronds above coiled fiddleheads"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=primeval&amp;species=butterbur"><img src="media/butterbur.webp" width="32%" alt="Veins radiating across a folded butterbur leaf"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=primeval&amp;species=royalFern"><img src="media/royal-fern.webp" width="32%" alt="Copper-colored fertile fronds on a royal fern seen from above"></a>
</p>

The recipe mixes six plants and a short grass layer. A negative `edgeAt` keeps a trail clear. Small plants can approach the lip, while the four larger crowns fade in between 0.29 and 1.08 m beyond it. Use `moistureAt` for seepage and `disturbanceAt` for foot traffic. A few wet pockets support taller specimens. `sample(x, z).crownScale` reports that extra height multiplier.

```js
import { createBiome, createWildPlant } from 'weedsjs'

const floor = createBiome({
  biome: 'primeval', seed: 615, extent: 24, distance: 18,
  edgeAt: (x, z) => Math.abs(x - 0.6 * Math.sin(z * 0.8)) - 0.55,
  moistureAt: (x, z) => 0.62 + 0.23 * Math.cos(x * 0.7 + z * 0.2),
  heightAt: (x, z) => 0.12 * Math.sin(x + z * 0.4)
})

// Two planting surfaces at the same XZ, one on the ground and one above it.
const ledge = createWildPlant({
  species: 'hartsTongue', seed: 615, standAt: 8,
  roots: [
    { x: 0.93, y: 0.09, z: -0.2, scale: 0.74 },
    { x: 0.93, y: 2.67, z: -0.2, scale: 1.25, yaw: 1.36 }
  ]
})
scene.add(floor.group, ledge.group)
for (const layer of [floor, ledge]) layer.update(camera, seconds, 0.46)
```

For a scanned root with overhangs, place each plant once. Pass world-space XYZ triples in `starts`, just above the intended shelves. A short ray avoids planting on the ground far below a missed ledge. Use a Y-up parent in meters and a static scan made of ordinary meshes. The scan can have rotated or scaled child meshes.

<details>
<summary>Plant a group of ferns on a scanned mesh</summary>

```js
import { Matrix3, Raycaster, Vector3 } from 'three'
import { createWildPlant } from 'weedsjs'

function plantShelves(scan, parent, starts) {
  scan.updateWorldMatrix(true, true)
  const ray = new Raycaster()
  ray.ray.direction.set(0, -1, 0)
  ray.far = 0.6
  const matrix = new Matrix3(), normal = new Vector3(), roots = []
  for (const [x, y, z] of starts) {
    ray.ray.origin.set(x, y, z)
    const hit = ray.intersectObject(scan, true).find(h => {
      if (!h.face) return false
      matrix.getNormalMatrix(h.object.matrixWorld)
      return normal.copy(h.face.normal).applyNormalMatrix(matrix).y > 0.5
    })
    if (hit) roots.push(parent.worldToLocal(hit.point))
  }
  const ferns = createWildPlant({ species: 'hartsTongue', roots })
  parent.add(ferns.group)
  return ferns
}
```

Call `plantShelves(scan, scene, starts)` once. Call `update(camera, seconds, wind)` on the returned field each frame. Dispose it with the scene.

</details>

Use `surfaceAt` for single-valued terrain. The [lab implementation](../lab/primeval.js) uses a procedural support and fixed plant anchors. The root mesh and the **Monumental** scale switch belong to the demonstration. Call `setHeight(meters)` on a single-species layer or supply `scale` per root to control size in a host scene.

The table shows triangle counts for one fully grown plant at seed 615, variant 0. The height is the profile's nominal value. The mesh bounds include the actual arch and leaf tips. The three ordinary levels share an index prefix. The stand uses a separate mesh with the same seeded habit.

| Species | Height | Near | Mid | Far | Stand |
| --- | ---: | ---: | ---: | ---: | ---: |
| `ostrichFern` | 1.72 m | 8,768 | 5,306 | 3,006 | 630 |
| `royalFern` | 1.82 m | 12,960 | 10,776 | 4,572 | 1,206 |
| `bracken` | 1.49 m | 7,272 | 3,396 | 2,466 | 522 |
| `butterbur` | 1.07 m | 3,408 | 2,712 | 2,016 | 192 |
| `giantHorsetail` | 1.55 m | 2,695 | 1,850 | 1,124 | 262 |
| `hartsTongue` | 0.57 m | 1,872 | 1,584 | 1,296 | 260 |

In winter, royal fern, butterbur and great horsetail go dormant. Bracken and ostrich fern retain reduced, dry fronds. Hart’s-tongue fern stays green. The lab adds spring fiddleheads at selected points along the trail.

### Ponds and shallow water

```js
import { createBiome } from 'weedsjs'

const edgeAt = (x, z) => x + 0.3 * Math.sin(z)
const pond = createBiome({
  biome: 'pond', seed: 288, extent: 8, waterLevel: 0.25,
  edgeAt,
  depthAt: (x, z) => Math.max(0, -0.5 * edgeAt(x, z)),
  flowAt: (x, z) => z < -3 ? 0.6 : 0,
  channelAt: (x, z) => edgeAt(x, z) + 3.5
})
scene.add(pond.group)
pond.update(camera, seconds, 0.4)
```

- **Shoreline** · `edgeAt(x,z)` is negative in water and positive on land. `width` defaults to 4.2 m. The host draws the water and terrain.
- **Depth** · `depthAt(x,z)` returns a nonnegative depth in meters. Omit it for a gentle bank that gains 0.51 m of depth per meter from the edge. Roots in the shallows use `surfaceAt` or `heightAt` when supplied. Otherwise their height is `waterLevel - depth`.
- **Floating cover** · Roots of floating species sit at `waterLevel` (default 0). Their local Y origin is the water surface. Geometry covers the visible plant above it. Use a small positive offset if your water mesh has moving crests. Large lilies share planting sites and leave gaps for smaller plants.
- **Open water** · `flowAt(x,z)` from 0 to 1 fades out floating cover. A value of 0.23 or more excludes its roots. For a clear channel, supply `channelAt(x,z)` as the signed distance in meters from its boundary, positive outside the channel. Both `pond` and `backwater` reserve extra space for the spread and drift of floating leaves. Allow more room for oversized plants.

### Submerged meadows

[Explore the lagoon](https://maxliebscher.github.io/WeedsJS/plants.html?site=lagoon). Turtle grass weaves through colonies of feather algae, amber fans, segmented sea cactus, red ogo and blue forkweed. These are stylized forms with deliberately broad tips. The shapes draw on the [Florida Museum's seagrass profiles](https://www.floridamuseum.ufl.edu/southflorida/habitats/seagrasses/species/) and the [Smithsonian field plates for Caribbean algae](https://striresearch.si.edu/taxonomy-training/wp-content/uploads/sites/31/2020/03/PASI_platessmall_2009.pdf#page=43).

[Explore the reef garden](https://maxliebscher.github.io/WeedsJS/plants.html?site=reef). Replace `biome: 'lagoon'` with `biome: 'reef'` to grow overlapping crimson fans and violet sprays in colonies. Plants tend to be taller in the center of each colony. The two forms use [*Peyssonnelia squamaria*](https://litoraldegranada.ugr.es/el-litoral/el-litoral-sumergido/flora/macroalgas/algas-rojas/peyssonnelia-squamaria/) and [*Corallina officinalis*](https://www.marlin.ac.uk/species/detail/1364/1000) as shape references. Both represent stylized red algae. Their colors and sizes are exaggerated for visibility through moving water.

Two additional meshes fit the same sites. The [cushion sponge](https://maxliebscher.github.io/WeedsJS/plants.html?site=reef&species=cushionSponge) draws its low lobes and openings from [*Haliclona viscosa*](https://habitas.org/mbdp/sponge_guide/sponges.php?item=C8650). A sponge is an animal. It shares the submerged geometry interface with the algae and has very little flex. The [antler alga](https://maxliebscher.github.io/WeedsJS/plants.html?site=reef&species=antlerAlga) draws on [*Galaxaura rugosa*](https://striresearch.si.edu/taxonomy-training/wp-content/uploads/sites/31/2020/03/algal_booksmall.pdf#page=21). Its close mesh joins the arms at each fork. Both are stylized references. The default reef plan keeps its original six species.

```js
import { createBiome } from 'weedsjs'

const options = {
  seed: 236, extent: 6, waterLevel: 0,
  heightAt: (x, z) => -1.6 + 0.21 * Math.sin(x + 0.3 * z),
  channelAt: (x, z) => Math.abs(x - 0.4 * Math.sin(z * 1.6)) - 0.1,
  flowAt: (x, z) => 0.47 + 0.24 * Math.cos(x * 1.9 + z),
  windDirection: [0.93, 0.36]
}
const meadow = createBiome({ biome: 'lagoon', ...options })
scene.add(meadow.group)
meadow.update(camera, seconds, 0.65) // Repeat before each render.
```

- **Bottom** · Roots sit on `surfaceAt` or `heightAt`. Without terrain, `depthAt(x, z)` sets the distance below `waterLevel` and defaults to 1.65 m. Dry ground, the top 7 cm and depths of 10 m or more stay empty. The plan reserves 5.5 cm below the supplied water level. With `surfaceAt`, it accounts for the uphill edges of wide fans. Pass the lowest level you expect for larger waves or tides.
- **Colonies** · `channelAt` is positive outside the open water in meters. A 14 cm setback and a gradual change in height soften the edges. `densityAt` and `heightScaleAt` can exclude ground. `meadow.sample(x, z)` returns the local depth, cover, vigor, grass probability, dominant alga (`colony`) and flow before root thinning.
- **Current** · `flowAt` in [0, 1] increases current exposure and thins the cover. In the lagoon, grass also becomes more common in fast water. Pass a strength or a world-space vector such as `{ x: 0.65, z: 0.18 }` as the third argument of `update`. Zero stops the current. The tips lag behind the lower blades. `setGrowth` and `setHeight` keep the same roots. `dispose()` releases the meadow. The host renders the bed, water, shadows and caustics.
- **Tiles** · A plan covers a square of side `2 * extent` around `center: [x, z]`. It is built once. Stream adjacent squares with the same seed and coordinate system for larger beds. Their common edge belongs to one tile. Root centers stay at least 11.35 cm apart. Fronds can overlap.

For another renderer, use the same options with the geometry entry point. The serializable `roots` arrays also live on `meadow.plan`. Each root includes a maximum nominal height, a current exposure factor and, on a sloped surface, the two local gradients.

```js
import { getLagoonPlan, getStandData, getPlantData } from 'weedsjs/geometry'

const { roots } = getLagoonPlan(options)
const patch = getStandData('turtleGrass', { roots: roots.turtleGrass, lod: 'stand' })
const fan = getPlantData('scrollAlga', { variant: 1, lod: 'near' })

const reef = getLagoonPlan({
  ...options, biome: 'reef',
  heightAt: (x, z) => -0.84 + 0.54 * Math.sin(x + 0.28 * z)
})
// Reuse the red colony sites once each, selecting by depth below the surface.
const shelf = [], slope = []
for (const root of reef.roots.reefRose) {
  const depth = reef.waterLevel - root.y
  if (depth < 0.6) shelf.push(root)
  else slope.push(root)
}
const sponges = getStandData('cushionSponge', { roots: shelf, lod: 'stand' })
const antlers = getStandData('antlerAlga', { roots: slope, lod: 'stand' })
```

| ID | Form | Near | Mid | Far | Stand |
| --- | --- | ---: | ---: | ---: | ---: |
| `turtleGrass` | *Thalassia testudinum* | 354 | 144 | 60 | 20 |
| `seaFeather` | *Caulerpa* | 614 | 188 | 76 | 30 |
| `scrollAlga` | *Padina* | 1004 | 140 | 60 | 24 |
| `seaCactus` | *Halimeda tuna* | 552 | 182 | 54 | 36 |
| `redOgo` | *Gracilaria* | 956 | 180 | 72 | 36 |
| `blueFork` | *Dictyota* | 856 | 256 | 88 | 36 |
| `reefRose` | *Peyssonnelia squamaria* | 1120 | 216 | 96 | 40 |
| `coralWeed` | *Corallina officinalis* | 1123 | 154 | 96 | 42 |
| `cushionSponge` | *Haliclona viscosa* | 1035 | 219 | 84 | 36 |
| `antlerAlga` | *Galaxaura rugosa* | 1056 | 211 | 115 | 40 |

Counts are triangles per rooted clump at full growth, seed 0, variant 0. The lagoon meadow and reef garden in the lab keep all four levels. Hosts can pick a subset for a smaller bake.

### Coral garden

The [coral garden](https://maxliebscher.github.io/WeedsJS/plants.html?site=coralGarden) combines seven reef animals with turtle grass and antler algae. The forms draw on species from different oceans. They make a stylized collection for games. Use `plantCatalog[id].kingdom === 'Animalia'` to select the animals. Each has a scientific name and `nameScope: 'reference'`. They stay in the `lagoon` group for compatibility.

```js
import { createBiome } from 'weedsjs'
import { getLagoonPlan, getPlantData, getPlantMap } from 'weedsjs/geometry'

const site = {
  biome: 'coralGarden', seed: 7893, extent: 5, waterLevel: 0,
  heightAt: (x, z) => -1.65 + 0.12 * Math.sin(x + z),
  channelAt: (x, z) => Math.abs(x - 0.36 * Math.sin(1.9 * z)) - 0.07
}

const garden = createBiome({ ...site, macroAt: 0.52 })
scene.add(garden.group)
garden.update(camera, seconds, 0.48) // Update before each render.

// For a separate renderer or asset bake
const { roots } = getLagoonPlan(site)
const star = getPlantData('seaStar', { lod: 'macro', variant: 1 })
const skin = getPlantMap(star.material.map)
```

**Placement.** The largest sites reserve room for a table, fan or mound. Smaller sites fill in with soft growth. A shared, seeded priority test runs before the masks, so neighboring tiles agree and thinning keeps surviving roots in place. Centers stay at least 13.4 cm apart at the default scale. Soft fringes can overlap. Sea stars and sea cucumbers scale down where nearby colonies leave little space. This check runs once during placement without extra bed samples. `garden.sample(x, z).sand` describes the margin used for the two solitary bottom animals. A protected channel stays empty.

**Motion and contact.** The anemone's tentacles follow the current with a phase offset at each attachment. Sea fans bend more gently. Hard corals, sea stars and sea cucumbers keep their shape. The two bottom animals are static poses. Supply `surfaceAt` with a height and upward normal to fit their whole bodies to the tangent plane, including in `getStandData`. The bed is sampled at planting time. Use `maturity` to blend between the two color palettes.

**Detail.** The default live field uses the regular tiers. For close shots, set `macroAt` on `createBiome` or `createWildPlant`. This is a radius in meters at nominal size. Only a visible animal already in the near band can switch to macro. To prevent flicker during small camera movements, an animal that stays visible in that band returns to near at 1.08 times the entry radius. Each needed variant is built on its first close approach and reused. Omit the option or set it to zero to skip that allocation. The coral garden enables this switch at 1.04 m on High and 2.36 m on Ultra. Eco skips the macro pass. The specimen viewer opens the seven animals in Macro. Ultra also opens maize and blackberry in Macro. A manually selected tier stays fixed when changing quality.

| Mesh | Shape reference | Macro | Near | Mid | Far | Stand |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `seaAnemone` | [*Entacmaea quadricolor*](https://aquarium.org/animals/bubble-tip-anemone/) | 9342 | 1144 | 318 | 120 | 48 |
| `seaFan` | [*Gorgonia ventalina*](https://coralpedia.bio.warwick.ac.uk/en/octocorals/gorgonia_ventalina) | 7926 | 1104 | 296 | 116 | 44 |
| `tableCoral` | [*Acropora hyacinthus*](https://www.coralsoftheworld.org/species_factsheets/species_factsheet_summary/acropora-hyacinthus/?version=0.01) | 7712 | 1149 | 309 | 120 | 48 |
| `brainCoral` | [*Diploria labyrinthiformis*](https://www.coralsoftheworld.org/species_factsheets/species_factsheet_summary/diploria-labyrinthiformis/) | 9524 | 1140 | 300 | 112 | 45 |
| `seaStar` | [*Protoreaster nodosus*](https://lifg.australian.museum/Group.html?groupId=rZ3cge5T) | 7170 | 1075 | 300 | 75 | 45 |
| `seaCucumber` | [*Thelenota ananas*](https://lifg.australian.museum/Group.html?groupId=gq8JLeHN) | 7236 | 1135 | 319 | 96 | 48 |
| `cushionSponge` | [*Haliclona viscosa*](https://habitas.org/mbdp/sponge_guide/sponges.php?item=C8650) | 6930 | 1035 | 219 | 84 | 36 |

Triangle counts use seed 0 and variant 0. The number of polyps and branch connections varies on the macro sea fan. The optional `reefSkin` map holds pores, pore rims, grain and mottling in a repeating 128 × 128 RGBA tile. The lab projects it onto the three local planes for macro specimens only. Divide local positions in meters by `material.mapScale` and weight the YZ, XZ and XY samples by the squared local normal components. Keep the surface opaque. The field uses vertex colors directly.

## Formal gardens

Open the [garden](https://maxliebscher.github.io/WeedsJS/plants.html?site=formal), [walk up to the rose](https://maxliebscher.github.io/WeedsJS/plants.html?site=formal&view=gate) or [look down on the plan](https://maxliebscher.github.io/WeedsJS/plants.html?site=formal&view=above). Use the detail selector to hold a tier while orbiting. See the [complete layout](../lab/garden.js).

### Clipped hedges and topiary

```js
import { getHedgePlan, getPlantData } from 'weedsjs/geometry'

const plan = getHedgePlan({
  species: 'boxHedge', seed: 713,
  path: [[-3, 1], [3, 1], [3, -2], [-3, -2]],
  width: 0.49, height: 0.54, cornerRadius: 0.42, closed: true,
  gaps: [{ segment: 0, from: 1.9, to: 4.1 }]
})
const ring = getPlantData(plan.species, { plan, lod: 'stand' })
const piece = getPlantData(plan.species, { plan, span: 0, lod: 'near' })
console.log(plan.length, plan.spans[0].key, ring.spans[0].bounds, piece.index.length / 3)
```

- **Layout** · Supply local `[x, z]` points in meters. `closed: true` or a repeated first point closes a loop. A gap uses a zero-based source segment and distances from its start, measured before rounding. Overlapping gaps merge. Each cut has a closed end and a clipped fringe. A gap may consume the whole segment.
- **Corners** · `cornerRadius` measures the centerline radius. The default is 0.84 times the width. The planner shortens fillets to fit the adjoining runs and uses a miter for tight corners or zero radius. Allow space for both sides of a return. Split paths that cross, reverse or have too little room for their width.
- **Terrain** · Pass `heightAt` or `surfaceAt` to sample the center and both sides of a run at construction. The crown follows the center elevation. Use one plan for all tiers. A ball or cone uses one height at its center.
- **Editing** · Replan after a change. Match unchanged spans by `key`, since `index` can move when adding a gap. Each span carries a source `segment`, `kind` and conservative local `bounds` with `min` and `max` triples. The mesh exposes `spans` on the data or `geometry.userData`. Its `start` and `count` refer to the index array. Bake one span with `{ plan, span: index }` for independent updates, or draw the whole path as one mesh.
- **Forms** · `boxHedge` defaults to 0.51 m wide and 0.54 m high. `yewHedge` defaults to 0.76 m wide and 1.55 m high. `hornbeamHedge` defaults to 0.85 m wide and 1.4 m high. Choose `shape: 'ball'` or `'cone'` with `center: [x, z]` and `width` as the diameter. Omit the path and gaps for these forms.
- **Loose hedges** · `looseness` from 0 to 1 lets the sides and the crest of a run swell, as on a garden or field hedge that is cut by hand once a year. It only takes growth away, so `width` and `height` remain the outer size. Box and yew default to 0, hornbeam to 0.5. In autumn and winter hornbeam turns russet and keeps its dry leaves.
- **Standards** · Add `stem` in meters to lift a ball or cone onto a clear trunk, as in `{ shape: 'ball', width: 0.5, stem: 0.9 }`. `height` then measures from the ground to the top of the crown and defaults to the stem plus the free crown height. Try it in the [plant viewer](https://maxliebscher.github.io/WeedsJS/plants.html?species=boxHedge&shape=ball&stem=0.9).

The animated renderer takes the same layout or prepared plan. Attach each group, update it with the host camera and elapsed seconds, then call `dispose()` on removal.

```js
import { createHedge } from 'weedsjs'

const border = createHedge({ plan, castShadow: true })
const cone = createHedge({
  species: 'yewHedge', shape: 'cone', center: [1, -0.5], width: 0.9, height: 1.5
})
scene.add(border.group, cone.group)
border.update(camera, seconds, 0.45)
cone.update(camera, seconds, 0.45)
```

Each hedge keeps an opaque core and only moves its outer leaves. `setGrowth` and `setHeight` scale the crown above the ground. `setConditions` controls wetness, drought, season and maturity. Automatic selection uses the distance to the local bounds and builds each mesh on first use. A fixed `lod` overrides that selection. Use separate spans for a long path that runs past the camera.

For custom materials, the core has organ ID 0. Sample the repeating `getPlantMap(species)` at `uv * 1.63` with mipmaps. Its red channel carries the leaf relief. Subtract the tile mean (0.63 for box, 0.67 for yew, 0.7 for hornbeam), multiply by 1.48 and add 1 to modulate linear color. The fringe and the bark of a standard have ID 1 and use their own vertex color. The raw template stores ground elevation in `organ.w` and the leaf pivot in `hinge.xyz`.

### Climbing roses

```js
import { getPlantData } from 'weedsjs/geometry'

const clearanceAt = (x, y) => Math.hypot(x, Math.max(0, y - 1.48)) - 0.84
function guide(sign) {
  const path = [[sign * 0.936, 0], [sign * 0.936, 1.48]]
  for (let i = 1; i <= 10; i++) {
    const a = i * Math.PI / 18
    path.push([sign * 0.936 * Math.cos(a), 1.48 + 0.936 * Math.sin(a)])
  }
  return { path, clearanceAt, seed: sign < 0 ? 713 : 727, bloom: 'pink', maturity: 0.48 }
}
const roses = [-1, 1].map(sign => getPlantData('climbingRose', {
  ...guide(sign), lod: 'mid'
}))
```

For the animated version, pass each guide to `createWallPlant({ species: 'climbingRose', ...guide(sign) })`. Set `origin`, `normal` and `up` to place the local XY plane on a wall or freestanding trellis. Positive Z points out from the support.

- **Opening** · `clearanceAt(x, y)` supplies signed Euclidean distance in local meters at the final scale. Return positive values outside the opening and zero or negative values inside. The function must never overestimate free space. The planner checks entire stem segments, reserves room for rotating leaves and keeps the full flower within its clearance. A guide that enters the opening stops at the last safe node. Rebuild the plant when changing this mask, guide or masked height. The existing `allowAt` predicate samples growth sites. Use the distance function for a hard boundary.
- **Flowers** · Pick `bloom: 'pink'`, `'cream'` or `'red'`. Move `maturity` from about 0.2 for buds through 0.48 for open flowers to 1 for hips. `fruit` controls hip retention. Winter leaves the woody structure. The raw rose template uses `anchor` for the folded petal position and `hinge.xyz` for the base of each flower. The posed buffers expose `joint` in the same frame as `position`.

### Garden detail costs

[![One rose arch and garden seen from three cameras at four detail levels](media/garden-tiers.webp)](https://maxliebscher.github.io/WeedsJS/plants.html?site=formal&view=above&tier=mid&seed=713)

The [garden view](https://maxliebscher.github.io/WeedsJS/plants.html?site=formal&view=garden&tier=near&seed=713) at 16:9 includes two closed box borders, two topiary shapes, one yew hedge with an opening and two roses. These counts use seed 713 and the renderer's indexed geometry. The lab reports only visible plant meshes, counting each interleaved buffer once. Texture storage, inactive meshes, the ground, timber frame and shadow passes are excluded. Zooming in can cull whole meshes.

| Detail | Triangles | Plant draws | Active buffer bytes |
| --- | ---: | ---: | ---: |
| Near | 164,662 | 7 | 19,436,712 |
| Mid | 38,132 | 7 | 4,735,344 |
| Far | 8,528 | 7 | 952,200 |
| Stand | 3,312 | 7 | 382,608 |

## Orchard and woodland trees

The subpath `weedsjs/trees` grows fruit trees, broad trees, poplars and shrubs with real branches and leaf blades, pollards, columnar cypresses, and light conifers for a whole wood. It runs on the CPU and needs only Three.js. See the [example page](../lab/trees.js).

```js
import * as THREE from 'three'
import { growTree, growConifer, plantTrees } from 'weedsjs/trees'

const wood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })
const leaves = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.65, side: THREE.DoubleSide })
const trees = [growTree('apple', { seed: 1 }), growTree('pear', { seed: 2 }), growConifer({ height: 19 })]
scene.add(plantTrees(trees, [
  { at: [0, 0, 0] }, { at: [6, 0, 0], tree: 1, turn: 1.2 }, { at: [20, 0, -30], tree: 2, scale: 1.1 }
], { wood, leaves }))
```

- **Forms** · `apple`, `pear`, `cherry`, `broad`, `plane` with lobed leaves and flaking bark (fields `lobes` and `flakes`), `umbrellaPine`, `poplar`, `willow` and `alder` for the waterside, `oak`, `shrub` and `citrus`, a small standard about two metres tall for tubs. Pass an object with the fields of `treeForms.apple` for your own, or change single ones with `{ form: { trunk: 1.2 } }`. `trunk`, `crown` and `centre` are metres.
- **Detail** · Grow a few trees and place them often. `detail: 'mid'` suits trees from about 15 m. `detail: 'low'` uses fewer twigs for trees beyond about 60 m. Both draw sprays of single-triangle leaves in place of large blades, at the same number of triangles. `detail: 'far'` keeps the outline with fewer than 700 triangles for hedgerows, orchards and woods beyond about 120 m. `detail: 'horizon'` is a closed lump of 86 triangles for whole woods beyond about 800 m. `density` thins the foliage, `density: 0` leaves a bare tree and `blossom` from 0 to 1 sets flowering twigs.
- **Close level** · `detail: 'close'` is meant for the last six to ten metres before the viewer. It keeps every branch and leaf of `full` in its place, but gives each blade its true outline, fold and stalk, bends the limbs and rounds the fruit, at five to six times the triangles. `growShrub` takes it too and rounds the petals. `closeLeaves(material)` and `closeBark(material)` from `weedsjs/close` add veins, spots, furrows and lichen to standard materials of the classic renderer; they fade with the size of a pixel. Each material takes one kind of detail: calling the same one again leaves it unchanged, another one throws. `closePlant(material, species)` does the same for leafy vegetables from `weedsjs/geometry`, see `?view=garden`. In a grove, put the level first: `{ tree, upTo: 8, wood: closeBark(...), leaves: closeLeaves(...) }`. See `?view=close` on the example page.
- **Fruit** · `fruit` from 0 to 1 is the share of twigs that bear, on `apple`, `pear`, `cherry` and `citrus`. `fruitColour` changes the colour, for example `0xd8c23a` for lemons. Fruit joins the leaf geometry, so a tree stays two draws. `detail: 'far'` leaves it out.
- **Cypress** · `growCypress({ seed, height, spread, foot, ragged, detail })` grows a columnar evergreen for `plantTrees`. `spread` is the largest radius, `foot` the height of the lowest sprays. `detail: 'low'` keeps the outline with about a tenth of the triangles, `'far'` with about a fiftieth.
- **Pollard** · `growPollard({ seed, height, trunk, girth, rods, spread, density, detail })` grows a willow cut back to a head: short trunk, straight rods in a sheaf. `spread` from 0 to 1 opens the sheaf, `density: 0` shows the bare rods of winter. It takes the same four levels of detail. See `?view=pollard` on the example page.
- **Light** · Leaf normals point out of the crown, so a tree shades as one body.
- **Limits** · Trees do not sway. Growing a full tree takes a moment, so do it once or in a worker.

## Conifers

The subpath `weedsjs/conifers` grows spruce, fir, larch and pine with real boughs and needle sprays that hold up from a metre away. The needles are a picture that is drawn in memory, so there is no image to load. See the [example page](../lab/trees.js) with `?view=conifers`.

```js
import { createNeedleTexture, growNeedleTree } from 'weedsjs/conifers'
import { plantTrees } from 'weedsjs/trees'

const needles = new THREE.MeshStandardMaterial({
  vertexColors: true, color: new THREE.Color(2, 2, 2), map: createNeedleTexture('spruce'), alphaTest: 0.4, side: THREE.DoubleSide
})
scene.add(plantTrees([growNeedleTree('spruce', { seed: 3 })], [{ at: [0, 0, 0] }], { wood, leaves: needles }))
```

- **Forms** · `spruce`, `fir`, `larch` and `pine`, each with its own picture. Pass an object with the fields of `coniferForms.spruce` for your own, or change single ones with `{ form: { foot: 0.3 } }`. `height` and `spread` are metres.
- **Detail** · `full` has 10,000 to 42,000 triangles, `mid` from about 14 m up to 8,000 and `low` from about 45 m 500 to 1,500. All three share the picture. `growConifer` remains the lightest choice for whole horizons and needs no texture.
- **Picture** · `needlePixels(form, { size, seed, cutoff })` returns the same data without a texture. Smaller levels keep the coverage at `cutoff`, so distant trees do not thin out. Set `alphaTest` to the same value.
- **Brushes for other trees** · `growNeedleTufts(shoots, { seed, planes, keep, scale, rise, color })` puts a needle brush on every shoot of a crown that comes from elsewhere. A shoot is `{ position, quaternion, size: [width, length], color }` with +Y to its tip. Use `createNeedleTexture('tuft')` as `map`. `planes` are crossed cards, six points each, `keep` leaves out a share for the distance and `rise` turns the shoots up to the light. `userData.shootIndex` names the shoot of every card. See `?view=tufts` on the example page.
- **Limits** · Conifers do not sway and carry no cones.

## Hand-shaped leaves

The subpath `weedsjs/palmate` puts hand-shaped leaves, as of a horse chestnut, on the shoots of a crown that comes from elsewhere. The leaf is a picture that is drawn in memory: broad leaflets around one point, with veins and a fine saw edge. It runs on the CPU and needs only Three.js. See the [example page](../lab/trees.js) with `?view=palmate`.

```js
import { createPalmateTexture, crownLight, growPalmateLeaves } from 'weedsjs/palmate'

const material = new THREE.MeshStandardMaterial({
  vertexColors: true, color: new THREE.Color(2, 2, 2), map: createPalmateTexture(), alphaTest: 0.42, side: THREE.DoubleSide
})
const light = crownLight(shoots)
const near = new THREE.Mesh(growPalmateLeaves(shoots, { light }), material)
const far = new THREE.Mesh(growPalmateLeaves(shoots, { light, keep: 0.3, scale: 1.6, cells: 1 }), material)
```

- **Shoots** · `{ position, quaternion, size: [width, length], color }` with +Y to the tip, the same form as for `growNeedleTufts`. `userData.shootIndex` names the shoot of every triangle.
- **Picture** · `palmatePixels({ size, seed, leaflets, widest, breadth, teeth, cutoff })` returns the data without a texture. `leaflets` is 5, 7 or 9; the right half of the picture holds a leaf with two less. `widest` is the place of the greatest width along a leaflet. Smaller levels keep the coverage at `cutoff`.
- **Leaves** · `face` turns them to the light, `droop` lets the leaflets hang, `cells` is the grid of one leaf: 1 has 2 triangles, 2 has 8 and 4 has 32. `keep` with the same `seed` always leaves a part of the same choice, so levels of detail share their leaves.
- **Light in the crown** · `crownLight(shoots, { cell, reach, block })` returns for every shoot how much sky it sees and from where. Leaves shade each other by their area, so gaps between the boughs go dark. `shade` sets how strongly the leaves use it. Compute it once and pass it to every level as `light`.
- **Wind** · `createPalmateWind(material, { strength, lift, direction })` lets the leaves flutter while their stalks hold still; gusts run through the crown. Call `update(seconds, strength)` per frame. Calling it again on the same material returns the same wind and changes only the options given, so the shader is patched once. It works with single and instanced meshes and with `WebGLRenderer` only.
- **Limits** · The wind moves leaves, not boughs, and their shadows keep still unless the shadow material gets the same wind. A picture of 512 pixels holds up from about a metre.

## Flowering shrubs

The subpath `weedsjs/shrubs` grows garden shrubs, small flowering trees and heath. It returns `{ wood, leaves, nodes }` like `growTree`, so `plantTrees` places both. It runs on the CPU and needs only Three.js. See the [example page](../lab/shrubs.js).

```js
import { growShrub } from 'weedsjs/shrubs'
import { plantTrees } from 'weedsjs/trees'

const set = [growShrub('rhododendron', { seed: 2 }), growShrub('azalea', { bloomColour: 0xd84b34 }), growShrub('heath')]
scene.add(plantTrees(set, [{ at: [0, 0, 0] }, { at: [3, 0, 1], tree: 1 }, { at: [1.5, 0, 2], tree: 2 }], { wood, leaves }))
```

- **Forms** · `rhododendron`, `azalea`, `magnolia`, `wildRose`, `treePeony`, `camellia`, `chinaRose`, `hydrangea`, `laburnum`, `furze`, `heath` and the Mediterranean `bramble`, `oleander`, `laurel`, `myrtle` and `broom`. Pass an object with the fields of `shrubForms.azalea` for your own, or change single ones with `{ form: { fill: 4 } }`.
- **Canes** · `whips: { count, length, rise }` adds canes that arch out of the shrub and hang to the ground, as on `bramble`.
- **Bloom** · `bloom` from 0 to 1 opens the flowers, `bloomColour` changes their colour. Flowers are balls of funnels, cups, open five-petalled blooms, double blooms with several rings of petals, hanging chains or bells along a shoot.
- **Detail** · `full` has up to about 150,000 triangles and is meant for the few plants next to the viewer. Use `mid` from about 8 m and `low`, a few thousand triangles, from about 30 m. `far` keeps outline and colour with about 600 triangles, for shrubs by the hundred beyond 70 m.
- **Limits** · Shrubs do not sway and have no fruit or autumn colour.

## Plants with sword-shaped leaves

The subpath `weedsjs/swords` grows dracaena, cabbage tree, yucca and agave for tubs, terraces and dry gardens. It returns `{ wood, leaves }` like `growTree`, so `plantTrees` places both. It runs on the CPU and needs only Three.js. See the [example page](../lab/shrubs.js) with `?view=swords`.

```js
import { growSwordPlant } from 'weedsjs/swords'
import { plantTrees } from 'weedsjs/trees'

scene.add(plantTrees([growSwordPlant('dracaena', { lean: 0.8 })], [{ at: [0, 0, 0] }], { wood, leaves }))
```

- **Forms** · `dracaena`, `cabbageTree`, `yucca` and `agave`. Pass an object with the fields of `swordForms.dracaena` for your own, or change single ones with `{ form: { stem: 0.9, heads: 3 } }`.
- **Stem** · `lean` from 0 to 1 lets it grow aslant. `heads` and `fork` branch it, `stem: 0` sets the rosette on the ground.
- **Detail** · `full` next to the viewer, `mid` from about 6 m, `low` from about 25 m. Blades grow wider as their number falls. The leaf material needs `vertexColors` and `side: DoubleSide`.
- **Limits** · No flowers and no wind. The tub is the task of the host.

## Turf for the classic renderer

The subpath `weedsjs/turf` draws dense grass on `WebGLRenderer`, for hosts that cannot use the node materials of `createGrass`. It needs only Three.js. See the [example page](../lab/turf.js).

```js
import { createTurf } from 'weedsjs/turf'

const turf = createTurf({
  height: 0.42,
  sample(x, z, out) {
    out.y = terrain.height(x, z)
    out.cover = terrain.isPath(x, z) ? 0 : 1
    out.grow = 0.6
    out.dry = 0.2
  }
})
scene.add(turf.group)
// Once per picture, wind is a world vector:
turf.update(camera, seconds, wind)
```

- **Ground** · `sample` fills the ground height, the blade length `grow`, the share of standing blades `cover` and `dry`, each from 0 to 1. Results are kept in two textures that travel with the viewer, so only newly reached ground is sampled. Call `refresh()` after the ground has changed.
- **Detail** · `rings` lists the reach, blades per square metre, parts per blade and tile size, nearest first. The default reaches 95 m. Blades grow wider with distance to keep the ground covered.
- **Colour** · `colour` takes GLSL with `vec3 turfColour(vec2 p, float dry)` in linear colour and `uniforms` the values it needs. Use the function of your ground material, so that the last blades melt into the ground.
- **Corn** · `ear: { from: 0.88, width: 0.006, hue, nod }` puts an ear on the upper end of every stalk. With `height: 1.2` the same rings stand as a field of rye or wheat. `hue` is a factor on the colour, `nod` bends the ears over.
- **Limits** · Blades receive shadows but cast none, and the host's own depth or outline passes do not see the bending. The group stays at the world origin. Above `ceiling` metres over the ground the grass is hidden.

## Row crops for the classic renderer

The subpath `weedsjs/rows` plants cabbages, potatoes, beet or maize in drills on `WebGLRenderer`. The drills follow the viewer over any number of fields. See the [example page](../lab/rows.js).

```js
import { createRowCrops, rowLevels } from 'weedsjs/rows'

const crops = createRowCrops({
  crops: [
    { levels: rowLevels('cabbage'), row: 0.6, step: 0.5 },
    { levels: rowLevels('potato'), row: 0.7, step: 0.35 }
  ],
  turn: 0.4,
  sample(x, z, out) {
    out.crop = plan.fieldAt(x, z) // index into crops, -1 for none
    out.y = terrain.height(x, z)
    out.thin = 0.04
  }
})
scene.add(crops.group)
// Once per picture:
crops.update(camera)
```

- **Places** · Every crop has one endless lattice, so walking away and back finds the same plants. `turn` is the angle of the drills, one for all or an array with one per crop. `loose` scatters the plants, `scale` is their range of size.
- **Levels** · `rowLevels(species, { reach, variants, ...options })` takes every key of `plantCatalog` and the options of `createPlantGeometry`. `variants: [0, 1]` picks forms, for example to keep one colour in a bed. The default reach is 3, 7, 14 and 60 m, the last quarter thins out. Your own levels are `{ geometries, upTo }`.
- **Cost** · Plants are sorted again after `stir` metres or a turn of 12 degrees. A view over nothing but cabbages draws about 5 million triangles, potatoes less than half of that. `cull: false` keeps the plants behind the camera, for mirrors or a second viewport.
- **Limits** · The plants do not sway and cast no shadow unless you set `castShadow` on `meshes`.

## Groves for the classic renderer

The subpath `weedsjs/grove` draws many trees on `WebGLRenderer`. Each tree picks its detail by distance, crowns move in the wind and leaves let the light through. See the [example page](../lab/grove.js).

```js
import { createGrove, growLevels } from 'weedsjs/grove'

const grove = createGrove([growLevels('apple', { seed: 2 }), growLevels('broad', { seed: 3 })], places, { wood, leaves })
scene.add(grove.group)
// Once per picture, wind is a world vector:
const changed = grove.update(camera, seconds, wind)
```

- **Places** · The same list as for `plantTrees`: `{ at, tree, turn, scale, tall, tone }`.
- **Levels** · `growLevels(form, options, reach)` grows one tree in the details `full`, `mid`, `low` and `far`. The default reach is 20, 50 and 130 m. Distances count in tree sizes, so a tree at double scale keeps its detail twice as far. Your own levels are `{ tree, upTo }` with a last `upTo` of `Infinity`.
- **View** · `cull: true` draws only the trees that the camera passed to `update` can see. Call `update` for every picture then, also when the camera only turns. Shadow maps still get every tree. Leave it off if other cameras draw the same grove, such as mirrors or a second viewport.
- **Materials** · A level may carry its own `wood` and `leaves` next to `tree`, for example bark and cut-out leaves with a `map` and `alphaTest`. Leaf materials take no normal map, since leaves shade by the normals of the crown.
- **Light** · `glow` sets how much sunlight passes through the leaves towards the viewer. The materials you pass in are cloned and stay unchanged.
- **Shadows** · `update` returns how many trees changed their detail. A host with a still shadow map draws it again when that is more than zero.
- **Limits** · Shadows do not follow the wind and details change without a fade.

## Seats for floating plants

`createFloating` from `weedsjs/floating` keeps water lilies and duckweed from growing through each other when a host places them itself. It needs no renderer. See `?view=pond` on the [tree page](../lab/trees.js), scattered freely in front and seated behind.

```js
import { createFloating } from 'weedsjs/floating'

const water = createFloating({ overlap: 0.12, lift: 0.02 })
// The geometry of the plant, or all its details in a list, and a place as for createGrove:
const place = water.add(lily, { at: [x, waterLevel, z], turn, scale })
if (place) places.push(place)
const weed = water.add(duckweed, { at: [x, waterLevel, z] }, { overlap: 0 })
```

- **Result** · `add` returns the place, raised by the few millimetres that lay its rims on those of its neighbours. It returns `null` where the plant would cover more than the share `overlap` of itself or need more than `lift` metres. Try more places than you need.
- **Order** · Large pads first, small floats after them with `overlap: 0`. `covered(x, z)` tells whether something floats at a point.
- **Limits** · Shapes are compared on cells of 8 mm. Plants must stand upright and keep their place.

## Tree cards

The subpath `weedsjs/cards` turns a grown tree into one card of two triangles for `WebGLRenderer`. It holds pictures from several sides with colour, direction and depth, so the sun, the sky and the fog of your scene light it like the tree itself. See the [example page](../lab/cards.js).

```js
import { createTreeCard } from 'weedsjs/cards'

const tree = growTree('oak', { seed: 1 }), card = createTreeCard(renderer, tree, { views: 8, size: 512 })
const wood = new THREE.InstancedMesh(card.geometry, card.material, places.length)
// Or as the last level of a grove:
const grove = createGrove([[{ tree, upTo: 60 }, { card, upTo: Infinity }]], places, { wood: bark, leaves })
```

- **Instances** · Turn, scale and `instanceColor` of each instance count. The card turns to the viewer in the shader; the picture follows the turn of the tree.
- **Needles** · Pass the picture of the sprays as `map`, as from `createNeedleTexture`.
- **Edges** · Set `card.material.alphaToCoverage` on a multisampled canvas or target.
- **Settings** · `glow` lets sunlight through the leaves, `fill` thickens the crown in the distance, `cutoff` is the limit for `map`.
- **Costs** · Two pictures of `views` times the width of the tree at `size` pixels height, up to six texture reads for each pixel. Three.js needs WebGL 2.
- **Shadows** · Set `castShadow` and `customDepthMaterial = card.shadow` on the mesh. The card turns to a directional or spot light. A grove does this by itself.
- **Limits** · Cards stay upright. Seen from steeply above they look flat, and they receive no shadow of other trees in a grove.

## Leaf coats

The subpath `weedsjs/coat` covers whole facades and clipped hedges with a closed coat of real leaves on `WebGLRenderer`. For a single trained climber use [`createWallPlant`](#wall-plants). See the [example page](../lab/coat.js).

```js
import { boxFaces, createCoat } from 'weedsjs/coat'

// Vertex colours and both sides are needed, the rest is up to you.
const material = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.8 })
const wall = createCoat([{ matrix, width: 10, height: 6, openings: [{ x0: 2, x1: 3, y0: 1, y1: 2.4 }] }],
  { material, depth: 0.32, clump: 0.5, seed: 4 })
const hedge = createCoat(boxFaces({ length: 6, width: 0.7, height: 0.9 }), { material, leaf: 'box', size: 0.05, density: 1100, depth: 0.06 })
```

- **Faces** · Each has `width` and `height` in metres and a `matrix` that places it: x along the wall, y up, z out of it. A face may override every option. `boxFaces` returns the flanks and the top of a hedge. Put a dark body inside, since the coat is a skin.
- **Shape** · `leaf` is `bostonIvy`, `ivy`, `box` or `hornbeam`, `size` the blade length, `density` leaves per square metre. `depth` is how far the coat stands off the wall. `clump` is the width of its cushions and 0 leaves it smooth. `colours` replaces the tones.
- **Gaps** · `openings` are cut with margins up to `ragged` metres deep. `allow(x, y)` returns from 0 to 1 how likely a leaf grows at a point.
- **Detail** · `detail: 'full' | 'mid' | 'low'` keeps all, 40 % or 14 % of the leaves and enlarges them to the same cover.
- **Raw data** · `growCoat(options)` returns `{ count, matrices, colours }` and `coatBlade(leaf, size)` one blade, for your own batches.
- **Limits** · The leaves stand still. There are no stems, so a thin coat shows the bare wall between its leaves.

## Wall plants

```js
import { createWallPlant } from 'weedsjs'

const vine = createWallPlant({
  species: 'houseVine', maturity: 0.82,
  origin: [2, 0, 3], normal: [0, 0, 1],
  path: [[-1.2, 0], [-1.2, 1.7], [-0.8, 2.55], [0, 2.86], [1.4, 2.7]],
  allowAt: (x, y) => Math.hypot(x, Math.max(0, y - 1.55)) > 0.86
})
const fern = createWallPlant({ species: 'wallFern', origin: [3.2, 0.75, 3] })
scene.add(vine.group, fern.group)
vine.update(camera, seconds, 0.45)
fern.update(camera, seconds, 0.45)
```

A wall uses local X to the right, Y up and Z outwards. Set `origin`, `normal` and `up` in the parent frame. The root is the first point of the optional `path`. Supply at least two local `[x, y]` anchors in meters. Straight sections are sampled by distance and turns rounded within their adjacent spans. Avoid an immediate 180° reversal. `wallFern` and `stonecrop` use a single point on a joint. [Climbing roses](#climbing-roses) have their own flat guide and bloom controls.

### Climbing over a support

[Open the Climber lab](https://maxliebscher.github.io/WeedsJS/climbers.html) and choose **Replay growth**. Switch to **Back** to follow the same runner down the other side. **Copy JS** exports the current plant settings.

```js
import { createWallPlant } from 'weedsjs'

const ivy = createWallPlant({
  species: 'ivy', seed: 57,
  support: { type: 'wall', height: 1.68, depth: 0.46 },
  path: [[-1.1, -0.8], [-0.9, 0], [0.2, 1.6], [0.8, 2.14], [0.7, 3.36]],
  density: 1.35, spread: 0.77, drape: 0.74, castShadow: true
})
scene.add(ivy.group)

// In the host render loop
ivy.setGrowth(Math.min(1, seconds / 8))
ivy.update(camera, seconds, 0.48)
```

All six species accept the same construction options through `createWallPlant`, `getPlantData`, `getPlantTemplate` and `createPlantGeometry`.

| Species | Habit and seasonal detail |
| --- | --- |
| `ivy` | Evergreen, lobed blades with pale veins. Aerial rootlets sit against the support. |
| `bostonIvy` | Broad three-lobed leaves, short tendrils with pads and warm autumn color. |
| `virginiaCreeper` | Five narrow leaflets and adhesive pads. The leaves redden in autumn. |
| `honeysuckle` | A twining lead, paired leaves, pale tubular flowers and red berries. |
| `clematis` | Curling leaf stalks, cream flowers and silky seed heads that persist through winter. |
| `houseVine` | A woody trained stock, tendrils and hanging grape clusters. |

The support describes the contact surface in plant space. Supply the actual wall, frame or post in the host scene. At the default scale, one guide unit is one meter. As with other wall plants, overriding the plant's top-level `height` scales the entire result.

| Support | Unfolded coordinates |
| --- | --- |
| Omitted | A flat XY facade. Use `depthAt(x, y)` for shallow relief. |
| `{ type: 'wall', height: h, depth: d }` | Negative Y starts on the ground in front. From 0 to h the guide climbs the front face. From h to h + d it crosses the cap, then descends the rear face. |
| `{ type: 'corner' }` | Negative X is on the front face. At zero the path turns 90° and continues down local −Z. |
| `{ type: 'pole', radius: r }` | X measures arc length around a vertical post, starting on +Z. One turn is 2πr. Omit the path for the species-specific default winding. |
| `supportAt(x, y, out)` | For a custom surface, set `out.position`, `out.normal` and the local X tangent `out.right` on the supplied vectors. Use a smooth, approximately meter-spaced parameterization. |

The custom sampler runs at skeleton construction. It does not raycast a scene or follow later changes to the host mesh. `surfaceAt` remains available to place stand roots on terrain.

### Density, openings and growth

- `density` ranges from 0 to 2. Zero retains the woody lead. Raising the value adds shoots and leaves to stable sites. Optional `densityAt(x, y)` returns a local foliage multiplier from 0 to 1.
- `spread` controls the typical reach of a side shoot in meters, from 0 to 3. `internode` sets the sampling pitch. `wander` and `drape` range from 0 to 1 and control lateral wander and the share of hanging shoots.
- `allowAt(x, y)` tests lateral sites. For an opening, use `clearanceAt(x, y)` with a signed distance in meters, positive outside. Keep anchors clear. A blocked leg searches a bounded strip for a detour, then checks the rounded route. Add a waypoint if the available corridor is too narrow. Use smooth relief and allow room for leaves on tight custom surfaces.
- Set `growth` between 0 and 1 or call `setGrowth` to reveal or rewind the same plant. `setConditions` controls season, maturity and wetness. Rebuild after changing guides, supports, masks or density. Call `dispose()` on the old plant.

```js
const aroundWindow = createWallPlant({
  species: 'bostonIvy', seed: 57, season: 'autumn', maturity: 0.88,
  path: [[-0.245, 0], [0.129, 2.563]],
  clearanceAt: (x, y) => Math.hypot(x, y - 1.312) - 0.538
})
```

A visible plant uses one draw per pass. High selects near, mid, far or stand. Ultra doubles the switching distances. The climber lab pins its single specimen to near on Ultra. Eco omits near. A fixed `lod` loads just one tier. `outline` reports guide length and counts of shoots, planned leaves, bunches, attachments and flower clusters where applicable. A growing plant submits a prefix of its triangle buffer. The threshold is quantized to 64 buckets and the actual vertex motion is continuous.

For custom renderers, `getPlantMap('climber')` returns a clamped, linear, 192 × 192 RGBA detail map. Apply red to palmate leaves (ivy, Boston ivy and the grapevine), green to other leaflets and blue and alpha to pigment and grain. Keep the material opaque. The raw `attachment.xyz` holds each blade's support normal and W its exposure. Stem segments use positive `hinge.w` as their growth duration, starting at `organ.w`. Other organs open over 0.062 growth units.

In the lab, open **Old gateway → Edit vine**. Drag a handle to move it. The dashed curve previews the guide and the geometry changes on release. **Copy path** copies the factory call. Use **Reset vine** to restore the initial shape. The same `path`, `depthAt` and `allowAt` are supported by the CPU geometry functions in local wall coordinates.

## Moss and lichens

The [Moss lab](https://maxliebscher.github.io/WeedsJS/moss.html) has three built-in surfaces. You can also drop in a self-contained, uncompressed static GLB up to 128 MB. The lab fits the longest side into two meters. The file stays in the browser. **Copy JS** exports the settings and edits for the same model, with the original triangle order. The URL stores viewing and brush settings for the built-in surfaces. It omits strokes and local files. Right-drag to orbit, scroll to zoom, or use two fingers on a touch screen. Add `?eco` for a smaller shadow map, coarser sampling and no individual shoots. The lab caps interaction at 30 FPS, steps growth at 10 Hz and stops rendering when idle.

### Attach a colony

```js
import { createSurfaceCover } from 'weedsjs'

const moss = createSurfaceCover({
  surface: rock, seed: 713, species: 'mix', coverage: 0.53,
  spacing: 0.04, maxTufts: 1800, near: 1.8, far: 6, distance: 25,
  wetness: 0.7, shade: 0.55, castShadow: true
})
rock.add(moss.group)

function paint(raycaster) {
  const hit = raycaster.intersectObject(rock, false)[0]
  if (hit) moss.paint(hit, { species: 'featherMoss', radius: 0.14 })
}

function frame(dt) {
  // Advance once per simulation step, even with multiple cameras.
  moss.advance(Math.min(dt, 0.25))
  moss.update(camera)
  renderer.render(scene, camera)
}

// When removing this colony, call moss.dispose().
```

Use a static triangle mesh. Put it in its final pose before creating the cover. The default sampling frame includes the host's initial rotation and scale, with its origin at the host pivot. The colony follows later rigid movement. Rebuild if the underlying geometry or scale changes. An explicit `matrix` maps geometry into a custom sampling frame. The child applies its inverse to keep the result aligned. Dispose the cover separately from the original mesh.

For a multi-part model, use one position-only picker. Mirrored parts retain their outward winding. Add the picker before attaching a cover and raycast it with `recursive: false`. Use the original model for lighting and rendering.

```js
import { createSurfaceCover, createSurfaceProxy } from 'weedsjs'

const mesh = createSurfaceProxy(model)
model.add(mesh)
const colony = createSurfaceCover({ surface: mesh, species: 'starMoss' })
mesh.add(colony.group)
// Call colony.update(camera) before rendering.

// To remove both resources
function remove() {
  colony.dispose()
  mesh.removeFromParent()
  mesh.geometry.dispose()
  mesh.material.dispose()
}
```

The proxy gathers visible triangle meshes in the model's local frame. It skips invisible nodes and respects draw ranges. Its default `maxTriangles` is 524288. Supply a smaller patch for dense scans. Skinned, morphed, batched and instanced hosts need a static proxy baked by the caller.

### Distribution and growth

Choose `mix` or one of the six keys in `surfaceProfiles`. These are surface presets, separate from the individual plant catalog.

| Key | Close detail |
| --- | --- |
| `cushionMoss` | High domes with dense short shoots |
| `featherMoss` | Arching stems with paired leaflets |
| `starMoss` | Folded, pointed rosettes |
| `silverLichen` | Thin, overlapping pale plates |
| `goldenLichen` | Warm crusts with raised cups |
| `reindeerLichen` | Pale, forked branch tips |

`spacing` is the maximum sample edge length in meters, default 0.05. Smaller values make fine strokes possible. Existing triangles are retained. For a large scan, pass a Three.js `Box3` as `bounds` in the sampling frame. Triangles are clipped before subdivision. Each patch has a default `maxVertices` budget of 131072. A smaller region or a coarser source mesh can resolve a budget error. Increasing spacing alone cannot simplify an already dense scan.

`coverage` controls initial seeding, from 0 for bare to 1 for every suitable site. Actual coverage depends on the habitat. `seed` defaults to 713. Increase `scale` above 1 for broader patches. The distribution uses local slope, concavity and seeded variation. Supply shelter, water or path masks once at creation with `habitatAt(x, y, z, normal)`. All returned channels are optional and range from 0 to 1. The callback receives a temporary normal in the sampling frame. Shade is a habitat input supplied by the scene, separate from real-time cast shadows.

```js
const habitatAt = (x, y, z, normal) => ({
  density: y < 0 ? 0 : 1,
  moisture: y < 0.3 ? 0.87 : 0.42,
  shade: normal.x < 0 ? 0.8 : 0.35,
  wear: Math.abs(x) < 0.15 ? 0.9 : 0
})
```

Local `moisture` and `shade` use 0.5 as neutral. Exposed undersides start with fewer colonies than nearby cracks. Supply `cavity` to replace the automatic crease estimate. A density of zero or wear of one excludes a site.

| Call | Effect |
| --- | --- |
| `cover.paint(hit, { radius, strength, species, mode })` | Accepts a Three.js raycast hit and returns the number of changed samples. Use the hit's `faceIndex` to distinguish nearby sheets. The brush follows connected edges across UV seams. Use a radius of at least two sample spacings for a continuous stroke. |
| `cover.fill({ species, coverage })`, `cover.clear()` | Reseed the habitat or remove all colonies. On a cleared surface, plant a new patch before starting growth. |
| `cover.setConditions({ wetness, shade, drought })` | Change the climate, with defaults of 0.66, 0.52 and 0. The water film, color and thickness respond on the next update. |
| `cover.advance(seconds, { spread, recovery })` | Run zero or more 0.1 second steps and report whether the field changed. The default spread and recovery rates are 0.054 and 0.22. Pass 0 to turn either process off. Advance at most 30 seconds per call. |
| `cover.setGrowth(value)` | Scale the visible colony from 0 to 1 without deleting its stored biomass. |
| `cover.field.snapshot()`, `cover.field.restore(state)` | Copy or restore typed arrays, climate, growth and the unfinished time step on the same sampled surface. |
| `cover.field.coverage()` | Read area-weighted live cover, accounting for growth and compression. |

The default brush paints with strength 1 and radius 0.13 m. Mode `wear` compresses the mat while keeping the underlying biomass. Mode `scrape` removes biomass. Living edges can recolonize an opening. A dry patch can thin out or die back. The simulation only runs when you call `advance`. Use the time delta in seconds and schedule updates only for active patches. For a static scene, call `update(camera)` after a change or camera move.

### Cost and geometry access

The default `auto` mode selects by distance to the patch bounds. Up to `near` (1.75 m), the mat adds instanced shoots and plates. Each visible growth form uses one batch. `detailDensity` sets the number of candidate tufts per square meter (2080) with a per-patch ceiling of `maxTufts` (4096). Set that ceiling to zero to skip shoots. From there to `far` (6.3 m) the relief mesh uses one draw. Beyond that point an area-filtered overlay uses one draw without the detail texture. As the camera retreats, shoots shrink and the fine mat approaches the coarse mesh’s pigment and coverage before the switch. At `distance` (34 m) or outside the view the patch is hidden. Counts exclude the host and shadow passes.

Use `setLOD('near' | 'mid' | 'far' | 'auto')` to compare levels and `setDebug('coverage' | 'moisture' | 'none')` for field inspection. Read `stats` after `update(camera)` for the active level, triangles, draws, visible tufts, samples, area, coverage and buffer updates. `thickness` scales relief and `textureScale` sets the repeating print size in meters (0.175). Surfaces receive shadows by default. Enable `castShadow` for close studies.

```js
import { createSurfaceField, getSurfaceData, getPlantMap } from 'weedsjs/geometry'

const field = createSurfaceField({ geometry, seed: 713, spacing: 0.04, coverage: 0 })
field.paint([0, 0, 0], { faceIndex: 0, radius: 0.2, species: 'cushionMoss' })
field.advance(1.2)
const patch = getSurfaceData(field, { lod: 'near', maxTufts: 900 })
const print = getPlantMap('surface')
```

This path needs no graphics device. `field.paint` uses coordinates in the sampling frame. Supply a `matrix` when the source geometry needs a transform. The default is identity. Pass an existing field to `createSurfaceCover({ surface, field })` to display the same samples. Use the same triangle order for picking.

`getSurfaceData` defaults to `mid`. The returned `index`, `attributes` and `components` describe one indexed layer. Positions and normals describe the visible mat. `root` and `baseNormal` anchor it to the host. Colors are linear RGB. `layer` stores visible mass, moisture, crust fraction and velvet response. Use mass as an edge mask with a cutoff around 0.2. The optional repeating RGBA print holds rosettes, crust plates and two signed slope channels centered at byte 128. Project it in the sampling frame for a stable pattern without UVs.

Each near entry in `patch.tufts` has `species`, `scientificName`, `nameScope`, a local indexed template, a count, column-major instance matrices and linear RGB multipliers. To inspect a covered sample at any detail level, cache `const profiles = Object.values(surfaceProfiles)` once and read `profiles[field.species[i]].scientificName` where `field.amount[i] > 0`. The returned arrays belong to the caller. They can be transferred from a worker without detaching the live field.

## Scene setup

The animated field factories use Three.js r187 and TSL. Create a `WebGPURenderer` from `three/webgpu` with WebGPU or its WebGL 2 fallback. The classic `WebGLRenderer` cannot run these materials.

Import any factory from `weedsjs`. Grass and crop factories are also available through `weedsjs/grass` and `weedsjs/crops`. Geometry and mipmapped material maps are generated at runtime. The host scene owns the terrain, camera, environment, lights and render loop.

```js
import * as THREE from 'three/webgpu'
import { createGrass } from 'weedsjs'

// This example assumes a ground plane at y = 0 and an already lit scene.
const grass = createGrass({ style: 'meadow', extent: 6, seed: 144 })
scene.add(grass.group)

// Call inside the application's own frame loop, before rendering.
function draw(elapsedSeconds) {
  grass.update(camera, elapsedSeconds, 0.6)
  renderer.render(scene, camera)
}

// When unloading this field, call grass.dispose().
```

Use a lit scene. A hemisphere light, ambient light or `scene.environment` provides fill. Directional, point and spot lights supply direct illumination. For a first check try `new THREE.HemisphereLight(0xdce9ff, 0xe5ccab, 1.3)` and a directional light with intensity 4. With no light the grass is dark. The module does not change exposure or enable shadows. Use `antialias: true` on your renderer for best edge coverage.

## Crops

<p align="center">
  <a href="https://maxliebscher.github.io/WeedsJS/?crop=barley&amp;view=near"><img src="media/barley.webp" width="32%" alt="Barley in a crosswind"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/?crop=sunflower&amp;view=near&amp;maturity=52"><img src="media/sunflower.webp" width="32%" alt="Sunflower at full bloom"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/?view=cob&amp;maturity=96&amp;light=noon"><img src="media/maize.webp" width="32%" alt="Ripening maize"></a>
</p>

Use `createCrop` for any key in `cropProfiles`. Each stand intermingles three plant shapes with a shared planting pattern and wind field. Rows run along local Z. Rotate the group around Y to change the planting direction.

```js
import { createCrop, createGrassWind } from 'weedsjs'

const wheat = createCrop({
  species: 'wheat', extent: 12, seed: 713,
  rowSpacing: 0.16, spacing: 0.063, jitter: 0.6,
  heightAt: (x, z) => terrain.height(x, z),
  densityAt: (x, z) => terrain.isPath(x, z) ? 0 : 1,
  wetness: 0.55, drought: 0.12, maturity: 0.63
})
terrain.group.add(wheat.group)
const wind = createGrassWind(0.55, 0.2)

function draw(seconds, dt, stage) {
  wind.advance(dt, 0.68, 0.22)
  wheat.setGrowth(stage)
  wheat.update(camera, seconds, wind)
  renderer.render(scene, camera)
}
```

| Species | Nominal height | Row spacing | In-row spacing | Visible character |
| --- | ---: | ---: | ---: | --- |
| `maize` | 2.28 m | 74 cm | 22.5 cm | Folded leaves, opening husks, kernels, silks and tassels |
| `wheat` | 0.98 m | 16 cm | 6.3 cm | Upright spikes with paired, overlapping scales |
| `barley` | 0.92 m | 16 cm | 7.1 cm | Nodding heads, long awns and a shared local lean |
| `rapeseed` | 1.24 m | 28.5 cm | 15.5 cm | Branches, four-petaled flowers and ripening pods |
| `sunflower` | 1.90 m | 70 cm | 32 cm | Bud, interleaved rays, spiral disc florets and a nodding ripe head |
| `potato` | 0.65 m | 75 cm | 32 cm | Compound foliage, white or lilac flowers and green berries above ground |
| `beet` | 0.47 m | 50 cm | 22 cm | Sugar beet crown, broad curved blades and a pale central vein |
| `oats` | 1.04 m | 16 cm | 8.5 cm | Open panicles with pendant spikelets |
| `rye` | 1.41 m | 15 cm | 7.2 cm | High blue-green culms, slender spikes and short awns |
| `flax` | 0.82 m | 16 cm | 9 cm | Blue flowers followed by round capsules |
| `buckwheat` | 1.02 m | 25 cm | 15 cm | Pale flower clusters, red-tinged stems and angular seeds |

Additional field crops are grouped by use below. Read `cropProfiles[name]` for height, planting pitch, clearance and detail thresholds in meters.

| Group | Species keys |
| --- | --- |
| Cereals | `spelt`, `einkorn`, `emmer`, `triticale`, `millet` (proso), `foxtailMillet`, `sorghum` |
| Pulses | `fieldBean`, `pea`, `lentil`, `lupin`, `soybean` |
| Forage | `alfalfa`, `sainfoin`, `vetch`, `crimsonClover` |
| Cover crops | `mustard`, `phacelia`, `oilRadish` |
| Dye and textile plants | `woad`, `madder`, `weld`, `fullersTeasel`, `hemp` |
| Specialty crops | `hops`, `tobacco`, `jerusalemArtichoke` |
| Arable wildflowers and residue | `corncockle`, `charlock`, `stubble` |

The read-only `cropProfiles` export contains the art-directed defaults. API distances use meters. `species` defaults to `'wheat'`. Positive `density` divides the in-row spacing. `jitter` from 0 to 1 loosens the planting lattice, with more variation along a row than across it. `heightVariation` defaults to 0.16. Both the local stand and the individual stalk influence height and ripening.

Crops share `extent`, `seed`, `quality`, `distance`, `height`, `growth`, `receiveShadow`, `windDirection`, the terrain and placement callbacks, `group`, `groundColorNode`, `update`, `setHeight`, `setGrowth`, `setConditions` and `dispose` with grass. `setGrowth(0)` hides all crop geometry. At positive progress, leaves and reproductive structures unfold from their attachment points. The cut height and local mowing callback apply only to grass. Recreate a field to change the species, spacing, masks or density.

Small grain and bright flowering heads can glint as their projected widths approach one pixel. The vertex shader uses the camera lens and viewport resolution to blend fine color variations toward the surrounding canopy. In cereals it also smooths the lighting and wet highlights of the finest awns. Grain weight increases with maturity and rain in both field and exported geometry. Set `prefilter: false` on `createCrop` to skip this step for an offline renderer that already integrates many samples.

### Mixed fields

```js
import { createMixedField, createBiome } from 'weedsjs'

const plot = createMixedField({
  seed: 713, extent: 24, distance: 18, quality: 0,
  mix: { lentil: 3, barley: 1 },
  rowSpacing: 0.19, spacing: 0.105,
  cultivation: { sowing: 'broadcast', gaps: 0.24, ripening: 0.7, lodging: 0.2 }
})
scene.add(plot.group)
plot.update(camera, elapsedSeconds, 0.45)

const harvested = createBiome({ biome: 'aftermath', seed: 713 })
```

`createMixedField` assigns each planting cell to one crop or `wildflowers` by relative weight. It shares the row spacing, jitter, seed, soil and wheel tracks. Zero weights omit a layer. In a custom mix, the first active species sets the ground tint and `flowers` scales the other weights. Use similar planting pitches together. Every active species adds its own batches. The preset for unspecified options is `medieval`. Pass `cultivation: false` for regular rows.

`createBiome` also accepts these keys from `arableProfiles`.

| Biome | Planting |
| --- | --- |
| `palatinate` | Rows of vines, tobacco, a flower strip and wheat. `flowers` adjusts strip density. At zero, wheat fills its place. |
| `medieval` | Broadcast spelt, rye, emmer, arable flowers and corncockles |
| `albLentils` | Lentils with oats as a support crop |
| `cloverLey` | Alfalfa, crimson clover, sainfoin and oats |
| `coverCrop` | Phacelia, mustard and oil radish |
| `aftermath` | Stubble and loose straw in windrows. Set `flowers: 0` for stubble alone. |
| `fallow` | Surviving rye mixed with vetch, teasels, charlock and wildflowers |

`createCrop` and `createMixedField` accept a `cultivation` style (`broadcast`, `tramlines`, `storm`, `uneven`) or a settings object. Sowing can be `rows` or `broadcast`. Set `gaps`, `ripening` and `lodging` between 0 and 1. The angle `bearing` runs from +X toward +Z in radians. `tramlines` gives the distance between pairs of wheel tracks (0 or at least 2.8 m), `headland` the width in meters at the plot edge. Both default to zero. Replant to change the pattern. Fixed `roots` retain host placement and do not accept these settings.

For placement diagnostics import `createFieldPattern` and `cultivationStyles` from `weedsjs/geometry`. Call `createFieldPattern({ ...cultivationStyles.storm, seed: 713, extent: 24 }).sample(x, z)` to read fertility, headland and wheel masks, density, height factor, maturity offset, lodging and bearing. The live mixed field's `sample(x, z)` adds the potential species and cover at that coordinate. It describes the planting before random thinning or camera culling.

#### Field rendering costs

Each row counts one pass over visible plants and supports, excluding the ground and shadows. The plot uses seed 713, `extent: 512` and `distance: 22`. A 55° camera with aspect 1.82 looks from `(1, h + 0.58, 5.1)` to `(0, 0.53 × h, 1.3)` where `h` is the nominal height of the recipe in meters. The layout stays fixed when quality changes. The number of visible plants varies with camera position.

| Recipe | High triangles | Eco triangles | Eco draws |
| --- | ---: | ---: | ---: |
| `palatinate` | 464,359 | 271,453 | 29 |
| `medieval` | 1,156,185 | 627,522 | 43 |
| `albLentils` | 680,934 | 397,660 | 15 |
| `cloverLey` | 892,157 | 494,052 | 34 |
| `coverCrop` | 984,207 | 489,298 | 27 |
| `aftermath` | 166,114 | 112,666 | 16 |
| `fallow` | 1,159,480 | 637,098 | 45 |

The lab's Ultra setting passes `quality: 2` to the planting. It extends the range of fine leaves, grain, fruit and vineyard geometry while retaining the same seeds and placement rules as High. Manual detail levels and explicit stand distances still take precedence. The renderer, sample budget and shadow sizes belong to the host. A game using the library keeps `quality: 1` unless it opts in.

Regular crops use twelve floats per instance. Cultivation adds four floats for the tilt and maturity offset. Wind and surface changes reuse those buffers. For large fields, start with `quality: 0`, a view distance that fits the scene and few companion species.

### Hops

`createCrop({ species: 'hops' })` makes independent bines. `createHopYard({ heightAt, extent: 18 })` adds a single instanced draw for posts, load wires and vertical strings. The layout locks each row across X. Jitter varies the distance along Z. The height of each bine is limited by the actual wire above its root, including on convex slopes. A gap in planting leaves the supports intact. Tied bines stay upright even with storm damage enabled. For another renderer, `getHopPlan` from `weedsjs/geometry` returns the same post feet, pins, wire endpoints and cord ties in local meters. Pass `window: { x, z, radius }` to request complete bays around a camera.

### Keeping crowns apart

Each stand reserves a species-specific root gap within its planting cells. Use `clearance` in meters to adjust it or `clearance: 0` for unrestricted jitter. Read `plot.clearance` for the effective gap, capped at 94% of the smaller planting interval. The two reserved half-gaps agree across tile boundaries. The gap stays fixed through growth, quality changes, wind and camera motion. Foliage and flexible tips may overlap. There is no leaf collision solver.

For mixed layers, plant the taller stand first. For example, `densityAt: (x, z) => tall.hasRootNear(x, z, .18) ? 0 : 1` leaves an 18 cm radius around its crowns. This probe uses only the intersecting cells of the seeded planting grid. It includes masked placement and ignores current visibility and season. Use deterministic callbacks. The query works on crops, tall grasses, wildflowers and understory stands. Grass tufts use their own clump distribution.

### Maize close-up

Each stalk has a larger upper ear and a smaller lower ear. Their husks curl as the plant matures. The open sector has rounded kernel geometry with irregular rows. A fourth, close-range index prefix adds the kernels only when the ears can open and the camera is nearby. The cutoff is 2.95 m on Ultra, 1.82 m on High and 1.16 m on Eco, measured to the ear region. Distant husks retain a narrower opening to keep the fine details stable.

Try `?view=cob&maturity=96` in the lab. Drag **Maturity** from 60% to 100% in **Corn cob** view. The camera finds a stalk in a spaced observation row along the outer edge. That spacing is a lab-only density mask. Production fields use the planting options passed to `createCrop`.

### Sunflowers

`createCrop({ species: 'sunflower' })` shares a generated 256 × 256 map across all sunflower plots. It encodes the spiral pattern of 987 florets, pollen, petal folds and leaf veins. The convex head changes pitch as it ripens. Rays and seeds move with the same neck. The lab's **Detail** camera finds a real outer flower. Set **Maturity** near 50% to see the rays or above 90% for a bowed seed head.

## Vineyards

<p align="center">
  <a href="https://maxliebscher.github.io/WeedsJS/?crop=vineyard&amp;view=training&amp;training=y&amp;growth=24&amp;light=noon"><img src="media/double-arch.webp" width="32%" alt="Y double arch at early growth"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/?crop=vineyard&amp;view=near&amp;maturity=78&amp;light=noon"><img src="media/grapes.webp" width="32%" alt="Individual berries changing color"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/?crop=vineyard&amp;view=far&amp;training=lyre&amp;light=noon&amp;wide"><img src="media/vineyard.webp" width="32%" alt="Lyre training and alternate alleys"></a>
</p>

```js
import { createVineyard } from 'weedsjs'

const vines = createVineyard({
  training: 'arch', seed: 713, extent: 18,
  heightAt: (x, z) => terrain.height(x, z),
  densityAt: (x, z) => terrain.isPath(x, z) ? 0 : 1,
  maturity: 0.88, growth: 1
})
terrain.group.add(vines.group)
// In the host frame loop
vines.setGrowth(stage)
vines.setConditions({ maturity, wetness, drought })
vines.update(camera, seconds, wind, contact)
```

Rows run along local Z. Choose `training` at construction. The layout, permanent wood, wires and young shoots all follow that choice.

| Training | Layout | Row spacing | Vine spacing | Post spacing |
| --- | --- | ---: | ---: | ---: |
| `arch` | One long cane bends back to the lower wire along the row. | 2.25 m | 1.10 m | 3.30 m |
| `y` | Two shorter canes arch in opposite directions along the row under one canopy. | 2.25 m | 1.40 m | 4.20 m |
| `lyre` | The stock and support open across the row and carry two separate canopy walls. | 3.20 m | 1.10 m | 3.30 m |

**Y double arch.** At default scale three vines fit between two posts. Each 2.50 m post extends 0.70 m into the ground. Both arms rise from a 0.54 m head, curve over the 0.92 m wire and turn down to the 0.70 m tie wire. Each arm adapts to its own share of the space between neighbouring trunks and posts. Changing the density or jitter moves the attachments with the wood. Choose **Vine form** at low **Growth** to inspect the bends. **Tune → Rows** shows the current spacing and post dimensions.

The double arch is a visual preset based on [Pfalz vineyard training](https://www.pfalz.de/de/pfalz-geniessen/pfaelzer-wein/im-weinberg/arbeiten-im-weinberg/reben-biegen-und-binden) and [LVWO Weinsberg's guide to vine and post spacing](https://lvwo.landwirtschaft-bw.de/%2CLde/Startseite/Fachinformationen/Ueberlegungen%2Bzur%2BRebenerziehung%2Bund%2BDrahtrahmengestaltung). The table gives nominal distances in meters. Override `rowSpacing` across rows and `spacing` along rows. The final in-row spacing equals `spacing / density`, with a minimum of 0.80 m for the double arch. Posts enclose a whole number of planting intervals. Read `vineyardLayout(options)` before building or `vines.layout` afterwards for the base dimensions, including `spacing`, `vinesPerBay`, `span`, `headHeight` and `postHeight`. Height controls scale the vertical dimensions at render time.

Wire height interpolates between the terrain samples at the posts. Local variation affects the free growth above the wood. Choose a wider row pitch for a wide canopy. A placement mask removes individual vines. Supports remain in occupied bays and can span gaps. Split the rows into separate plots for crossings that must be clear of wire.

`setGrowth(0)` keeps the rooted stock, old wood and supports. The asymmetrical head includes old stubs and cut faces. New growth carries the leaves and fruit. `maturity` colors individual berries from green through rose to violet and bronzes older leaves. The default is 0.88 for a standalone vineyard. **Vine form**, **Head** and **Detail** frame the support, the pruning cuts and the grapes. Lower **Growth** to inspect the skeleton. The lab combines vines with a separate track layer in `vineRows` in [`lab/plots.js`](../lab/plots.js). Choose **Tune → Rows → Between rows** to compare alternating worked alleys with continuous grass. **Wheel wear** affects both kinds. The library keeps the layers independent so a host can reuse its own floor.

```js
import { createBiome } from 'weedsjs'

const aisles = createBiome({
  biome: 'tracks', rowSpacing: vines.layout.rowSpacing, alleys: 'alternate',
  heightAt: (x, z) => terrain.height(x, z),
  seed: 713, extent: 18, disturbance: .78, flowers: .68
})
terrain.group.add(aisles.group)
const ground = aisles.groundColorNode(positionLocal.xz, vines.groundColorNode(positionLocal.xz))
groundMaterial.colorNode = ground
// Update the cover with the same camera and wind as the vines.
aisles.update(camera, seconds, wind, contact)
```

Import `positionLocal` from `three/tsl` and use the same local XZ frame for the terrain, vines and cover. With positive `rowSpacing`, the central lane lies at x = 0 and the stocks sit halfway between lane centers. `alleys: 'alternate'` keeps that lane green and works every odd lane on either side. The default `'grass'` keeps all lanes green. With zero row spacing a single track meanders across the field. Adjust `gauge` and `trackWidth` in meters, and `disturbance` in [0, 1].

For custom placement use `createTrackProfile({ rowSpacing: 2.25, wear: .78, alleys: 'alternate' })`. Read `sample(x, z)` for the lane, stock distance, wheel masks, soil and plant weights. Its `grass` and `weeds` callback sets work with the individual factories. `groundColorNode(xz, grassColor, soilColor)` uses the same lane geometry in the vertex shader. Use enough receiving terrain vertices to resolve each rut.

### Staked vines

`stakeVine` is a single grapevine tied to its own split stake, the usual form before wire trellises. The stake, the trunk, two to four bound canes, leaves and bunches share one geometry, so a host can instance thousands on a slope.

```js
import { createPlantGeometry } from 'weedsjs/geometry'
import { createWildPlant } from 'weedsjs'

const distant = createPlantGeometry('stakeVine', { variant: 0, lod: 'stand' })

// Or let the field renderer place, pick and animate them.
const slope = createWildPlant({
  species: 'stakeVine', rowSpacing: 1.3, spacing: 1.2, jitter: 0.1,
  heightAt: (x, z) => terrain.height(x, z)
})
```

| Level | `near` | `mid` | `far` | `stand` |
| --- | ---: | ---: | ---: | ---: |
| Triangles, ripe | 14,254 to 15,172 | 2,799 to 3,003 | 1,863 to 2,069 | 56 |

Stakes rise 1.68, 1.75 and 1.58 m above the root in variants 0, 1 and 2. The foliage is about 0.6 to 0.7 m wide, with single nodding tips beyond that. Variants 0 and 1 carry dark grapes, variant 2 pale ones. Stake and trunk reach 14 to 16 cm below the root, which closes the gap on a steep bank. Rotate instances freely about Y, but keep them upright.

`growth` moves only the shoots, from bud break to the full bush. At zero the pruned vine and its stake remain. `season: 'winter'` drops leaves and fruit and keeps the unpruned shoots. `maturity` runs from the green flower heads to ripe bunches and `fruit` picks them. `material.map` is `climber`: use its palmate veins in red on organ 1. Wood, ties and stake are organ 0. The stake is built in, so `profile.stake` gives its radius and no separate pole is needed. The field renderer changes to the stand mesh at 14 m by default.

## Biomes

`biomeProfiles` lists 42 recipes. See [mixed fields](#mixed-fields) for seven arable landscapes, [harvest](#harvest) for twelve garden beds, [ground cover and mowing](#ground-cover-and-mowing) for thirteen plant communities, [submerged meadows](#submerged-meadows) for the lagoon, reef garden and [coral garden](#coral-garden). The table below describes the seven remaining field recipes.

<p align="center">
  <a href="https://maxliebscher.github.io/WeedsJS/?biome=tracks&amp;wide"><img src="media/tracks.webp" width="32%" alt="Field tracks"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/?biome=garden&amp;view=near"><img src="media/garden.webp" width="32%" alt="Hollyhocks and sage in a garden bed"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/?biome=reeds&amp;view=near&amp;light=sunset"><img src="media/reeds.webp" width="32%" alt="A stand of reeds"></a>
</p>

```js
import { createBiome } from 'weedsjs'

const bank = createBiome({
  biome: 'floodplain', seed: 713, extent: 18,
  heightAt: (x, z) => terrain.height(x, z),
  densityAt: (x, z) => terrain.isPath(x, z) ? 0 : 1,
  moistureAt: (x, z) => terrain.moisture(x, z), // 0..1
  flowers: 1.1
})
terrain.group.add(bank.group)
bank.update(camera, seconds, wind, contact)
```

| Biome | Nominal canopy | What changes across the site |
| --- | ---: | --- |
| `meadow` | 0.93 m | A low sward with stands of tall grasses, poppies, cornflowers and chamomile |
| `dry` | 0.78 m | A shorter, more mature grassland with a looser upper canopy |
| `floodplain` | 1.88 m | A winding moisture gradient from open meadow to a reed fringe |
| `reeds` | 1.88 m | Dense reed plumes with pockets of cattails |
| `thicket` | 1.18 m | Bowed blackberry canes with blossoms and ripening fruit, nettles and a flowering fringe |
| `garden` | 1.90 m | Groups of pink, cream and wine-red hollyhocks above violet sage |
| `tracks` | 0.48 m | A winding pair of ruts, low grass in the middle and a flowering shoulder |

The site model is sampled at planting time. `moisture` and `disturbance` set averages. Deterministic `moistureAt` and `disturbanceAt` functions replace those channels, including the built-in river gradient. Supply local coordinates in meters and return values in [0, 1]. `densityAt` masks all layers. `heightScaleAt` changes the local size and `windExposureAt` controls shelter. `flowers` scales wildflower cover. Set it to zero to skip that layer. `variation` ranges from 0 to 2. Read `bank.sample(x,z)` for the site weights. The values describe placement probabilities and mixture weights. They are independent of camera culling.

For a garden bed or bramble edge, supply `edgeAt(x,z)` as the signed distance from the edge and `width` in meters. Upper layers fade into the strip from 0 to `width`. Grass continues outside the strip. Without an edge function, `width` sets the scale of the patches. In a garden, `flowers` controls both perennial layers. In a thicket it controls the wildflower fringe. Small plants leave room at taller crowns. Use `createUnderstory({ species: 'bramble' })` for a single stand or choose `'nettle'`, `'hollyhock'` or `'sage'`. Their nominal heights are 1.18, 1.04, 1.90 and 0.66 m in `understoryProfiles`. The default maturity for individual stands is 0.49.

All layers share the weather, contact and growth controls. `setHeight(meters)` scales their nominal heights together. `groundColorNode` supplies the underlying grass color. The host provides the ground and any river or water surface. Call `bank.dispose()` to release all layers together. Use `createTallGrass({ species: 'hay' })` for the upper meadow layer alone or `createTallGrass({ species: 'reeds', cattailAt: (x,z) => 0.18 })` for just the reed stand. See `biomeProfiles` and `tallGrassProfiles` for defaults.

## Flower strips and habitat masks

Open `?margin&light=noon`. **Habitat** sets the width, flower density, soil moisture, disturbance and height variation. Compare a narrow path edge with a wider verge from **Overview**. With **Surface → Maturity** the blooms give way to seed heads. **Light study** isolates the flowers under a moving shadow.

`createMarginProfile()` supplies three sets of placement callbacks. Use all three together or pass just one to an existing plot. This example follows a winding boundary and a moisture gradient on a shared local terrain.

```js
import { createGrass, createCrop, createWildflowers, createMarginProfile } from 'weedsjs'

const options = { extent: 12, heightAt: (x, z) => terrain.height(x, z) }
const verge = createMarginProfile({
  width: 2.8,
  edgeAt: (x, z) => x - 0.6 * Math.sin(z * 0.7),
  moistureAt: (x, z) => Math.min(1, Math.max(0, 0.48 + 0.04 * z)),
  coverAt: (x, z) => terrain.isBlocked(x, z) ? 0 : 1
})
const layers = [
  createGrass({ ...options, ...verge.grass, style: 'meadow' }),
  createWildflowers({ ...options, ...verge.wildflowers, seed: 744 }),
  createCrop({ ...options, ...verge.crop, species: 'wheat', seed: 784 })
]
for (const layer of layers) terrain.group.add(layer.group)

// Advance a shared wind only once each frame, then update each layer.
function updateVerge(camera, seconds, wind, contact) {
  for (const layer of layers) layer.update(camera, seconds, wind, contact)
}
```

- `edgeAt(x,z)` returns signed meters. The path is negative, the verge begins at zero and the crop starts near `width` (default 2.8 m). A soft, uneven overlap lets some flowers grow between the first rows. The default edge is `x`.
- `moisture` (0.43) and `disturbance` (0.56) set the average site conditions. The optional callbacks `moistureAt` and `disturbanceAt` replace the respective procedural fields. Each returns a value from 0 to 1. `coverAt` scales all three layers, with 0 excluding roots.
- `verge.sample(x,z)` reports distance, local moisture (`damp`), disturbance (`open`) and three flower weights. Open soil favors poppies. As ground becomes saturated the mix thins and grass fills in. These are art controls for placement. Surface wetness describes recent rain and changes the shader independently.
- For a custom mixture use `createWildflowers({ mixAt: (x,z) => ({ poppy: 2, cornflower: 1, chamomile: 1 }) })`. Nonnegative weights are relative. A zero total or `null` skips the plant. Without a callback all three types occur in roughly equal numbers. `densityAt` is a separate acceptance probability. Scale it to adjust cover while keeping the remaining roots in place. Changing the separate `density` option changes spacing.
- Keep placement callbacks deterministic. Recreate affected layers after a mask edit. The templates share one material and the crop system's streaming, contact and wind. On unload call `dispose()` on each layer. The host owns the ground. Blend the layers' optional `groundColorNode` results along the same edge if needed. The lab example is in `flowerStrip` in [`lab/plots.js`](../lab/plots.js).

## Surface and lighting

```js
// All three parameters are optional and independent in [0, 1].
wheat.setConditions({ wetness: 0.9, drought: 0.35, maturity: 0.8 })
grass.setConditions({ wetness: 0.9 })
```

**Wetness** darkens pigment and adds a filtered, view-dependent surface reflection. **Drought** cures leaves, reduces transmission and makes crop leaves droop. **Maturity** shifts the palette and drives the transition from flowers to pods on rapeseed and to seed heads on the verge. **Growth** controls structure separately. Dry stems can be wet after a shower. Defaults are 0 for wetness and drought, 0.5 for grass, tall grasses and wildflowers, 0.6 for crops and 0.88 for vines. Mixed biomes use the values in `biomeProfiles`. A manually chosen maturity follows the user between lab views. Omitted values persist. These field-wide uniforms can change every frame without replanting. The response is a visual approximation, with no simulation of soil water or agricultural yield.

The sky belongs to the demo scene. Add the environment and fog that fit your own scene.

The material uses shadowed direct illumination for wrap lighting, leaf transmission and highlights. Sky and environment light provide fill. Enable shadows on the renderer and the light, then mark the host objects that cast them. Plants receive those shadows by default. Crops, tall grasses, wildflowers, understory and vines can also use `castShadow: true`. In mixed borders this option applies only to the woody and herbaceous upper layers. Use a short range for casters. The streamed set is chosen for the viewing camera, so off-screen plants can be absent from a light's view. Within the foliage, height and local exposure approximate canopy occlusion. There is no separate per-leaf shadow pass. See [`lab/example.js`](../lab/example.js) for a rotated plot, a camera rig, a terrain mask and a cached directional shadow.

Pass `true` as the fifth argument of `update` for wind, pigment and contact in RGB. Use `'surface'` for local wetness, drought and maturity or `'normals'` for view-space normals. These views go through the renderer's fog and output transform.

## Grass settings

[![Meadow, painterly and lawn styles at midday](media/grass.webp)](https://maxliebscher.github.io/WeedsJS/?grass&light=noon)

| Option | Meaning |
| --- | --- |
| `style` | `'meadow'`, `'painterly'` or `'lawn'`. Numeric 0, 1 and 2 also work. |
| `extent` | Half-width in local meters. The default 18 covers a 36 × 36 m square centered on the origin. |
| `surfaceAt(x,z,out)` | One hit for height and normal. See [terrain and fixed roots](#terrain-and-fixed-roots). |
| `heightAt(x,z)` | Ground height in local meters. Defaults to zero. Sample the same height field as your terrain. |
| `densityAt(x,z)` | Acceptance probability from 0 to 1. Use 0 under paths, buildings and water. Blade tips can lean beyond a boundary. |
| `heightScaleAt(x,z)` | Local length multiplier after clustering. Use 1 for full height, 0.25 for a short verge and 0 to omit the tuft. |
| `clumping` | Root attraction from 0 (even scatter) to 1. Meadow 0.66, painterly 0.77, lawn 0.055. |
| `patchSize`, `clumpSize` | Typical spacing of broad patches and the smaller clumps within them, in local meters. Defaults 2.65 and 0.46. The spacing sets the scale of attraction. |
| `seed`, `density` | Repeatable scatter seed and positive density multiplier. Defaults are 713 and 1. |
| `height`, `width` | Nominal length and base width in meters. Blade length varies by site, tuft and individual leaf. Bending reduces upright height. |
| `heightVariation`, `widthVariation` | Spread controls from 0 to 1. Meadow 0.46 and 0.47, painterly 0.37 and 0.47, lawn 0.11 and 0.33. |
| `seedHeads` | Target fraction of tufts with a seed stem, from 0 to 1. Local maturity affects the actual fraction. Meadow 0.083, painterly 0.05. Lawn always stays cut. |
| `growth`, `cutHeight` | Initial growth in [0, 1] and cut height in meters. Growth defaults to 1. Default cuts are 6.5 cm for tall grass and 3.2 cm for lawn. |
| `growthNode(xz, progress, seconds)` | Optional TSL function returning local growth in [0, 1]. |
| `windExposureAt(x,z)` | Optional CPU wind mask from 0 (sheltered) to 1 (exposed). |
| `root`, `fresh`, `dry` | Optional colors accepted by THREE.Color. |
| `windDirection` | Local [x, z] direction for scalar wind. Defaults to [0.93, 0.36]. |
| `distance` | Maximum horizontal tile-center distance in local meters. Default 22. |
| `quality` | 1 for High (default), 2 for Ultra or 0 for Eco. Ultra extends the detail bands. Eco retains a deterministic subset of the scatter. |
| `receiveShadow` | Defaults to true. Use the host's shadow map. Grass does not cast a separate shadow per blade. |

The export `grassProfiles` contains the three read-only style presets. The field is Y-up. Attach its group to the same parent as the terrain. Camera rigs and transformed plots are supported. Terrain, density, height-scale and wind-exposure callbacks are sampled lazily in local coordinates and should be deterministic. Recreate the field after changing them. Pick the terrain for pointer input. GPU-deformed blades do not participate in CPU raycasting.

```js
const grass = createGrass({
  style: 'lawn', height: 0.09, width: 0.014,
  heightAt: (x, z) => terrain.height(x, z),
  densityAt: (x, z) => terrain.isPath(x, z) ? 0 : 1
})
terrain.group.add(grass.group)

// Vector wind uses world axes. Its length controls strength.
// Contact positions are world coordinates and the radius is in field units.
const wind = new THREE.Vector3(0.5, 0, -0.3)
grass.update(camera, seconds, wind, {
  x: actor.x, y: actor.y, z: actor.z, strength: 1, radius: 0.53
})
```

Pass absolute elapsed seconds. A numeric wind value of zero freezes wind. The optional fourth argument applies instantaneous point pressure from one actor. Fade strength back to zero for recovery. For moving bodies, see [Plant contact](#plant-contact).

For a worn footpath, use your path’s signed distance in meters. Positive values are outside the path. Density fills in first, then blade length rises gradually over a wider shoulder.

```js
const verge = createGrass({
  style: 'meadow',
  height: 0.59,
  heightAt: (x, z) => terrain.height(x, z),
  densityAt: (x, z) => THREE.MathUtils.smoothstep(pathDistance(x, z), 0, 0.16),
  heightScaleAt: (x, z) => 0.16 + 0.84 * THREE.MathUtils.smoothstep(pathDistance(x, z), 0.02, 0.84)
})
```

To match distant ground, optionally assign `groundMaterial.colorNode = grass.groundColorNode(positionLocal.xz)` with `positionLocal` from `three/tsl`. This evaluates the palette at terrain vertices. Use a tessellated mesh whose geometry is already in field XZ coordinates. Blend the result through your own ground mask to preserve paths and other materials. The field never creates or replaces your terrain.

## Plant contact

In the [contact lab](https://maxliebscher.github.io/WeedsJS/contact.html), pause and drag across a row. **X-ray** highlights visible plant fragments more than 5 mm inside the current body. **Leaf pair** uses a separate color for each plant. **Walk in field** opens the selected crop or grass with WASD contact enabled.

### Moving bodies

`createPlantContacts` shares up to four nearby capsules across grass, crops, wild plants, mixed fields and biomes. Set the capacity to the number you actually need. Omit `contacts` to leave the entire capsule calculation out of the shader.

```js
import { createGrass, createCrop, createPlantContacts } from 'weedsjs'

const contacts = createPlantContacts({ capacity: 2 })
const meadow = createGrass({ contacts, style: 'meadow', extent: 4 })
const row = createCrop({ contacts, species: 'maize', extent: 4 })
row.group.position.x = 8
scene.add(meadow.group, row.group)

const actors = [
  { id: 'walker', x: 3.8, y: 0, z: 0, radius: 0.3, height: 1.7 },
  { id: 'ball', x: 4.5, y: 0, z: 0.8, radius: 0.4, height: 0.8 }
]

function step(dt, seconds) {
  // Update actor coordinates from the host, then advance once per tick.
  contacts.advance(dt, actors)
  meadow.update(camera, seconds, 0.6)
  row.update(camera, seconds, 0.6)
}
```

Actor positions and dimensions use world meters. Height includes both rounded ends and defaults to 1.7 m. The default radius is 0.3 m. A height of twice the radius makes a sphere.

Each actor can set its own world-space `up` axis, defaulting to `[0, 1, 0]`. Supply a nonzero XYZ array or vector. The controller normalizes it. For a character controller that already places the foot, pass the lowest point along this axis at `x, y, z`. To place the rounded foot on a slope, pass the terrain point under the body axis and its world-space `normal`. The normal must face the same hemisphere as `up`. For unit vectors the lower cap center lies at `foot + up * radius / dot(normal, up)`. Plant [`surfaceAt`](#terrain-and-fixed-roots) callbacks still use **local** heights and normals.

```js
// A walker at the south pole of a planet with a 900 m radius.
contacts.advance(1 / 60, [{
  id: 'walker', x: 0, y: -900, z: 0, radius: 0.28, height: 1.7,
  up: [0, -1, 0], normal: [0, -1, 0]
}])
const foot = contacts.sample(0)
const centerY = foot.y + foot.up[1] * foot.radius  // -900.28
```

| Setting | Default | Meaning |
| --- | ---: | --- |
| `capacity` | 1 | Fixed shader budget, 1–4. Select nearby bodies in the host. |
| `recovery` | 0.13 | Trail decay time in seconds. Zero keeps only the last step. |
| `maxTrail` | 1.05 | Limit in meters. A longer single step is retained. Zero disables sweeping. |
| `teleportDistance` | 1.65 | Reset the trail on a larger step. |

Pass a unique string or integer `id` per actor when capacity exceeds one. Enumeration order may change. Removing an actor removes its trail. Use `teleport: true` for one step after a warp. A gap above 0.16 s also resets motion. Use `advance(0, actors)` with unchanged positions to freeze the trail, or `clear()` to remove all actors. `count` and `sample(index, out)` expose the current body in ID order, including its trailing foot at `fromX, fromY, fromZ`. A sample reports the corrected foot and a copy of the current unit `up` axis as an XYZ array. Pass the same `out` object each time to reuse the array, or provide a `THREE.Vector3` in `out.up`. The trail follows the lower cap centers and uses the current axis at both ends.

The vertex shader applies a common supporting plane to the vertices of each rooted plant after wind. Overlapping bodies can compress a stem toward its root. The trail is a straight segment. A supporting plane can bend leaves above a small body as well. Rigid supports, tied crops, windrows, floating plants and underground cutaways keep their existing behavior. The host still owns movement, blocking collisions and terrain. Baked geometry and CPU raycasts do not see these deformations.

### Fixed obstacles

`createObstacleMask` bins circular footprints once in field-local XZ. Spread the resulting callbacks into a sown field. The same helper is available from `weedsjs/geometry`.

```js
import { createGrass, createObstacleMask } from 'weedsjs'

const mask = createObstacleMask([{ x: -1, z: 3, radius: 0.42 }], {
  clearance: 0.08, reach: 0.6, cellSize: 1
})
const verge = createGrass({ ...mask, style: 'meadow' })
```

`densityAt` rejects roots inside the disc plus `clearance` (default 0). `heightScaleAt` tapers plants to full size at `reach` from the disc edge (default `clearance`). Allow room for mature leaves and wind. Multiply each callback by any existing host mask. Fixed `roots` remain authored placements. Rebuild the mask and field after moving a static object.

### Close leaf pairs

Use `createCrop({ species: 'tobacco', leafSeparation: true })` for a low camera in a broad-leaved row. This also works for fixed roots, planted beds, wild plants and understory. Each species uses its own neighbors. Grass, cereal profiles, hay, reeds, flower mixes, floating plants and trained hops skip this step.

The nearest two occupied sites guide a sideways curl at the leaf tips. The search runs at layout creation or on entering a different 2.5 m tile. The closest detail tiers add four floats per instance. The effect fades out within 1.4 local meters horizontally and by about 1.46 m of eye height above the root. Actor contact takes priority. Crossings with other leaves remain possible, especially with several neighbors, strong wind or a changing camera distance. The default is off.

## Growth and mowing

The optional sixth argument of `update`, `growBudget`, spreads planting over several frames: `grass.update(camera, seconds, wind, null, false, 1600)`. It limits how many candidate roots tiles beyond 6 m sample per call. Tiles within 6 m always fill at once. The last tile in a call takes at least 200 candidates, so a call can exceed the budget by up to 199. Unfinished tiles draw what they have and continue on the next update, also with a fixed camera. The finished field is the same as without a budget. The default `Infinity` plants everything immediately. Crops ignore this argument.

`setHeight(meters)` changes the nominal mature blade length and updates culling bounds. `setGrowth(progress, cutHeight)` sets the current stage without reseeding or uploading instance data. Stage 0 is the cut, 1 restores the full stand. Both parameters can be scrubbed in either direction. A uniform zero-height cut skips the blades entirely at stage 0. The terrain is still owned by the application.

```js
import { createGrass, createGrassWind } from 'weedsjs'
import { abs, mix, sin, smoothstep } from 'three/tsl'

const grass = createGrass({ style: 'meadow', cutHeight: 0.045 })
scene.add(grass.group)
const wind = createGrassWind(0.6, 0.15)
let cutAt = null

function mow(seconds) {
  cutAt = seconds
}

function draw(seconds, deltaSeconds) {
  // Eight seconds is a preview duration. Any simulation clock can drive it.
  const progress = cutAt === null ? 1 : Math.max(0, Math.min(1, (seconds - cutAt) / 8))
  grass.setGrowth(progress)
  wind.advance(deltaSeconds, 0.85, 0.25)
  grass.update(camera, seconds, wind)
  renderer.render(scene, camera)
}
```

For a local cut, supply a TSL callback that returns one float per tuft. It receives the local XZ position, global growth progress and elapsed seconds as shader nodes. The example below keeps the surrounding meadow mature. Replace the distance function with a host mask or timestamp texture if your project already tracks mowing.

```js
grass.setGrowthNode((xz, progress) => {
  const center = sin(xz.y.mul(0.91).sub(3.43)).mul(0.77)
  const outside = smoothstep(0.57, 0.74, abs(xz.x.sub(center)))
  return mix(progress, 1, outside)
})

// To switch back to whole-field growth later, call grass.setGrowthNode(null).
```

Set the callback when the mask formula changes. Changing the callback swaps the material graph and may compile a shader. Keep the same callback while animating and drive progress or other uniforms instead. A local mask retains the mature mesh budget because the same tile can include both short and tall grass.

A cut is a target length above the soil. Blade tilt, uneven edges and species variation affect visible height. The analytic growth curve varies by plant and blade. Stems appear late. This is a visual approximation with no stored history per plant.

## Shared weather

Pass a number for wind along the preset’s local bearing. A fixed world vector such as `{x: 0.6, z: 0.15}` drives a steady breeze in world XZ. For changing direction or strength, share one `createGrassWind(x, z)` across all plots. Call `wind.advance(deltaSeconds, targetX, targetZ)` once per simulation step before updating any fields. This smooths steering and integrates travel continuously. A moving wind uses two world units per second at strength 1. Set `wind.gusts` between 0 for constant pressure and 1 for full gusts. For replay, start with the same initial wind and inputs. Freeze both elapsed time and the wind step when pausing.

If the host already integrates horizontal air motion, pass `{x, z, offsetX, offsetZ, gusts}`. The two offsets are cumulative travel in world units. The shader handles local bending, lag and flutter. It does not read other weather systems automatically.

Use `windExposureAt(x, z)` to sample a static shelter map during placement. For example, `x => THREE.MathUtils.smoothstep(x, -0.6, 0.6)` shelters the west half of the plot. A value of zero blocks both gusts and tip flutter, while contact still works. Obstacles do not automatically block wind.

## Costs and limits

A vineyard uses two instanced batches for supports and up to nine for the three stock shapes at three distances. The closest tier carries individual berries, leaf serrations and detailed pruning cuts. Farther away, the cluster silhouette replaces individual berries. A full biome updates several layers, each with its own detail tiers. For large areas, apply density masks and use the smallest combination of layers that supplies the silhouettes you need. The lab's comparison renders multiple independent views.

Crops use a moving window of 2.5 m tiles with stable signed row and stalk identities. A regular instance uses 12 floats. A field with a cultivation pattern adds four floats for a bend vector and local maturity. The CPU samples this pattern when planting a tile. When the view changes, the CPU culls tiles and gathers visible plants into reusable GPU buffers by shape and detail level. On dense tiles, each plant only needs tests against frustum planes that could still clip it. With a fixed camera and height, wind and surface controls only change uniforms. The first update and large teleports can synchronously populate many rows. Reduce distance, density or quality for constrained devices. Distance is a horizontal radius. Altitude above the stand also reduces the fine detail tier. Beyond 22 m, progressively fewer broad silhouettes fill the far field. A closer tile appends newly eligible ranks without resampling the retained prefix. A fourth, very close detail tier is reserved for maize kernels and blackberry drupelets. Call `update` for the camera before each view you render.

The **Clumps on / off** button compares the same underlying scatter and seed. A progressive best-candidate pattern is shifted, reflected and jittered per tile. At placement time, two continuous fields gather roots around curved growth centers. Each center can occupy its full cell and has its own bearing, length, width, bend and strength. Nearby tufts share part of its lean. A broad patch reduces the fine pull near its core so that intersecting clumps do not concentrate the same roots twice. Both scales taper smoothly at the outer plot boundary.

Try **Tune → Scatter**. **Patch spacing** controls broad structure in meters. **Clump spacing** controls smaller groups in centimeters. **Clumping** sets how strongly a style uses both. In the API, use meters for both distances. For example, `createGrass({ style: 'meadow', patchSize: 1.8, clumpSize: 0.29 })` groups the same budget more finely. For patch settings, recreate the field after the user finishes editing.

Clumping changes where tufts grow, their local lean, vigor and pigment. The host samples masks and terrain at those final positions. Unmasked root counts stay constant for a given quality and density. Camera distance and masks can change visible counts. Each placement checks up to nine nearby centers per scale. The extra CPU work occurs as tiles fill. There are no additional vertex attributes, textures, draw passes or per-frame clump queries.

Three-meter tiles reuse buffers around the camera. Extending the plot does not allocate the entire plot. Raising the view distance increases the number of resident tiles roughly quadratically. Each reserved tuft takes 64 bytes of instance attributes, or 68 bytes with the optional wind mask. On High, a full meadow tile holds 1,287 tufts and a lawn tile holds twice that. Large plots add a fourth size to the three buffer pools. When both extent and view radius exceed 15 m, far grass uses shared pages of at least 2,048 instances. Nearby tiles keep their own buffers. Their original sample sequence resumes when the camera returns. Generation grows in small batches near the camera. A teleport can require a synchronous refill.

The blade material approximates thin-leaf light transmission and canopy occlusion. It does not simulate multiple scattering or support rectangular area lights. Blade shoulders start at 63% of the base width for meadow, 60% for painterly and 54% for lawn, widening to 85% with distance. Ears catch the strongest grain highlight at their widest point. Tall stems bend less sharply in the wind. Mesh rings collapse before switching from four segments to two and finally one. Lawn starts at two segments on High and Eco. Ultra retains four in the foreground. For a uniform fresh cut, the near tall-grass mesh uses 42 triangles per tuft, including seven basal shoots. The mature mesh uses 56. Both address 70 vertices. The extra shoots fade before the detail switch. The last part of the range blends toward the diffuse response of the ground cover. Leaf-to-leaf intersection and subpixel aliasing remain possible, especially with very fine stems.

### Large fields

Use `extent: 512, distance: 52` for a 1,024 m square with a 52 m moving window. The extent is a half-width. The camera, terrain and all placement functions use the same local meters. Append `&wide` to an individual grass or crop view or to a mixed biome in the lab to try this. The test camera and receiving terrain cover a small part of that virtual plot. The multi-panel comparison and flower strip keep the small plot.

At the default nominal range, short grass in a border or beneath vines ends at 14 m on High and 10 m on Eco. The upper canopy continues past it. Longer explicit ranges above 22 m extend both layers. The first call can take longer than a frame. Prepare a field before revealing it. Test camera travel as well as standing still. A single shared 256 × 256 single-channel mipmapped texture supplies ground variation for biomes, potato and beet fields when their ground color nodes are requested. Dispose of each field when retiring it.

## Lab controls

In the [plant library](https://maxliebscher.github.io/WeedsJS/plants.html?site=hayfield), use the habitat selector or the arrows to switch scenes. **Wide view** pulls back for a stand comparison. **Harvest** picks currants, cuts cabbage heads and clears edible crops. In all twelve [harvest beds](#harvest), tap a plant to harvest or restore it. **Regrow** or **Replant** restores the whole bed. A paused view applies the change immediately. Select **Spring** in the vineyard to reveal the bulbs. The specimen view supports links such as `?species=lavender&lod=stand` and `?species=redCurrant&maturity=65&fruit=0`.

The lab starts with six panels. The collection selector switches between seven sets of six plots, counting the vineyard. Open **Tune → Rows → Pattern** to switch sowing and weather damage. Under **Biomes**, choose **Farmland** for the mixed stands. Choose **Grass** for the three grass presets or **Biomes** for the flower strip and mixed habitats. Select a plant name to fill the viewport, then **Compare all** to return. Use **Tune → Rows** for planting distance and jitter or **Tune → Surface** for weather, maturity and inspection modes. UI values use percentages. **Light study** opens the selected plant and copies all three surface values. With multiple plants visible it starts with the first one.

Try `?crop=barley&view=near`, `?light=cloud&wetness=95&tune=surface` or `?grass`. Drag to look around, use WASD to walk and Shift to run. The camera, wind and sun are shared. Try `?look=0&light=noon&seed=144` to open a single daylight meadow, `?even` to disable clustering or `?pause` to freeze the initial wind. Open **Tune** to change growth, cut height, mature size, scatter and wind. **Mow all** and **Mow strip** select the cut. **Regrow** runs an eight-second cycle. The lab starts at a common 4.5 cm cut for easy comparison. Try `?strip&look=0&view=far&tune=growth` for a mown path or `?shelter&look=0&tune=wind` to test shelter. The field lab caps High and Ultra at 60 FPS and Eco at 30. The selector remembers manual changes. A shared `q=2`, `q=1` or `q=0` overrides that choice for the current page. Ultra doubles the daylight shadow resolution to 2,048 × 2,048 for individual plots. On High, individual daylight views of vineyards, broad-leaf row crops, gardens and thickets reuse a 1,024 × 1,024 shadow map when only wind moves. The shadow silhouette refreshes for camera, planting, light and growth changes. Fine wind motion stays out of that pass. Eco and the comparison skip plant shadow casting. The independent light study caches one shadow map while the sun stays fixed.

[Back to the lab](https://maxliebscher.github.io/WeedsJS/) · [Back to the README](../README.md)
