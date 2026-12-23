import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'

import { moonAt, type MoonState } from '~/utils/moon'
import { formatPortlandTime, portlandDateTime } from '~/utils/portland-time'
import { skyAt } from '~/utils/sky'
import type { Weather } from '~/utils/weather'

import { useMinute, useWeather } from './scene/hooks'
import { Landscape } from './scene/Landscape'
import { paintSky, skyScript, skyView } from './scene/sky-view'

function describe({ label, temperatureF }: Weather) {
  return temperatureF === null ? label : `${temperatureF}°F, ${label.toLowerCase()}`
}

/** The phase in words. */
function describeMoon({ phase, illumination }: MoonState) {
  if (illumination < 0.02) return 'New moon'
  if (illumination > 0.975) return 'Full moon'
  if (phase > 0.22 && phase < 0.28) return 'First quarter moon'
  if (phase > 0.72 && phase < 0.78) return 'Last quarter moon'
  const shape = phase < 0.25 || phase > 0.75 ? 'crescent' : 'gibbous'
  return `${phase < 0.5 ? 'Waxing' : 'Waning'} ${shape} moon`
}

/** How long the time takes to fade out before it appears in another place (see scene.css). */
const LABEL_FADE = 500

const subscribeToNothing = () => () => {}
/** True on the server and while hydrating its HTML, false when arriving from another page. */
const useIsServerHtml = () =>
  useSyncExternalStore(
    subscribeToNothing,
    () => false,
    () => true
  )

/**
 * The view behind the home page introduction, at Portland's time and in Portland's weather.
 * The children sit on the dark upper part of the sky. JS sets the state of the sky once a minute;
 * CSS does all the drawing and moving (see scene.css), paused on request or while off-screen.
 */
export function ForestScene({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const isPainted = useRef(false)
  const [paused, setPaused] = useState(false)
  const [onScreen, setOnScreen] = useState(true)
  const isServerHtml = useIsServerHtml()
  const now = useMinute()
  const weather = useWeather()
  const condition = weather?.condition ?? null

  const heavens = useMemo(() => now && { sky: skyAt(now), moon: moonAt(now) }, [now])
  const moonInWords =
    heavens?.moon.isUp &&
    !heavens.sky.isDay &&
    (condition === null || condition === 'clear' || condition === 'partly-cloudy')
      ? describeMoon(heavens.moon)
      : null

  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !heavens) return
    const view = skyView(heavens.sky, heavens.moon, condition)
    const paint = () => {
      paintSky(el, view)
      el.removeAttribute('data-moving')
    }

    if (!isPainted.current || el.getAttribute('data-label') === view.data.label) {
      isPainted.current = true
      paint()
      return
    }
    // The time goes to the moon, to its resting place or to the other side: fade, do not slide.
    el.setAttribute('data-moving', '')
    const timer = setTimeout(paint, LABEL_FADE)
    return () => clearTimeout(timer)
  }, [heavens, condition])

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const label = paused ? 'Resume motion' : 'Pause motion'

  return (
    // The script changes this element's attributes before React sees it.
    <div
      ref={ref}
      className="scene"
      data-paused={paused || !onScreen}
      data-snow-cover={weather?.snowCover || undefined}
      suppressHydrationWarning
    >
      {isServerHtml ? (
        <script dangerouslySetInnerHTML={{ __html: skyScript }} suppressHydrationWarning />
      ) : null}
      <Landscape />
      {now ? (
        <p className="sky-label">
          <span className="sr-only">Portland now: </span>
          <time dateTime={portlandDateTime(now)}>{formatPortlandTime(now)}</time>{' '}
          {weather ? <span>{describe(weather)}</span> : null}
          {moonInWords ? <span className="sr-only"> {moonInWords}</span> : null}
        </p>
      ) : null}
      {children}
      <button
        type="button"
        onClick={() => setPaused(value => !value)}
        aria-label={label}
        title={label}
        className="scene-pause"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d={paused ? 'M7 4v16l13-8z' : 'M6 4h4v16H6zM14 4h4v16h-4z'} />
        </svg>
      </button>
    </div>
  )
}
