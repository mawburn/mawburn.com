#!/usr/bin/env node
/**
 * Draws the site icon, a fir in front of the low sun: public/favicon.svg and favicon.ico.
 *
 *   node scripts/favicon.mjs
 */
import { writeFile } from 'node:fs/promises'

import sharp from 'sharp'

import { COLORS, hex, SKIES } from './ridges/palette.mjs'

const sky = SKIES.gold
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><linearGradient id="sun" x2="0" y2="1"><stop stop-color="${hex(sky[3][1])}"/><stop offset="1" stop-color="${hex(sky[0][1])}"/></linearGradient><circle cx="16" cy="16" r="15.5" fill="url(#sun)"/><path fill="${hex(COLORS.ground)}" d="M16 3.5l4.5 7H18.7L23 17H20.7L25.5 24H17.6v1.7q5.4.2 10.1.5A15.5 15.5 0 0 1 4.3 26.2q4.7-.3 10.1-.5V24H6.5L11.3 17H9l4.3-6.5H11.5z"/></svg>
`

const SIZES = [16, 32, 48]
const pictures = await Promise.all(
  SIZES.map(size =>
    sharp(Buffer.from(svg), { density: (72 * size * 4) / 32 })
      .resize(size, size)
      .png()
      .toBuffer()
  )
)

// An .ico is a list of 16-byte entries followed by the PNG files they point at.
const header = Buffer.alloc(6 + 16 * SIZES.length)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(SIZES.length, 4)
let offset = header.length
pictures.forEach((picture, i) => {
  const entry = 6 + 16 * i
  header.writeUInt8(SIZES[i], entry)
  header.writeUInt8(SIZES[i], entry + 1)
  header.writeUInt16LE(1, entry + 4)
  header.writeUInt16LE(32, entry + 6)
  header.writeUInt32LE(picture.length, entry + 8)
  header.writeUInt32LE(offset, entry + 12)
  offset += picture.length
})

const file = name => new URL(`../public/${name}`, import.meta.url)
await writeFile(file('favicon.svg'), svg)
await writeFile(file('favicon.ico'), Buffer.concat([header, ...pictures]))
