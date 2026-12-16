import { generated } from './maps.js'
import { marshes as fixedMarshes, depth } from './delta.js'
import { W, H, rng, surfaceAt, scenery } from './sim.js'
import * as T from 'three'
const marshes = generated?.marshes ?? fixedMarshes

// One continuous signed depth field avoids interior banks where two pools meet.
export function paintWetlands(c, im, res) {
  const mask = new Float32Array(im.width * im.height).fill(-1)
  const rand = rng(52947)
  for (const p of marshes) {
    const R = Math.max(p.w, p.d) * 1.25 + 1
    for (
      let i = Math.max(0, Math.floor((p.x + W - R) * res));
      i < Math.min(im.width, (p.x + W + R) * res);
      i++
    ) {
      for (
        let j = Math.max(0, Math.floor((p.z + H - R) * res));
        j < Math.min(im.height, (p.z + H + R) * res);
        j++
      ) {
        const d = depth(p, i / res - W, j / res - H)
        const n = j * im.width + i
        if (d > mask[n]) mask[n] = d
      }
    }
  }
  const pixels = im.data
  for (let n = 0; n < mask.length; n++) {
    const d = mask[n]
    if (d < -0.19) continue
    const x = (n % im.width) / res,
      z = Math.floor(n / im.width) / res
    const fringe = 0.03 * (Math.sin(z * 3.1 + x * 1.6) + Math.cos(x * 6 - z * 3.9))
    const wave = Math.sin(z * 4.9 + 0.9 * Math.sin(x * 1.4 + z * 0.84) + x * 0.6)
    const glint = Math.max(0, wave) ** 7 * Math.max(0, Math.sin(0.73 * x + z * 2)) ** 3
    const f = d + fringe
    const shade =
      (rand() - 0.5) * 12 + 3 * Math.sin(x * 2 + z) + 4 * Math.cos(x * 0.94 - z * 3.1) + glint * 37
    const col =
      f < -0.06
        ? [92, 106, 38]
        : f < 0.04
          ? [105, 86, 42]
          : f < 0.13
            ? [152, 150, 62]
            : f < 0.28
              ? [106, 144, 63]
              : f < 0.5
                ? [70, 135, 80]
                : f < 0.8
                  ? [44, 117, 91]
                  : [35, 96, 81]
    pixels[n * 4] = col[0] + shade
    pixels[n * 4 + 1] = col[1] + shade
    pixels[n * 4 + 2] = col[2] + shade
    pixels[n * 4 + 3] = Math.min(246, Math.max(0, (d + 0.19) * 1240))
  }
  c.putImageData(im, 0, 0)
  c.save()
  c.scale(res, res)
  c.translate(W, H)
  for (const p of marshes) {
    for (let i = 0; i < 100; i++) {
      const x = p.x + (rand() - 0.5) * p.w * 2,
        z = p.z + (rand() - 0.5) * p.d * 2
      if (depth(p, x, z) < 0.06) continue
      c.fillStyle = rand() < 0.52 ? '#c5ec8e85' : '#113e324d'
      c.beginPath()
      c.ellipse(x, z, 0.13 + rand() ** 3 * 0.72, 0.025 + rand() * 0.05, rand() * 0.47 - 0.22, 0, Math.PI * 2)
      c.fill()
    }
  }
  c.restore()
}

