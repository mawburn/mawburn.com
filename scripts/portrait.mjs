#!/usr/bin/env node
/**
 * Cuts the dark studio backdrop out of the portrait, so the page's own colors can sit behind it.
 * The face and the sweater are left exactly as photographed.
 *
 *   node scripts/portrait.mjs   # public/images/matt-burnett.webp -> matt-burnett-cutout.webp
 */
import { fileURLToPath } from 'node:url'

import sharp from 'sharp'

const image = name => fileURLToPath(new URL(`../public/images/${name}`, import.meta.url))
const SIZE = 320

// The outline of head and shoulders, traced by hand over the photo at twice its size.
const outline =
  'M333 19C376 21 417 48 439 94C455 128 465 160 467 197C480 194 491 201 491 218C489 244 480 268 466 281C464 306 461 330 456 347C470 362 482 382 488 408C500 428 508 440 516 446C560 466 604 484 640 508V640H0V556C36 520 92 492 154 462C158 446 176 412 208 370C204 340 198 312 196 296C184 280 175 250 173 218C174 210 180 210 186 214C184 160 194 112 222 76C250 38 290 17 333 18Z'
const mask = await sharp(
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" width="${SIZE}" height="${SIZE}"><path fill="#fff" d="${outline}"/></svg>`
  )
)
  .blur(0.8)
  .png()
  .toBuffer()

await sharp(image('matt-burnett.webp'))
  .ensureAlpha()
  .composite([{ input: mask, blend: 'dest-in' }])
  .webp({ quality: 90, alphaQuality: 95, effort: 6 })
  .toFile(image('matt-burnett-cutout.webp'))
