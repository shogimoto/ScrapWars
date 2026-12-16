import { wetlandPlants } from '../wetlands.js'
import { delta } from '../delta.js'
import { jungleModels } from '../jungle-mesh.js'
import { caldera, cones, vents } from '../caldera.js'
import { volcanic, jungle, frost, winter, title } from '../maps.js'
import { fleetParts } from '../fleet-mesh.js'
import { writeFileSync } from 'node:fs'
import { paintRoads } from '../road-texture.js'
import { W, H, scenery, rocks, flags, facilities, buildings, bridges, game } from '../sim.js'
const item = ({ x, z, team, t, kind, yaw, s, r }) => ({ x, z, team, t, kind, yaw, s, r })
const coordinates = (arr) => arr.map(item)
// Supply Blender with the same independent RGBA layer as the game. This
// intermediate file is only needed when regenerating the editable scene.
const resolution = 12
const roadLayer = {
  file: (volcanic ? 'vulkan' : jungle ? 'delta' : frost ? 'winter' : 'rust') + '-roads.rgba',
  width: 2 * W * resolution,
  height: 2 * H * resolution,
  resolution,
}
const pixels = new Uint8ClampedArray(roadLayer.width * roadLayer.height * 4)
paintRoads(pixels, resolution)
writeFileSync(new URL(roadLayer.file, import.meta.url), pixels)
writeFileSync(
  new URL(
    volcanic
      ? 'vulkan-layout.json'
      : jungle
        ? 'delta-layout.json'
        : frost
          ? 'winter-layout.json'
          : 'layout.json',
    import.meta.url,
  ),
  JSON.stringify({
    fleetParts,
    title,
    roadLayer,
    ...(volcanic
      ? { caldera, cones: cones(), vents }
      : frost
        ? { winter }
        : jungle
          ? { delta, plants: jungleModels() }
          : {}),
    rocks,
    props: scenery.filter((p) => p.kind !== 'rock'),
    flags: coordinates(flags),
    facilities: coordinates(facilities),
    buildings: buildings.map((b) => ({ ...item(b), level: b.level })),
    crates: coordinates(game.crates),
    wetlands: jungle ? wetlandPlants([]) : [],
    bridges: coordinates(bridges),
    units: coordinates(game.units),
  }),
)
