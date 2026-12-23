import { useEffect, useLayoutEffect, useState } from 'react'

import type { Weather } from '~/utils/weather'

const MINUTE = 60_000
const WEATHER_INTERVAL = 15 * MINUTE

/** The current time, changing with the minute and when the tab comes back. Null on the server. */
export function useMinute() {
  const [now, setNow] = useState<Date | null>(null)

  // Before the first paint, so that arriving from another page shows no default sky.
  useLayoutEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const tick = () => {
      clearTimeout(timer)
      if (document.hidden) return
      setNow(new Date())
      timer = setTimeout(tick, MINUTE - (Date.now() % MINUTE))
    }
    tick()
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])

  return now
}

/** Portland's weather, refreshed while the tab is visible. Null until known, or when unavailable. */
export function useWeather() {
  const [weather, setWeather] = useState<Weather | null>(null)

  useEffect(() => {
    const controller = new globalThis.AbortController()
    let timer: ReturnType<typeof setTimeout>
    let due = 0
    let shown: Weather | null = null

    const load = async () => {
      clearTimeout(timer)
      if (document.hidden) return
      if (Date.now() >= due) {
        due = Date.now() + WEATHER_INTERVAL
        let next: Weather | null = null
        try {
          const response = await fetch('/weather.json', { signal: controller.signal })
          if (response.ok) next = ((await response.json()) as { weather: Weather | null }).weather
        } catch {
          // Offline or no answer: the picture works without weather.
        }
        if (controller.signal.aborted) return
        if (next !== shown) setWeather(next)
        shown = next
      }
      clearTimeout(timer)
      timer = setTimeout(load, due - Date.now())
    }

    // Not at once: React's development mode mounts twice, and the dev server fails on two requests
    // at the same time.
    timer = setTimeout(load, 0)
    document.addEventListener('visibilitychange', load)
    return () => {
      controller.abort()
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', load)
    }
  }, [])

  return weather
}
