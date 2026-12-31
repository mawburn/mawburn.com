#!/usr/bin/env node
/**
 * Draws the forest picture (home page) and the treeline (every footer) into public/images/ridges/,
 * and writes the sky's gradients to app/scene-light.css, and the places of the swaying trees, the
 * skylines of the mountains and the lamps that go on and off to wind-trees.ts, skylines.ts and
 * home-lamps.ts in app/components/scene/.
 *
 *   node scripts/ridges/index.mjs
 *
 * palette.mjs holds every color, view.mjs the real skylines, forest.mjs the hills and trees,
 * wind.mjs the trees that sway, mountain.mjs the far mountains, lights.mjs the city by
 * night, city.mjs the city by day, fog.mjs the fog, clouds.mjs the clouds, weather.mjs rain and snow.
 * path.mjs writes the paths of the files that stay SVG.
 * It also prints the color tokens to copy into app/app.css after a palette change.
 */
import { mkdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { format, resolveConfig } from 'prettier'
import sharp from 'sharp'

import { drawCity } from './city.mjs'
import { drawClouds } from './clouds.mjs'
import { drawFog, drawGrain } from './fog.mjs'
import { drawLayers } from './forest.mjs'
import { drawLight } from './light.mjs'
import { drawLights } from './lights.mjs'
import { drawMountains, drawShapes, drawSkylines } from './mountain.mjs'
import { COLORS, hex } from './palette.mjs'
import { drawWeather } from './weather.mjs'

const outDir = fileURLToPath(new URL('../../public/images/ridges/', import.meta.url))
await mkdir(outDir, { recursive: true })

async function save(image, name, options) {
  const file = path.join(outDir, `${name}.webp`)
  await image.webp({ effort: 6, ...options }).toFile(file)
  console.log(`${name}.webp ${Math.round((await stat(file)).size / 1024)} KB`)
}

/** A mask, for which scene.css has the color. */
async function saveMask(svg, name, width) {
  const mask = sharp(Buffer.from(svg), { density: 144, unlimited: true })
  await save(mask.flatten({ background: '#000' }).resize(width).greyscale(), name, { quality: 35 })
}

const windTrees = {}

for (const [name, { picture, snow, wind }] of Object.entries(drawLayers())) {
  for (const width of [2000, 3840]) {
    const image = sharp(Buffer.from(picture), { density: 144, unlimited: true }).resize(width)
    if (name === 'treeline') {
      // Its upper half is empty.
      const half = width / 8
      image.extract({ left: 0, top: half, width, height: half })
    }
    // Single-color layers are all outline, which stays crisp at a lower alpha quality.
    const alphaQuality = name === 'hill-5' || name === 'treeline' ? 60 : 90
    await save(image, `${name}-${width}`, { quality: 80, alphaQuality, smartSubsample: true })
  }
  if (snow) await saveMask(snow, `${name}-snow`, 2000)
  if (!wind) continue
  // One sheet for all screens, between the two sizes of the layers.
  const trees = sharp(Buffer.from(wind.picture), { density: 144, unlimited: true })
  await save(trees.resize(Math.round(wind.width * 1.15)), `${name}-wind`, {
    quality: 80,
    alphaQuality: 60,
    smartSubsample: true,
  })
  if (wind.snow) await saveMask(wind.snow, `${name}-wind-snow`, Math.round(wind.width * 0.8))
  windTrees[name.replace('hill-', '')] = {
    sheet: [wind.width, wind.height],
    trees: wind.sprites.map(({ x, y, w, h, ax, ay, pivot }) => [x, y, w, h, ax, ay, pivot]),
  }
}

async function saveCode(name, code) {
  const file = fileURLToPath(new URL(`../../app/components/scene/${name}`, import.meta.url))
  await writeFile(file, await format(code, { ...(await resolveConfig(file)), filepath: file }))
}
await saveCode(
  'wind-trees.ts',
  `// Written by scripts/ridges; see wind.mjs.
/** x, y, width and height in the drawing, place on the sheet, height of the foot within. */
type Sprite = [number, number, number, number, number, number, number]
export const WIND_TREES: Record<4 | 5, { sheet: [number, number]; trees: Sprite[] }> = ${JSON.stringify(windTrees)}`
)
await saveCode(
  'skylines.ts',
  `// Written by scripts/ridges; see mountain.mjs.
export const SKYLINES = ${JSON.stringify(drawSkylines())}`
)

for (const [name, svg] of Object.entries(drawMountains())) {
  const image = sharp(Buffer.from(svg), { density: 144 }).resize(800)
  await save(image, name, { quality: 80, alphaQuality: 90, smartSubsample: true })
}
for (const [name, svg] of Object.entries(drawShapes())) {
  await writeFile(path.join(outDir, `${name}.svg`), svg)
}
const { files: lights, homes } = drawLights()
await saveCode(
  'home-lamps.ts',
  `// Written by scripts/ridges; see lights.mjs.
/** In the drawing, by color. */
type Lamp = [x: number, y: number, width: number, strength: number]
export const HOME_LAMPS: Record<'white' | 'warm' | 'sodium', Lamp[]> = ${JSON.stringify(homes)}`
)
for (const [name, svg] of Object.entries({ ...lights, ...drawCity() })) {
  await writeFile(path.join(outDir, name), svg)
}

const raw = ({ data, width, height }) => sharp(data, { raw: { width, height, channels: 4 } })
for (const [name, pixels] of Object.entries(drawFog())) {
  await save(raw(pixels), name, { quality: 70, alphaQuality: 88 })
}
for (const [name, pixels] of Object.entries(drawClouds())) {
  await save(raw(pixels), name, { quality: 60, alphaQuality: 80, smartSubsample: true })
}
for (const [name, pixels] of Object.entries(drawWeather())) {
  await save(raw(pixels), name, { quality: 66, alphaQuality: 80 })
}
await save(raw(drawGrain()), 'grain', { lossless: true })

const lightFile = fileURLToPath(new URL('../../app/scene-light.css', import.meta.url))
const prettierOptions = await resolveConfig(lightFile)
await writeFile(lightFile, await format(drawLight(), { ...prettierOptions, filepath: lightFile }))

console.log('\nColor tokens for app/app.css:')
for (const [name, color] of Object.entries(COLORS)) console.log(`  --color-${name}: ${hex(color)};`)
