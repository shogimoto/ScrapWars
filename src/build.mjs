import fs from 'node:fs'
import { build } from 'esbuild'
let ref = (p) => fs.readFileSync(p, 'base64')
const drive = (
  await build({
    entryPoints: ['drive-processor.js'],
    bundle: true,
    minify: true,
    write: false,
    format: 'iife',
    legalComments: 'none',
  })
).outputFiles[0].text
const js = (
  await build({
    entryPoints: ['main.js'],
    define: { __DRIVE_WORKLET__: JSON.stringify(drive) },
    bundle: true,
    minify: true,
    write: false,
    legalComments: 'inline',
  })
).outputFiles[0].text
const fonts = [
  ['barlow-condensed', 800, 'normal'],
  ['barlow-condensed', 800, 'italic'],
  ['barlow', 600, 'normal'],
  ['barlow', 800, 'normal'],
  ['black-ops-one', 400, 'normal'],
]
  .map(
    ([f, w, s]) =>
      '@font-face{font-family:' +
      f +
      ';font-weight:' +
      w +
      ';font-style:' +
      s +
      ';src:url(data:font/woff2;base64,' +
      ref('node_modules/@fontsource/' + f + '/files/' + f + '-latin-' + w + '-' + s + '.woff2') +
      ') format("woff2")}',
  )
  .join('')
const licenses = ['three', '@fontsource/barlow', '@fontsource/barlow-condensed', '@fontsource/black-ops-one']
  .map((f) => fs.readFileSync('node_modules/' + f + '/LICENSE', 'utf8'))
  .join('\n')
fs.mkdirSync('../output', { recursive: true })
fs.writeFileSync(
  '../output/Scrap-Wars.html',
  fs
    .readFileSync('game.html', 'utf8')
    .replace('FONTS', () => fonts)
    .replace('RUSTCARD', () => ref('rust.jpg'))
    .replace('VULKANCARD', () => ref('vulkan.jpg'))
    .replace('DELTACARD', () => ref('delta.jpg'))
    .replace('FROSTCARD', () => ref('frostwerk.jpg'))
    .replaceAll('BOLTIMAGE', () => ref('bolt.jpg'))
    .replace('/*SCRIPT*/', () => js.replaceAll('</script', '<\\/script')) +
    '<!--' +
    licenses +
    '-->',
)
