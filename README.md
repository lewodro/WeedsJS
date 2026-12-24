<h1 align="center">WeedsJS</h1>
<p align="center">Procedural grass, crops, vines, gardens and woodland for <strong>Three.js</strong> · WebGPU &amp; WebGL 2</p>

<p align="center">
  <a href="https://maxliebscher.github.io/WeedsJS/"><img src="docs/media/open-lab.svg" width="328" alt="Launch live demo"></a>
</p>

<p align="center">
  <a href="https://maxliebscher.github.io/WeedsJS/"><img src="docs/media/field-loop.gif" width="100%" alt="Sunflowers and barley in the wind, ripening grapes, autumn leaves, a window box, climbing roses, meadow flowers, a dandelion setting seed, giant ferns on a root crossing, tomatoes and a cutaway of a root bed, a water lily opening and a ball rolling through grass"></a>
</p>

<p align="center">
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html">Plant library</a> ·
  <a href="https://maxliebscher.github.io/WeedsJS/contact.html">Contact lab</a> ·
  <a href="https://maxliebscher.github.io/WeedsJS/climbers.html">Climber lab</a> ·
  <a href="https://maxliebscher.github.io/WeedsJS/moss.html">Moss lab</a> ·
  <a href="#central-european-fields">Fields</a> ·
  <a href="#harvest">Harvest</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="docs/API.md">API guide</a> ·
  <a href="https://maxliebscher.github.io/WeedsJS/example.html">Light study</a> ·
  <a href="LICENSE">MIT license</a>
</p>

WeedsJS grows plants from a seed and a few functions that describe your terrain. It generates plant geometry and material maps in JavaScript. The geometry API works in a browser, a worker or Node.js. Your scene supplies the light, shadows, fog and wind. Nearby plants show individual kernels, petals and berries. Distant fields use simpler shapes and reuse instance buffers as you move.

## Plant library

**189 catalog entries · 42 biomes · 32 interactive habitats**

### Central European fields

<p align="center">
  <a href="https://maxliebscher.github.io/WeedsJS/?biome=medieval&amp;light=noon"><img src="docs/media/ancient-field.webp" width="32%" alt="Spelt and emmer bending above poppies and corncockles"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/?biome=palatinate&amp;light=noon"><img src="docs/media/palatinate.webp" width="32%" alt="A vineyard, flowering tobacco, a wildflower border and wheat"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/?crop=hops&amp;light=noon&amp;view=near&amp;maturity=88"><img src="docs/media/hop-cones.webp" width="32%" alt="Green hop cones on a climbing bine"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=saxonGarden"><img src="docs/media/saxon-garden.webp" width="32%" alt="Red orache, leeks, cabbages and root vegetables in three rows"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=heritageRoots&amp;view=skirret"><img src="docs/media/skirret.webp" width="32%" alt="A cutaway shows clusters of tapered skirret roots"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=brassicas"><img src="docs/media/brassicas.webp" width="32%" alt="Red and Savoy cabbage heads surrounded by spreading leaves"></a>
</p>

