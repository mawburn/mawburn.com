#!/usr/bin/env node
/**
 * Generates branded Open Graph images as WebP: the home page's sunrise with words above it.
 *
 *   pnpm og-image                 # create images for every post that has none
 *   pnpm og-image <slug>          # (re)create images for one post
 *   pnpm og-image --default       # (re)create public/images/og-sunrise.webp
 *   pnpm og-image --force         # regenerate everything
 *
 * Output matches the blog engine's variants: {slug}.webp (1200x630),
 * {slug}-twitter.webp (1200x600) and {slug}-small.webp (600x315).
 */
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import satori from 'satori'
import sharp from 'sharp'

import { IMAGES_DIR, loadPosts } from './lib/posts.mjs'
import { COLORS, hex, LIGHTS, mix, rgb, SKIES } from './ridges/palette.mjs'

/** Named after its picture: browsers and social sites keep it by name, so a new look needs a new one. */
const DEFAULT_IMAGE = 'og-sunrise'
const WIDTH = 1200
const HEIGHT = 630
/** The drawing is four times as wide as high. Its foot melts into the ground below it. */
const SCENE = WIDTH / 4
const FOOT = HEIGHT - 24

const here = path.dirname(fileURLToPath(import.meta.url))
const fonts = await Promise.all(
  [400, 700].map(async weight => ({
    name: 'National Park',
    weight,
    style: 'normal',
    data: await readFile(path.join(here, 'fonts', `NationalPark-${weight}.woff`)),
  }))
)

/** The home page at sunrise, from the layers drawn by scripts/ridges. */
async function drawScene() {
  const y = height => FOOT - height * SCENE
  const stops = SKIES.gold.flatMap(([height, color], i, all) => {
    const next = all[i + 1]
    if (!next) return [[height, color]]
    return [0, 0.25, 0.5, 0.75].map(t => [height + (next[0] - height) * t, mix(color, next[1], t)])
  })
  const [low, high] = [stops[0][0], stops.at(-1)[0]]
  const glow = ([color, strength]) =>
    [0, 0.25, 0.5, 0.75, 1]
      .map(t => {
        const alpha = strength * Math.cos((t * Math.PI) / 2) ** 2
        return `<stop offset="${t}" stop-color="rgb(${rgb(color)})" stop-opacity="${alpha}"/>`
      })
      .join('')
  const sun = { x: 850, y: y(0.79) }
  const sky = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
    <linearGradient id="sky" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${y(low)}" y2="${y(high)}">
      ${stops.map(([height, color]) => `<stop offset="${(height - low) / (high - low)}" stop-color="${hex(color)}"/>`).join('')}
    </linearGradient>
    <radialGradient id="glow">${glow(LIGHTS.sun)}</radialGradient>
    <rect width="100%" height="100%" fill="url(#sky)"/>
    <ellipse cx="${sun.x}" cy="${sun.y}" rx="380" ry="105" fill="url(#glow)"/>
    <circle cx="${sun.x}" cy="${sun.y}" r="19" fill="${hex(LIGHTS.core[0])}"/>
  </svg>`

  const layer = (name, width) =>
    sharp(path.join(IMAGES_DIR, 'ridges', `${name}.webp`))
      .resize(width)
      .toBuffer()
  const mountain = await layer('helens-right', 340)
  const ridges = await Promise.all([1, 2, 3, 4, 5].map(n => layer(`ridge-${n}-2000`, WIDTH)))
  const ground = { r: 0, g: 0, b: 0, alpha: 1 }
  ;[ground.r, ground.g, ground.b] = rgb(COLORS.ground)

  return sharp(Buffer.from(sky))
    .composite([
      { input: mountain, left: 190, top: Math.round(y(0.7)) - 66 },
      ...ridges.map(input => ({ input, left: 0, top: FOOT - SCENE })),
      {
        input: {
          create: { width: WIDTH, height: HEIGHT - FOOT + 1, channels: 4, background: ground },
        },
        left: 0,
        top: FOOT - 1,
      },
    ])
    .png()
    .toBuffer()
}

const el = (type, style, children) => ({ type, props: { style, children } })

function renderWords({ title, titleSize, line }) {
  const tree = el(
    'div',
    {
      width: WIDTH,
      height: HEIGHT,
      display: 'flex',
      flexDirection: 'column',
      padding: '52px 72px',
      color: hex(COLORS.text),
      fontFamily: 'National Park',
    },
    [
      el(
        'div',
        {
          display: 'flex',
          maxWidth: 1056,
          fontSize: titleSize,
          fontWeight: 700,
          lineHeight: 1.08,
          letterSpacing: titleSize * -0.015,
        },
        title
      ),
      el('div', { display: 'flex', marginTop: 18, fontSize: 36, fontWeight: 700 }, line),
    ]
  )
  return satori(tree, { width: WIDTH, height: HEIGHT, fonts })
}

const scene = await drawScene()
/** Two lines at most, so the words stay on the dark part of the sky. */
const postTitleSize = title => (title.length > 72 ? 46 : title.length > 52 ? 56 : 68)

async function writeVariants(base, words) {
  const png = await sharp(scene)
    .composite([{ input: Buffer.from(words) }])
    .png()
    .toBuffer()
  const out = (name, w, h) =>
    sharp(png)
      .resize(w, h, { fit: 'cover' })
      .webp({ quality: 86 })
      .toFile(path.join(IMAGES_DIR, name))
  await Promise.all([
    out(`${base}.webp`, 1200, 630),
    base === DEFAULT_IMAGE ? null : out(`${base}-twitter.webp`, 1200, 600),
    base === DEFAULT_IMAGE ? null : out(`${base}-small.webp`, 600, 315),
  ])
}

const args = process.argv.slice(2)
const force = args.includes('--force')
const wantDefault = args.includes('--default') || force
const slugs = args.filter(arg => !arg.startsWith('--'))

if (wantDefault || (!slugs.length && !existsSync(path.join(IMAGES_DIR, `${DEFAULT_IMAGE}.webp`)))) {
  await writeVariants(
    DEFAULT_IMAGE,
    await renderWords({
      title: 'Matt Burnett',
      titleSize: 124,
      line: 'Senior software engineer in Portland, Oregon',
    })
  )
  console.log(`created ${DEFAULT_IMAGE}.webp`)
}

const posts = await loadPosts()
for (const post of posts) {
  if (slugs.length && !slugs.includes(post.slug)) continue
  if (args.includes('--default') && !slugs.length && !force) continue
  const target = path.join(IMAGES_DIR, `${post.slug}.webp`)
  const customImage = post.data?.image && post.data.image !== `${post.slug}.webp`
  if (!force && !slugs.length && (existsSync(target) || customImage)) continue

  const date = new Date(post.data.date).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
  await writeVariants(
    post.slug,
    await renderWords({
      title: post.data.title,
      titleSize: postTitleSize(post.data.title),
      line: `Matt Burnett, ${date}`,
    })
  )
  console.log(`created ${post.slug}.webp (+twitter, small)`)
}
