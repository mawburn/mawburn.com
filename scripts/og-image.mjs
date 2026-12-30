#!/usr/bin/env node
/**
 * Generates branded Open Graph images as WebP: the home page's sunrise with words above it.
 *
 *   pnpm og-image                 # create images for every post that has none
 *   pnpm og-image <slug>          # (re)create images for one post
 *   pnpm og-image --default       # (re)create public/images/og-two-mountains.webp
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
import { drawLayers } from './ridges/forest.mjs'
import { lerp } from './ridges/noise.mjs'
import { COLORS, hex, LIGHTS, mix, rgb, SKIES } from './ridges/palette.mjs'

/** Named after its picture: browsers and social sites keep it by name, so a new look needs a new one. */
const DEFAULT_IMAGE = 'og-two-mountains'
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

const times = (a, b) =>
  a.map(row => b[0].map((_, i) => row.reduce((sum, v, j) => sum + v * b[j][i], 0)))

/** The CSS filters sepia, saturate and hue-rotate, in this order, as one color matrix. */
function filters({ sepia, saturate, turn }) {
  const luma = [0.213, 0.715, 0.072]
  const blend = t => [0, 1, 2].map(i => luma.map((v, j) => lerp(v, i === j ? 1 : 0, t)))
  const old = [
    [0.393, 0.769, 0.189],
    [0.349, 0.686, 0.168],
    [0.272, 0.534, 0.131],
  ].map((row, i) => row.map((v, j) => lerp(i === j ? 1 : 0, v, sepia)))
  const angle = (turn * Math.PI) / 180
  const sines = [
    [-0.213, -0.715, 0.928],
    [0.143, 0.14, -0.283],
    [-0.787, 0.715, 0.072],
  ]
  const rotate = blend(Math.cos(angle)).map((row, i) =>
    row.map((v, j) => v + Math.sin(angle) * sines[i][j])
  )
  return times(rotate, times(blend(saturate), old))
}

/** How scene.css warms each layer while the sun is low. The nearest ridge keeps its color. */
const LOW_SUN = {
  mountain: { sepia: 0.5, saturate: 1.7, turn: -24 },
  hills: [
    { sepia: 0.55, saturate: 1.7, turn: -26 },
    { sepia: 0.5, saturate: 1.6, turn: -24 },
    { sepia: 0.4, saturate: 1.4, turn: -18 },
    { sepia: 0.3, saturate: 1.2, turn: -10 },
  ],
}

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

  const layer = async (name, width, light) => {
    const picture = await sharp(path.join(IMAGES_DIR, 'ridges', `${name}.webp`))
      .resize(width)
      .toBuffer()
    return light ? sharp(picture).recomb(filters(light)).toBuffer() : picture
  }
  // As wide, as high and as far apart as in scene.css.
  const mountainWidth = Math.round(SCENE * 0.46)
  const mountains = await Promise.all(
    [
      ['st-helens-right', -0.5, 0.7015],
      ['mt-adams-right', 0.5, 0.702],
    ].map(async ([name, side, foot]) => ({
      input: await layer(name, mountainWidth, LOW_SUN.mountain),
      left: Math.round(WIDTH * 0.475 + (side * 3.16 - 0.5) * mountainWidth),
      top: Math.round(y(foot) - (mountainWidth * 264) / 1360),
    }))
  )
  // The trees that sway on the page are not in the pictures of their ridges but on sheets.
  const scale = WIDTH / 2560
  const drawings = drawLayers()
  const standTrees = async n => {
    const wind = drawings[`hill-${n}`].wind
    if (!wind) return []
    const width = Math.round(wind.width * scale)
    const trees = await layer(`hill-${n}-wind`, width, LOW_SUN.hills[n - 1])
    const { height } = await sharp(trees).metadata()
    return Promise.all(
      wind.sprites.map(async ({ x, y, w, h, ax, ay }) => {
        const left = Math.round(ax * scale)
        const top = Math.round(ay * scale)
        return {
          input: await sharp(trees)
            .extract({
              left,
              top,
              width: Math.min(Math.round(w * scale), width - left),
              height: Math.min(Math.round(h * scale), height - top),
            })
            .toBuffer(),
          left: Math.round(x * scale),
          top: FOOT - SCENE + Math.round(y * scale),
        }
      })
    )
  }
  const ridges = await Promise.all(
    [1, 2, 3, 4, 5].map(async n => {
      const input = await layer(`hill-${n}-2000`, WIDTH, LOW_SUN.hills[n - 1])
      return [...(await standTrees(n)), { input, left: 0, top: FOOT - SCENE }]
    })
  )
  const ground = { r: 0, g: 0, b: 0, alpha: 1 }
  ;[ground.r, ground.g, ground.b] = rgb(COLORS.ground)

  return sharp(Buffer.from(sky))
    .composite([
      ...mountains,
      ...ridges.flat(),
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