Walk between vines, flowering tobacco and wheat in the [Palatinate](https://maxliebscher.github.io/WeedsJS/?biome=palatinate&light=noon). In [Swabian lentils](https://maxliebscher.github.io/WeedsJS/?biome=albLentils&light=noon), oats rise above the low canopy. In the [Saxon kitchen garden](https://maxliebscher.github.io/WeedsJS/plants.html?site=saxonGarden), pull a skirret root or cut garden orache and watch the shoots return.

Compare [six grains](https://maxliebscher.github.io/WeedsJS/?crops=3&light=noon) or [pulses](https://maxliebscher.github.io/WeedsJS/?crops=4&light=noon) side by side. **Tune → Rows → Pattern** adds [wheel tracks](https://maxliebscher.github.io/WeedsJS/?crop=wheat&view=far&cultivation=tramlines&light=noon), broadcast sowing, uneven ripening or [storm damage](https://maxliebscher.github.io/WeedsJS/?crop=barley&view=far&cultivation=storm&light=noon). After harvest, explore the [stubble and straw](https://maxliebscher.github.io/WeedsJS/?biome=aftermath&light=sunset).

Use [`createMixedField`](docs/API.md#mixed-fields) to plant several crops on one grid. Each planting point belongs to one species, even when the camera moves or the detail level changes. For [hop yards](docs/API.md#hops), the posts, wires and strings share one instanced draw.

### Harvest

<p align="center">
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=vegetables"><img src="docs/media/summer-tomatoes.webp" width="32%" alt="A truss of tomatoes ripening above a bed of bell peppers"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=fruitGarden"><img src="docs/media/strawberries.webp" width="32%" alt="Low strawberries with toothed leaves and runners"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=fruitGarden&amp;view=figs"><img src="docs/media/figs.webp" width="32%" alt="Two green-necked purple figs hanging from a branch"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=rootBed&amp;view=taproots"><img src="docs/media/root-vegetables.webp" width="32%" alt="A cutaway reveals orange carrots and red beetroot below the crowns"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=vegetables&amp;view=greens"><img src="docs/media/cabbages.webp" width="32%" alt="A pale green cabbage head among the outer leaves"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=vegetables&amp;view=climbing"><img src="docs/media/climbing-crops.webp" width="32%" alt="Bean pods and striped cucumbers climbing adjacent poles"></a>
</p>

Pick one plant in the [vegetable garden](https://maxliebscher.github.io/WeedsJS/plants.html?site=vegetables) or [fruit garden](https://maxliebscher.github.io/WeedsJS/plants.html?site=fruitGarden). Tap it again to restore it. **Harvest** takes the whole crop. Watch the fruit return with **Regrow**. Cut a cabbage and its outer leaves stay in place. In the [root bed](https://maxliebscher.github.io/WeedsJS/plants.html?site=rootBed), lift a beet or follow a stolon to a [potato](https://maxliebscher.github.io/WeedsJS/plants.html?site=rootBed&view=tubers).

All twelve beds share a [planting plan and harvest API](docs/API.md#harvest). Use `getBedPlan` to place the same rows in another renderer. A single [surface map](docs/API.md#garden-surface-maps) packs leaf veins and fruit skin detail. Underground meshes and their skin map are opt-in. The lab cuts away the soil so you can inspect them.

### Primeval woodland

<p align="center">
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=primeval"><img src="docs/media/root-trail.webp" width="49%" alt="Natural scale. A path passes between ostrich ferns and butterbur below an arch of roots."></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=primeval&amp;scale=monumental"><img src="docs/media/monumental.webp" width="49%" alt="Monumental scale. Taller crowns frame the same path from the same eye height."></a>
</p>

View the [forest trail](https://maxliebscher.github.io/WeedsJS/plants.html?site=primeval) at a 1.62 m eye height. Switch **Natural → Monumental** to enlarge the foreground plants while the camera and roots stay put. Look down from the [root ridge](https://maxliebscher.github.io/WeedsJS/plants.html?site=primeval&view=ridge) or look up through the [leaf canopy](https://maxliebscher.github.io/WeedsJS/plants.html?site=primeval&view=canopy&scale=monumental).

Ostrich fern, royal fern and bracken form the tall layer. Butterbur catches the light on broad, folded leaves. Great horsetail grows in damp groups, and hart’s-tongue fern fills low ledges. [Plant a winding path or place individual crowns on a mesh](docs/API.md#primeval-woodland).

### Meadows and gardens

[![Great burnet, knapweed, red clover and oxeye daisies in the hay meadow](docs/media/hayfield.webp)](https://maxliebscher.github.io/WeedsJS/plants.html?site=hayfield)

Mow the [hay meadow](https://maxliebscher.github.io/WeedsJS/plants.html?site=hayfield) and follow a red clover crown through regrowth. Switch the [vineyard](https://maxliebscher.github.io/WeedsJS/plants.html?site=vineFloor) from spring to summer to see the bulbs disappear. Inspect a [grapevine tied to a single stake](https://maxliebscher.github.io/WeedsJS/plants.html?species=stakeVine), the form of a hillside vineyard without wires. Pick the [redcurrants](https://maxliebscher.github.io/WeedsJS/plants.html?species=redCurrant&maturity=65), then switch to winter to inspect the bare canes.

<p align="center">
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=vineFloor"><img src="docs/media/vine-floor.webp" width="32%" alt="Grape hyacinths in the grass between vine rows"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=windowBox"><img src="docs/media/window-box.webp" width="32%" alt="Pink and red pelargoniums spilling over a window box with orange nasturtiums"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=cottage"><img src="docs/media/cottage.webp" width="32%" alt="A bed of lavender, marigolds, dahlias and roses"></a>
  <br>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=springWood"><img src="docs/media/spring-wood.webp" width="32%" alt="Wild garlic, wood anemones and tightly rolled fern shoots"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=backwater"><img src="docs/media/backwater.webp" width="32%" alt="Meadowsweet and purple loosestrife above islands of duckweed"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=winterEdge&amp;light=sunset"><img src="docs/media/winter-edge.webp" width="32%" alt="Dry teasel and thistle heads above broken grass stems"></a>
</p>

Open a scene and choose **Wide view** to see how individual plants give way to distant stands.

### Formal gardens

<p align="center">
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?species=boxHedge&amp;shape=ball"><img src="docs/media/topiary.webp" width="32%" alt="A round box topiary inside a clipped hedge with rounded corners"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=formal&amp;view=gate"><img src="docs/media/climbing-rose.webp" width="32%" alt="Pale pink climbing roses opening along the arch"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=formal"><img src="docs/media/formal-garden.webp" width="32%" alt="A rose arch in a yew hedge between two closed box borders"></a>
</p>

Explore the [rose arch](https://maxliebscher.github.io/WeedsJS/plants.html?site=formal), then switch to [Overhead](https://maxliebscher.github.io/WeedsJS/plants.html?site=formal&view=above) to see how the hedges meet at each corner. The garden reports triangles, plant draws and active buffer size for every detail level. Try [a red rose](https://maxliebscher.github.io/WeedsJS/plants.html?site=formal&view=gate&bloom=red) or [a clipped yew cone](https://maxliebscher.github.io/WeedsJS/plants.html?species=yewHedge&shape=cone).

Build [a hedge from a path](docs/API.md#clipped-hedges-and-topiary) and keep [the arch clear](docs/API.md#climbing-roses) as the leaves move. Both work in the field renderer and the CPU geometry package.

### Lagoon meadow and reef garden

<a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=lagoon"><img src="docs/media/lagoon.webp" width="49%" alt="A sand channel winds between ribbon grass, red and blue algae and amber fans"></a> <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=reef"><img src="docs/media/reef.webp" width="49%" alt="Violet coral weed and overlapping reef roses flank the sunlit sand"></a>

Follow the [sand channel](https://maxliebscher.github.io/WeedsJS/plants.html?site=lagoon) and turn up **Current** to watch the tips trail the lower blades. Inspect a [golden fan](https://maxliebscher.github.io/WeedsJS/plants.html?site=lagoon&species=scrollAlga) or a [branching red alga](https://maxliebscher.github.io/WeedsJS/plants.html?site=lagoon&species=redOgo) up close. The six meadow forms range from 20 to 36 triangles per clump at the coarsest level.

The [reef garden](https://maxliebscher.github.io/WeedsJS/plants.html?site=reef) mixes four of those algae with overlapping [reef roses](https://maxliebscher.github.io/WeedsJS/plants.html?site=reef&species=reefRose) and branching [coral weed](https://maxliebscher.github.io/WeedsJS/plants.html?site=reef&species=coralWeed). Both have four detail levels. Their distant silhouettes use 40 and 42 triangles per clump. Use [`getLagoonPlan`](docs/API.md#submerged-meadows) to plant your own bed from a height function, water level and current.

For a shallow reef, try [cushion sponge](https://maxliebscher.github.io/WeedsJS/plants.html?site=reef&species=cushionSponge) on the shelf and [antler alga](https://maxliebscher.github.io/WeedsJS/plants.html?site=reef&species=antlerAlga) in deeper water. They use 36 and 40 triangles per clump at stand detail. [WateryJS](https://maxliebscher.github.io/WateryJS/?study=swash&view=reef) shows how the same planting sites can change with water depth.

### Coral garden

[![Knobby sea star and pineapple sea cucumber between the coral shelves](docs/media/coral-garden.webp)](https://maxliebscher.github.io/WeedsJS/plants.html?site=coralGarden)

Follow the sand channel through the [coral garden](https://maxliebscher.github.io/WeedsJS/plants.html?site=coralGarden). Turn up **Current** to move the anemones and sea fans. The hard corals stay fixed. Click any name below the scene to inspect a specimen, or [swim through the same collection in WateryJS](https://maxliebscher.github.io/WateryJS/?study=lagoon&view=garden).

[![Six reef animals in macro detail](docs/media/reef-animals.webp)](docs/API.md#coral-garden)

The [six new forms and the cushion sponge](docs/API.md#coral-garden) are animals. They use the same placement and geometry interfaces as seagrass. Choose **Macro** for a close look at the [sea star](https://maxliebscher.github.io/WeedsJS/plants.html?site=coralGarden&species=seaStar), [brain coral](https://maxliebscher.github.io/WeedsJS/plants.html?site=coralGarden&species=brainCoral) or [sea anemone](https://maxliebscher.github.io/WeedsJS/plants.html?site=coralGarden&species=seaAnemone). The seven stand meshes use 36–48 triangles each. Compare the same camera in [Ultra](https://maxliebscher.github.io/WeedsJS/plants.html?site=coralGarden&q=2&pause) and [High](https://maxliebscher.github.io/WeedsJS/plants.html?site=coralGarden&q=1&pause).

### Ponds and shallow water

<p align="center">
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=pond"><img src="docs/media/pond.webp" width="49%" alt="White water lilies, yellow pond-lilies and tiny white water crowfoot flowers"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=shallows"><img src="docs/media/shallows.webp" width="49%" alt="Pink flowering rush, white arrowhead flowers and golden marsh marigolds at the bank"></a>
</p>

Move **Maturity** from bud to bloom on the [pond](https://maxliebscher.github.io/WeedsJS/plants.html?site=pond&maturity=12). Follow the same bank into the [shallows](https://maxliebscher.github.io/WeedsJS/plants.html?site=shallows). Your [water level, depth and current](docs/API.md#ponds-and-shallow-water) determine where plants take root and which parts of the surface stay open.

### Pastures, walls and field margins

<p align="center">
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=pasture"><img src="docs/media/pasture.webp" width="32%" alt="Clover, daisies and dandelions in a short pasture"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=path"><img src="docs/media/edge.webp" width="32%" alt="Broadleaf plantain along a worn path"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=gateway"><img src="docs/media/gateway.webp" width="32%" alt="Climbers and joint plants around an arched gate"></a>
  <br>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=verge"><img src="docs/media/verge.webp" width="32%" alt="Yellow mullein and blue chicory above the verge"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=woodland"><img src="docs/media/woodland.webp" width="32%" alt="A stand of unfolding woodland ferns"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/plants.html?site=wetland"><img src="docs/media/wetland.webp" width="32%" alt="Sedges, rushes, cattails and yellow flag iris along the water"></a>
</p>

Select a plant name in any habitat to inspect its geometry. At the [old gateway](https://maxliebscher.github.io/WeedsJS/plants.html?site=gateway), use **Edit vine** to train the grapevine over the arch.

### Climbers

<p align="center">
  <a href="https://maxliebscher.github.io/WeedsJS/climbers.html?site=wall&amp;species=ivy&amp;view=detail"><img src="docs/media/ivy.webp" width="32%" alt="English ivy crossing a limestone wall cap"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/climbers.html?site=window&amp;species=bostonIvy&amp;season=autumn&amp;spread=90"><img src="docs/media/boston-ivy.webp" width="32%" alt="Autumn Boston ivy growing around a round window"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/climbers.html?site=pole&amp;species=honeysuckle&amp;view=detail&amp;spread=68"><img src="docs/media/honeysuckle.webp" width="32%" alt="Honeysuckle winding around a post with cream and pink trumpets"></a>
</p>

In the [Climber lab](https://maxliebscher.github.io/WeedsJS/climbers.html), replay growth from ground level over a wall, try a corner or a post and vary the spread and density. Compare English ivy, Boston ivy, Virginia creeper, honeysuckle, traveller’s joy and the house grapevine. [Use the same guides](docs/API.md#climbing-over-a-support) in a scene or a geometry worker.

### Moss and lichens

<p align="center">
  <a href="https://maxliebscher.github.io/WeedsJS/moss.html?site=stone&amp;view=detail"><img src="docs/media/moss-stone.webp" width="32%" alt="Feather moss, pale lichen branches and a golden crust on broken stone"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/moss.html?site=root"><img src="docs/media/moss-root.webp" width="32%" alt="Moss following the ridges of a weathered root"></a>
  <a href="https://maxliebscher.github.io/WeedsJS/moss.html?site=wall"><img src="docs/media/moss-wall.webp" width="32%" alt="Colonies spreading through recessed masonry joints"></a>
</p>

In the [Moss lab](https://maxliebscher.github.io/WeedsJS/moss.html), clear the stone, paint a patch and press **Grow**. Try **Wear** to flatten a trail or **Scrape** to expose the stone. Turn down moisture to see where the colony survives. **Open GLB** accepts a local static model and **Copy JS** replays the edits on that model in your scene.

The [surface API](docs/API.md#moss-and-lichens) adds cushion, feather and star moss, silver and golden crusts, and branching reindeer lichen. Growth follows connected triangles across UV seams. The middle and far tiers each draw the surface in one pass. Only the close view adds individual shoots.

### Individual plants and patches

In [**Specimens**](https://maxliebscher.github.io/WeedsJS/plants.html?species=dandelion&maturity=96), inspect all 189 catalog entries, switch detail levels, compare seeded variants or view the wireframe. **Copy JS** gives you the current geometry call. Static specimens stop rendering when idle.

All catalog entries and the six moss and lichen presets have a [scientific name](docs/API.md#scientific-names). Read `plantCatalog.ivy.scientificName` or look up any of the 195 IDs in `plantTaxa`. The `nameScope` field distinguishes species, broader groups and references for stylized forms.

```js
import { createPlantGeometry, getPlantData, createStandGeometry, plantCatalog } from 'weedsjs/geometry'

const rosette = createPlantGeometry('dandelion', { growth: 0, cutHeight: 0.022 })
const seedHead = getPlantData('dandelion', { lod: 'near', maturity: 0.96 })
console.log(plantCatalog.dandelion.lods, seedHead.index.length / 3)

const lavender = createStandGeometry('lavender', {
  roots: Array.from({ length: 12 }, (_, i) => ({ x: i * 0.53, z: 0, yaw: i * 2.4 }))
})
```

For uneven ground, [sample height and normal together](docs/API.md#terrain-and-fixed-roots) with `surfaceAt`. Use a [single indexed stand](docs/API.md#distant-stands) per distant patch in a custom renderer, or set `standAt` on an animated wild plant field.

[Seasonal controls](docs/API.md#seasonal-collection) · [Geometry, materials and raw buffers](docs/API.md#individual-plant-geometry) · [Ground cover and mowing](docs/API.md#ground-cover-and-mowing) · [Wall plants](docs/API.md#wall-plants)

## Explore the collection

Open any scene below. Drag to look around, walk with **WASD** and use **Tune** to adjust ripeness, growth or row spacing.

<table>
  <tr>
    <td align="center" width="33%"><a href="https://maxliebscher.github.io/WeedsJS/?view=cob&amp;maturity=96&amp;light=noon"><img src="docs/media/maize.webp" alt="Golden kernels inside a ripening maize husk"><br><strong>Maize</strong></a></td>
    <td align="center" width="33%"><a href="https://maxliebscher.github.io/WeedsJS/?crop=flax&amp;view=near&amp;maturity=47&amp;light=noon"><img src="docs/media/flax.webp" alt="Blue flax flowers over a dense green field"><br><strong>Flax</strong></a></td>
    <td align="center" width="33%"><a href="https://maxliebscher.github.io/WeedsJS/?crop=vineyard&amp;training=lyre&amp;view=far&amp;light=noon&amp;wide"><img src="docs/media/vineyard.webp" alt="Two open curtains of vines above a tilled vineyard alley"><br><strong>Vineyard</strong></a></td>
  </tr>
  <tr>
    <td align="center" width="33%"><a href="https://maxliebscher.github.io/WeedsJS/?margin&amp;light=noon&amp;view=near"><img src="docs/media/wildflowers.webp" alt="Red poppies and cornflowers at the edge of a field"><br><strong>Flower strip</strong></a></td>
    <td align="center" width="33%"><a href="https://maxliebscher.github.io/WeedsJS/?biome=thicket&amp;view=near&amp;maturity=88&amp;light=noon"><img src="docs/media/blackberries.webp" alt="Red and purple fruit on a bramble cane"><br><strong>Blackberries</strong></a></td>
    <td align="center" width="33%"><a href="https://maxliebscher.github.io/WeedsJS/?biome=reeds&amp;view=near&amp;light=sunset"><img src="docs/media/reeds.webp" alt="Reed plumes catching the evening light"><br><strong>Reed bed</strong></a></td>
  </tr>
</table>

- **41 field profiles** · Explore cereals, pulses, roots, oilseeds, dye plants, cover crops and stubble. In the [maize close-up](https://maxliebscher.github.io/WeedsJS/?view=cob&maturity=65&tune=surface), raise **Maturity** to open the husk.
- **3 vine forms** · Compare a [single arch](https://maxliebscher.github.io/WeedsJS/?crop=vineyard&view=training&training=arch&growth=24&light=noon), an [in-row double arch](https://maxliebscher.github.io/WeedsJS/?crop=vineyard&view=training&training=y&growth=24&light=noon) and a [transverse lyre](https://maxliebscher.github.io/WeedsJS/?crop=vineyard&view=training&training=lyre&growth=24&light=noon). Alternate tilled and grassy alleys between rows.
- **42 biomes and a flower strip** · Follow a moisture gradient from [meadow to reeds](https://maxliebscher.github.io/WeedsJS/?biome=floodplain&light=noon), cut [wheel tracks](https://maxliebscher.github.io/WeedsJS/?biome=tracks&wide) through grass or mix [hollyhocks and sage](https://maxliebscher.github.io/WeedsJS/?biome=garden&layout=edge&view=far) along a garden edge. Switch a [blackberry to winter](https://maxliebscher.github.io/WeedsJS/plants.html?species=bramble&seed=722&season=winter&maturity=100&lod=near) to see how its bare canes curve at different detail levels.

## Grass in motion

[![Wild meadow, painterly grass and clipped lawn in the same daylight](docs/media/grass.webp)](https://maxliebscher.github.io/WeedsJS/?grass&light=noon)

Compare [Wild Meadow, Painterly and Lawn](https://maxliebscher.github.io/WeedsJS/?grass&light=noon) in the same wind. Switch clumping off to see how patches form. [Mow a strip](https://maxliebscher.github.io/WeedsJS/?strip&look=0&view=far&tune=growth) and press **Regrow** to watch the cut recover. In a game, share a moving [contact controller](docs/API.md#plant-contact) across fields.

Earlier loops · [Fields and vineyards](https://raw.githubusercontent.com/maxliebscher/WeedsJS/538864c34746df720b21ff773b566e55bbe3af21/docs/media/field-loop.gif) · [Wild plants](https://raw.githubusercontent.com/maxliebscher/WeedsJS/5c34b7bf8db015abe195578842bc20dd0d61504c/docs/media/field-loop.gif) · [Seasons and ponds](https://raw.githubusercontent.com/maxliebscher/WeedsJS/d40ddaefdb1b8bb441c15f69464d3d7b088149a0/docs/media/field-loop.gif) · [Formal gardens](https://raw.githubusercontent.com/maxliebscher/WeedsJS/6abe8ba78da4c17e71bfe03779187a2cdeae89f4/docs/media/field-loop.gif) · [Primeval woodland](https://raw.githubusercontent.com/maxliebscher/WeedsJS/704aac7d9fa04771bf28b0c0fba6de7f88a00934/docs/media/field-loop.gif) · [First harvest](https://raw.githubusercontent.com/maxliebscher/WeedsJS/24f3136e7ec26aeda6a10430afa7da042ab62f37/docs/media/field-loop.gif)

## Walking through a field

[![The same maize row with point contact and a swept capsule, above an X-ray of the leaves inside each body](docs/media/contact.webp)](https://maxliebscher.github.io/WeedsJS/contact.html?plant=maize)

In the [contact lab](https://maxliebscher.github.io/WeedsJS/contact.html), pause and drag a walker through maize. Switch on **X-ray** to see where leaves enter the body. Try [two walkers on a slope](https://maxliebscher.github.io/WeedsJS/contact.html?motion=slope) or [a close pair of tobacco plants](https://maxliebscher.github.io/WeedsJS/contact.html?motion=leaves&plant=tobacco).

The [contact API](docs/API.md#plant-contact) supports up to four nearby bodies, static obstacles and optional leaf spacing for close shots. Each feature is opt-in. On spherical terrain, give each walker its own [world-space `up` axis](docs/API.md#moving-bodies).

## Quick start

Install WeedsJS from the main branch with Three.js r187. To pin a revision, replace `main` in the URL with a commit SHA.

```sh
npm install three@0.187.0 https://github.com/maxliebscher/WeedsJS/archive/main.tar.gz
```

Add a patch to a lit scene with a ground plane at `y = 0`. Use `WebGPURenderer` from `three/webgpu` with antialiasing. Its WebGL 2 fallback runs the same TSL materials. For the classic `WebGLRenderer`, use the standalone [geometry API](docs/API.md#individual-plant-geometry) and supply your own material.

```js
import { createGrass } from 'weedsjs'

const meadow = createGrass({ style: 'meadow', extent: 6, seed: 144 })
scene.add(meadow.group)

// In your render loop, pass elapsed seconds and wind strength.
function draw(seconds) {
  meadow.update(camera, seconds, 0.6)
  renderer.render(scene, camera)
}

// When you remove the patch, call meadow.dispose().
```

`extent` is the half-width in meters. This patch covers 12 × 12 m. If you only have heights, pass `heightAt(x, z)`. Use `surfaceAt` when your terrain also supplies normals. See the [API guide](docs/API.md) for placement masks, shared wind, contact and [large fields](docs/API.md#large-fields), or open the [light study source](lab/example.js) for a complete scene.

## Run the lab locally

Use Node.js 24 and npm.

```sh
git clone https://github.com/maxliebscher/WeedsJS.git
cd WeedsJS
npm ci
npm run dev
```

Open the URL Vite prints. The comparison lives at `/`, the plant library at `/plants.html`, the contact lab at `/contact.html`, the climber lab at `/climbers.html`, the moss lab at `/moss.html` and the light study at `/example.html`.

All six labs have a **Quality** selector. Hardware WebGPU starts on **Ultra** and WebGL 2 starts on **High**. Ultra keeps finer geometry in view for longer and supersamples up to a 4K pixel budget. **Eco** reduces detail and caps animation at 30 FPS. High and Ultra cap it at 60 FPS, with 30 FPS for the moss and climber studies.

The labs remember your selection on this device. Use `?q=2` for Ultra, `?q=1` for High or `?q=0` for Eco in a shared link. Add `?gl` to try WebGL 2. Library defaults stay on High.

| Command | Result |
| --- | --- |
| `npm test` | Tests placement, growth, weather, detail levels and buffer reuse. |
| `npm run build` | Writes six standalone pages to `dist/`. Keep them together for offline navigation. |
| `npm run check` | Exercises both backends in Chrome after building. Requires WebGPU. |
| `npm run check:contacts` | Checks body penetration, leaf spacing and a field walk on both backends. |
| `npm run check:climbers` | Checks four supports, growth, replay, seasonal changes, copying a setup and mobile layout on both backends. |
| `npm run check:moss` | Tests brush strokes, wear, growth, touch, detail levels and GLB recipe replay on both backends. |
| `npm run check:plants` | Tests all 189 entries, 32 habitats, woodland scale, garden detail levels, seasons, harvest, wall editing, regrowth and mobile layout on both backends. |
| `npm run motion` | Samples brightness changes in moving grass after building. Add `-- --crops=3` for the third field comparison or `-- --crops=1 --wet` for wet crops. Requires Chrome with WebGPU. |

Browser checks compare images in memory. Set `WEEDSJS_CAPTURE=1` in your environment to also keep the named screenshots under `test-results/`.

## License

[MIT](LICENSE) · [Three.js](https://github.com/mrdoob/three.js) is a peer dependency.
