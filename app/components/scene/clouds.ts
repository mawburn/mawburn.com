import { type RefObject, useEffect, useLayoutEffect } from 'react'

import type { Weather } from '~/utils/weather'

/**
 * Other clouds on every visit: one of the three drawings of each kind by scripts/ridges/clouds.mjs,
 * where it starts, and whether it is mirrored. The browser loads only the kinds the weather shows.
 *
 * Inlined into the page by sky-view.ts, because the HTML is cached and the clouds must be there from
 * the first paint, so it references nothing outside itself.
 */
export function pickClouds(scene: HTMLElement) {
  for (const kind of ['few', 'scattered', 'broken', 'deck', 'ragged']) {
    const drawing = 1 + Math.floor(Math.random() * 3)
    scene.style.setProperty(
      `--clouds-${kind}`,
      `url(/images/ridges/clouds-${kind}-${drawing}.webp)`
    )
  }
  scene.style.setProperty('--from', Math.random().toFixed(3))
  scene.style.setProperty('--mirror', Math.random() < 0.5 ? '1' : '-1')
}

/** Kept outside the component, so that coming back from another page finds the same clouds. */
let picked: [name: string, value: string][] | null = null

export function useCloudDrawings(ref: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const scene = ref.current
    if (!scene) return
    // The page's own script has already chosen, unless the visitor comes from another page.
    if (!scene.style.getPropertyValue('--from')) {
      if (!picked) pickClouds(scene)
      for (const [name, value] of picked ?? []) scene.style.setProperty(name, value)
    }
    picked = Array.from(scene.style)
      .filter(name => /^--(clouds-.+|from|mirror)$/.test(name))
      .map(name => [name, scene.style.getPropertyValue(name)])
  }, [ref])
}

/** The direction of the view, in degrees. */
const VIEW = 40
/** The wind that moves the clouds at the speed in scene.css. */
const USUAL_MPH = 8

/**
 * How fast the clouds go, as parts of their speeds in scene.css: across the view, below zero to the
 * left, and away from the viewer, below zero towards.
 */
export function cloudDrift(weather: Pick<Weather, 'windMph' | 'windFrom'> | null) {
  // An answer cached before a deploy may lack the wind.
  const { windMph = null, windFrom = null } = weather ?? {}
  if (windMph === null) return { across: 1, away: 0 }
  if (windMph === 0) return { across: 0.1, away: 0 }
  const speed = Math.min(4, Math.max(0.35, windMph / USUAL_MPH))
  if (windFrom === null) return { across: speed, away: 0 }
  const course = ((windFrom + 180 - VIEW) * Math.PI) / 180
  return { across: speed * Math.sin(course), away: speed * Math.cos(course) }
}

/** Degrees that the rain is turned, so that it falls the way the wind blows. */
export const rainSlant = (weather: Weather | null) =>
  Math.round(Math.max(-9, Math.min(9, cloudDrift(weather).across * -4.5)) * 10) / 10

const MOVING = '.cloud-copy, .fog'

/**
 * Clouds and fog. Through the playback rate, because a new duration would make them jump, and
 * leftwards or closer by direction: browsers run an endless animation with a negative rate on the
 * main thread, which then updates the whole picture 60 times a second.
 */
export function useCloudDrift(ref: RefObject<HTMLElement | null>, weather: Weather | null) {
  const { across, away } = cloudDrift(weather)

  useEffect(() => {
    const scene = ref.current
    if (!scene) return

    const setPace = (element: globalThis.Element) => {
      for (const animation of element.getAnimations?.() ?? []) {
        if (!('animationName' in animation)) continue
        const pace = animation.animationName === 'recede' ? away : across
        const direction = pace < 0 ? 'reverse' : 'normal'
        const timing = animation.effect?.getTiming()
        if (timing && timing.direction !== direction) {
          // Turned around, the same place is as far from the other end of the loop. The time must not
          // be negative, because then the animation has not started, even with a negative delay.
          const loop = Number(timing.duration)
          const mirrored = 2 * (timing.delay ?? 0) - Number(animation.currentTime)
          animation.effect?.updateTiming({ direction })
          animation.currentTime = (mirrored % loop) + loop
        }
        animation.updatePlaybackRate(Math.abs(pace))
      }
    }
    scene.querySelectorAll(MOVING).forEach(setPace)

    // Those that appear later start at the usual pace.
    const onStart = ({ target }: globalThis.Event) => {
      if (target instanceof globalThis.Element && target.matches(MOVING)) setPace(target)
    }
    scene.addEventListener('animationstart', onStart)
    return () => scene.removeEventListener('animationstart', onStart)
  }, [ref, across, away])
}
