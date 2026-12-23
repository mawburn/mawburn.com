#!/usr/bin/env node
/**
 * Draws the forest picture (home page) and the treeline (every footer) into public/images/ridges/,
 * and writes the sky's gradients to app/scene-light.css.
 *
 *   node scripts/ridges/index.mjs
 *
 * palette.mjs holds every color, forest.mjs the shape of the ridges and trees, mountain.mjs the far
 * mountain, lights.mjs the city, fog.mjs the fog, weather.mjs clouds, rain and snow.
 * It also prints the color tokens to copy into app/app.css after a palette change.
 */
import { mkdir, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { format, resolveConfig } from 'prettier'
import sharp from 'sharp'

import { drawFog, drawGrain } from './fog.mjs'
import { drawLayers } from './forest.mjs'
import { drawLight } from './light.mjs'
import { drawLights } from './lights.mjs'
import { drawMountain } from './mountain.mjs'
import { COLORS, hex } from './palette.mjs'
import { drawWeather } from './weather.mjs'

const outDir = fileURLToPath(new URL('../../public/images/ridges/', import.meta.url))
await mkdir(outDir, { recursive: true })

async function save(image, name, options) {
  const file = path.join(outDir, `${name}.webp`)
  await image.webp({ effort: 6, ...options }).toFile(file)
  console.log(`${name}.webp ${Math.round((await stat(file)).size / 1024)} KB`)
}

for (const [name, { picture, snow }] of Object.entries(drawLayers())) {
  for (const width of [2000, 3840]) {
    const image = sharp(Buffer.from(picture), { density: 144, unlimited: true }).resize(width)
    if (name === 'treeline') {
      // Its upper half is empty.
      const half = width / 8
      image.extract({ left: 0, top: half, width, height: half })
    }
    // Single-color layers are all outline, which stays crisp at a lower alpha quality.
    const alphaQuality = name === 'ridge-5' || name === 'treeline' ? 60 : 90
    await save(image, `${name}-${width}`, { quality: 80, alphaQuality, smartSubsample: true })
  }
  if (!snow) continue
  // A mask, for which scene.css has the color.
  const mask = sharp(Buffer.from(snow), { density: 144, unlimited: true })
  await save(mask.flatten({ background: '#000' }).resize(2000).greyscale(), `${name}-snow`, {
    quality: 35,
  })
}

for (const [name, svg] of Object.entries(drawMountain())) {
  const image = sharp(Buffer.from(svg), { density: 144 }).resize(1000)
  await save(image, name, { quality: 80, alphaQuality: 90, smartSubsample: true })
}
await writeFile(path.join(outDir, 'city-lights.svg'), drawLights())

const raw = ({ data, width, height }) => sharp(data, { raw: { width, height, channels: 4 } })
for (const [name, pixels] of Object.entries(drawFog())) {
  await save(raw(pixels), name, { quality: 70, alphaQuality: 88 })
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
