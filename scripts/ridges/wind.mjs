/**
 * Lifts the trees that sway in the wind out of a layer and packs them onto one sheet per layer.
 * The page stands each one behind its layer, where the ground and the trees in front of it cover
 * its foot just as they did in the flat picture.
 */
import { HEIGHT, WIDTH } from './view.mjs'

const SHEET = 2048
/** Space between sprites, so that none bleeds into another when the sheet is resized. */
const PAD = 4

function boundsOf(tree) {
  const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity }
  for (const { shape } of tree) {
    const [startX, startY, ...steps] = shape.match(/-?[\d.]+/g).map(Number)
    let x = startX
    let y = startY
    for (let i = 0; i <= steps.length; i += 2) {
      box.left = Math.min(box.left, x)
      box.right = Math.max(box.right, x)
      box.top = Math.min(box.top, y)
      box.bottom = Math.max(box.bottom, y)
      x += steps[i] ?? 0
      y += steps[i + 1] ?? 0
    }
  }
  return box
}

/**
 * Picks the trees of a row that will move, one by one or, where they are small and close, in clumps
 * about `clump` units wide. Those cut by the edge of the drawing stay, as moving would show the cut.
 */
export function loosen(trees, line, { minHeight = 0, clump = 0 }) {
  const groups = new Map()
  const still = []
  trees.forEach((tree, i) => {
    const box = boundsOf(tree)
    if (box.left < 2 || box.right > WIDTH - 2 || box.bottom - box.top < minHeight) {
      still.push(tree)
      return
    }
    // Uneven widths, so that the clumps do not move like a fence.
    const key = clump ? Math.floor((tree.x + 0.3 * clump * Math.sin(tree.x / 47)) / clump) : i
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(tree)
  })

  const sprites = [...groups.values()].map(members => {
    const boxes = members.map(boundsOf)
    const x = Math.floor(Math.min(...boxes.map(b => b.left))) - 2
    const y = Math.floor(Math.min(...boxes.map(b => b.top))) - 2
    const w = Math.ceil(Math.max(...boxes.map(b => b.right))) + 2 - x
    // What is below the ground line is never seen.
    let ground = 0
    for (let at = x; at <= x + w; at += 4) ground = Math.max(ground, line(at))
    const bottom = Math.min(HEIGHT, ground + 4, Math.max(...boxes.map(b => b.bottom)) + 2)
    return {
      trees: members,
      x,
      y,
      w,
      h: Math.ceil(bottom) - y,
      pivot: Math.round(line(x + w / 2)) - y,
    }
  })
  return { sprites, loose: new Set(trees.filter(tree => !still.includes(tree))), still }
}

/** Places the sprites in shelves, the tallest first. */
export function pack(sprites) {
  let x = 0
  let y = 0
  let shelf = 0
  for (const sprite of [...sprites].sort((a, b) => b.h - a.h)) {
    if (x + sprite.w > SHEET) {
      x = 0
      y += shelf + PAD
      shelf = 0
    }
    sprite.ax = x
    sprite.ay = y
    x += sprite.w + PAD
    shelf = Math.max(shelf, sprite.h)
  }
  return { width: SHEET, height: y + shelf }
}

/** One sheet, each sprite a window onto the drawing. `draw` gets the sprite. */
export function sheet({ width, height }, sprites, defs, draw) {
  const windows = sprites.map(
    sprite =>
      `<svg x="${sprite.ax}" y="${sprite.ay}" width="${sprite.w}" height="${sprite.h}" viewBox="${sprite.x} ${sprite.y} ${sprite.w} ${sprite.h}">${draw(sprite)}</svg>`
  )
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${defs}${windows.join('')}</svg>`
}
