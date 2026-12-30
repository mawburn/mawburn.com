import { type RefObject, useLayoutEffect, useRef } from 'react'

import { portlandDateTime } from '~/utils/portland-time'

const MINUTE = 60_000
/** From one time a light is turned on to the next, on average. */
const CYCLE = 20 * MINUTE

/** The part of these homes that is dark at an hour of Portland's day. */
export function darkShare(hour: number) {
  if (hour < 5) return 0.45
  if (hour < 7 || hour >= 22) return 0.3
  return 0.15
}

/** How long a home stays lit or dark: never short, and now and then very long. */
export function stay(isDark: boolean, share: number, luck: number) {
  const usual = CYCLE * (isDark ? share : 1 - share)
  return usual * (0.4 - 0.6 * Math.log(1 - luck))
}

const shareNow = () => darkShare(Number(portlandDateTime(new Date()).slice(0, 2)))

/**
 * Turns the lights of single homes (see Landscape.tsx) off and on while `active`, each on its own.
 * scene.css hides those that are off, but not for prefers-reduced-motion.
 */
export function useHomeLights(ref: RefObject<HTMLElement | null>, active: boolean) {
  const hasBegun = useRef(false)

  // Before the first paint, so that arriving from another page shows no light going out.
  useLayoutEffect(() => {
    if (!active) return
    const timers = new Map<globalThis.Element, ReturnType<typeof setTimeout>>()
    const wait = (home: globalThis.Element, part = 1) => {
      const time = part * stay(home.hasAttribute('data-off'), shareNow(), Math.random())
      const flip = () => {
        home.toggleAttribute('data-off')
        wait(home)
      }
      timers.set(home, setTimeout(flip, time))
    }
    for (const home of ref.current?.querySelectorAll('.home-lights circle') ?? []) {
      if (!hasBegun.current) home.toggleAttribute('data-off', Math.random() < shareNow())
      // It has been this way for a while already.
      wait(home, Math.random())
    }
    hasBegun.current = true
    return () => timers.forEach(timer => clearTimeout(timer))
  }, [ref, active])
}
