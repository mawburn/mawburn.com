import type { CSSProperties } from 'react'

import { WIND_TREES } from './wind-trees'

/** Of the drawing of scripts/ridges. */
const WIDTH = 2560
const HEIGHT = 640

const percent = (part: number, whole: number) => `${+((part / whole) * 100 || 0).toFixed(3)}%`

/**
 * The trees of one layer that sway, each a window onto the layer's sheet. They stand behind their
 * ridge (see scripts/ridges/wind.mjs); scene-wind.css moves them.
 */
export function Wind({ layer }: { layer: 4 | 5 }) {
  const {
    sheet: [across, down],
    trees,
  } = WIND_TREES[layer]

  return (
    <div className={`wind wind-${layer}`}>
      {trees.map(([x, y, w, h, ax, ay, pivot]) => {
        const size = `${percent(across, w)} ${percent(down, h)}`
        const position = `${percent(ax, across - w)} ${percent(ay, down - h)}`
        const place = {
          left: percent(x, WIDTH),
          top: percent(y, HEIGHT),
          width: percent(w, WIDTH),
          height: percent(h, HEIGHT),
          transformOrigin: `50% ${percent(pivot, h)}`,
          // How far along the wind's way the tree stands, and a little of its own.
          '--at': +((x + w / 2) / WIDTH + ((x * 7) % 11) / 110).toFixed(3),
        } as CSSProperties
        return (
          <div key={`${ax}-${ay}`} className="sway" style={place}>
            <div>
              <div
                className={`ridge-${layer} sway-tree`}
                style={{ backgroundSize: size, backgroundPosition: position }}
              />
              <div className="dusting" style={{ maskSize: size, maskPosition: position }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}
