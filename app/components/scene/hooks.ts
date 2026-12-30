import { useEffect, useLayoutEffect, useState } from 'react'

import type { WeatherReport } from '~/utils/weather-report'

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

/**
 * Portland's weather and forecast: first what came with the page, which can be half an hour old,
 * then refreshed while the tab is visible.
 */
export function useWeather(initial: WeatherReport) {
  const [report, setReport] = useState(initial)

  useEffect(() => {
    const controller = new globalThis.AbortController()
    let timer: ReturnType<typeof setTimeout>
    let due = 0

    const load = async () => {
      clearTimeout(timer)
      if (document.hidden) return
      if (Date.now() >= due) {
        due = Date.now() + WEATHER_INTERVAL
        try {
          const response = await fetch('/weather.json', { signal: controller.signal })
          const next = response.ok ? ((await response.json()) as WeatherReport) : null
          if (next && !controller.signal.aborted) setReport(next)
        } catch {
          // Offline or no answer: keep what is shown.
        }
        if (controller.signal.aborted) return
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

  return report
}
