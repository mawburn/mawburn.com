import { type RefObject, useEffect } from 'react'

import type { Weather } from '~/utils/weather'

/** The view looks to azimuth 40 degrees, so the right of the screen is at 130. */
const RIGHT = 130
/** When the station gives no speed: a light breeze. */
const UNKNOWN_MPH = 8

type Curve = [mph: number, value: number][]
/** Degrees the trees are held over, how much further gusts take them, and how fast. */
const LEAN: Curve = [
  [3, 0],
  [8, 0.3],
  [15, 0.7],
  [30, 1.5],
]
const REACH: Curve = [
  [0, 0.2],
  [3, 0.35],
  [8, 1.5],
  [15, 2.9],
  [25, 4.3],
  [30, 4.6],
]
const TEMPO: Curve = [
  [0, 0.75],
  [8, 1],
  [15, 1.15],
  [30, 1.4],
]

/** Straight lines between the points, level beyond the ends. */
function along(curve: Curve, mph: number) {
  const next = curve.findIndex(([at]) => at >= mph)
  if (next === 0) return curve[0][1]
  if (next < 0) return curve[curve.length - 1][1]
  const [[fromMph, from], [toMph, to]] = [curve[next - 1], curve[next]]
  return from + ((to - from) * (mph - fromMph)) / (toMph - fromMph)
}

/** Lean and reach are in degrees, positive to the right. */
export function treeWind(weather: Pick<Weather, 'windMph' | 'gustMph' | 'windFrom'> | null) {
  const { windMph = null, gustMph = null, windFrom = null } = weather ?? {}
  const steady = windMph ?? (gustMph === null ? UNKNOWN_MPH : gustMph * 0.6)
  // Gusts count for half of what they add.
  const mph = steady + Math.max(0, (gustMph ?? steady) - steady) / 2
  // The part of the wind that blows across the view. Unknown: mostly from the west, as usual here.
  const across = windFrom === null ? 0.5 : Math.cos(((windFrom + 180 - RIGHT) * Math.PI) / 180)
  const round = (value: number) => Math.round(value * 100) / 100

  return {
    lean: round(along(LEAN, mph) * across),
    // Wind along the view still shakes the trees, only a little less to the side.
    reach: round(along(REACH, mph) * (0.7 + 0.3 * Math.abs(across)) * (across < 0 ? -1 : 1)),
    tempo: round(along(TEMPO, mph)),
  }
}

/**
 * Sets the trees of scene-wind.css to the weather. The stylesheet eases to a new lean and reach, and
 * the tempo goes through the playback rate, as a new duration would make the trees jump.
 */
export function useTreeWind(
  ref: RefObject<HTMLElement | null>,
  weather: Weather | null,
  paused: boolean
) {
  useEffect(() => {
    const layers = ref.current?.querySelectorAll<HTMLElement>('.wind') ?? []
    const { lean, reach, tempo } = treeWind(weather)
    for (const layer of layers) {
      // Easing to a new wind is motion too, so it waits while the picture is paused.
      for (const easing of layer.getAnimations?.() ?? []) {
        if (paused) easing.pause()
        else easing.play()
      }
      if (paused) continue
      layer.style.setProperty('--wind-lean', `${lean}deg`)
      layer.style.setProperty('--wind-reach', `${reach}deg`)
      for (const sway of layer.getAnimations?.({ subtree: true }) ?? []) {
        // Not the transitions of the snow on the boughs.
        if ('animationName' in sway) sway.updatePlaybackRate(tempo)
      }
    }
  }, [ref, weather, paused])
}