// Share a single material and draw call for reeds, lilies and fallen leaves.
// Positions are chosen from the navigation surface so they never grow on roads.
export function wetlandPlants(sites = null) {
  const rand = rng(56234),
    V = [],
    C = [],
    col = new T.Color(),
    tau = Math.PI * 2
  function triangle(a, b, c, h) {
    if (sites) return
    V.push(...a, ...b, ...c)
    col.setHex(h)
    for (let i = 0; i < 3; i++) C.push(col.r, col.g, col.b)
  }
  function leaf(x, z, a, h, r, w, c) {
    const dx = Math.cos(a),
      dz = Math.sin(a)
    const l = [x + dx * r * 0.4 + dz * w, h * 0.5, z + dz * r * 0.4 - dx * w],
      p = [x + dx * r, h, z + dz * r]
    const b = [x + dx * r * 0.4 - dz * w, h * 0.49, z + dz * r * 0.4 + dx * w],
      m = [x + dx * r * 0.41, h * 0.61, z + dz * r * 0.41]
    for (const [u, v] of [
      [[x, 0.048, z], l],
      [l, p],
      [p, b],
      [b, [x, 0.048, z]],
    ])
      triangle(u, m, v, c)
  }
  function disc(x, z, r, y, h, angle) {
    const pt = (i) => [x + r * Math.cos((i * tau) / 10 + angle), y, z + r * Math.sin((i * tau) / 10 + angle)]
    for (let j = 0; j < 9; j++) triangle([x, y + 0.01, z], pt(j + 1), pt(j), h)
  }
  for (const p of marshes) {
    let fern = 0,
      lilies = 0
    for (let i = 0; i < 160; i++) {
      const x = p.x + (rand() - 0.5) * p.w * 2.3,
        z = p.z + (rand() - 0.5) * p.d * 2.3
      if (surfaceAt(x, z) !== 'swamp') continue
      const d = depth(p, x, z)
      if (d < 0.19 && fern < 15) {
        const h = 0.55 + rand() * 0.96
        if (sites) sites.push(['reed', x, z, h, fern * 2.4])
        for (let l = 0; l < 7; l++)
          leaf(
            x,
            z,
            l * 2.4,
            h * (0.58 + rand() * 0.63),
            rand() * 0.86,
            0.115,
            [0x637b1a, 0xc0c83b, 0x46903a, 0x89b525][l % 4],
          )
        fern++
      } else if (d > 0.32 && lilies < 9) {
        const w = 0.27 + 0.23 * rand()
        if (sites) sites.push([lilies % 4 === 0 ? 'water-lily' : 'lily-pad', x, z, w / 0.42, lilies * 2.4])
        disc(x, z, w, 0.049, 0x174d39, 1)
        disc(x, z, w, 0.072, rand() > 0.5 ? 0x9acf3a : 0x68b946, 1)
        disc(x + w, z + w, w * 0.66, 0.057, 0x7db637, -0.26)
        if (lilies % 4 === 0) {
          for (let l = 0; l < 7; l++)
            leaf(x, z, (l * tau) / 7, 0.32 + rand() * 0.28, 0.285, 0.109, l % 2 ? 0xff6090 : 0xffced7)
          disc(x, z, 0.14, 0.35, 0xffcf4b, 0)
        }
        lilies++
      }
    }
  }
  for (const p of scenery)
    if (p.kind === 'tree') {
      for (let k = 0; k < 2; k++) {
        const a = rand() * tau,
          x = p.x + Math.sin(a) * 1.35,
          z = p.z + Math.cos(a) * 1.35
        if (surfaceAt(x, z) !== 'sand') continue
        if (sites) sites.push(['fern', x, z, 0.88 + 0.17 * Math.sin(a * 7), a])
        for (let l = 0; l < 8; l++)
          leaf(x, z, l * 2.4, 0.42 + rand(), 0.58 + rand() * 0.7, 0.21, [0x0d7243, 0x3f912e, 0x9ecb28][l % 3])
        if (rand() < 0.32) {
          if (sites) sites.push(['heliconia', x, z, 1, a])
          for (let l = 0; l < 4; l++)
            leaf(x, z, l * 1.57, 1.08 + rand() * 0.29, 0.35, 0.15, l % 2 ? 0xff5348 : 0xffb636)
        }
      }
    }
  if (sites) return sites
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(V, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(C, 3))
  geo.computeVertexNormals()
  const mesh = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.82 }),
  )
  mesh.receiveShadow = true
  return mesh
}
