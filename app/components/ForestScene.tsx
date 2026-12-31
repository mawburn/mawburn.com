import '~/scene.css'

import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'

import { airQualityLevel } from '~/utils/air-quality'
import { compassPoint } from '~/utils/compass'
import { describeMoon, moonAt, type MoonState } from '~/utils/moon'
import { formatPortlandTime, portlandDateTime } from '~/utils/portland-time'
import { skyAt } from '~/utils/sky'
import type { Weather } from '~/utils/weather'

import { rainSlant, useCloudDrawings, useCloudDrift } from './scene/clouds'
import { useHomeLights } from './scene/home-lights'
import { useMinute } from './scene/hooks'
import { Landscape, PlaceNames } from './scene/Landscape'
import { paintSky, skyScript, skyView } from './scene/sky-view'
import { useTreeWind } from './scene/tree-wind'

function describe({ label, temperatureF }: Weather) {
  return temperatureF === null ? label : `${temperatureF}°F, ${label.toLowerCase()}`
}

/** The phase of a moon that is up; for one that is not, when it comes. */
function moonNow(moon: MoonState) {
  if (moon.isUp) return describeMoon(moon)
  // To the nearest minute, as almanacs give it.
  const rise = new Date(Math.round(moon.riseTime / 60_000) * 60_000)
  return `Moon rises ${formatPortlandTime(rise)}`
}

const AQI_COLORS: Record<string, string> = {
  good: 'bg-aqi-good border-aqi-good-edge',
  moderate: 'bg-aqi-moderate border-aqi-moderate-edge',
  'unhealthy for sensitive groups': 'bg-aqi-sensitive border-aqi-sensitive-edge',
  unhealthy: 'bg-aqi-unhealthy border-aqi-unhealthy-edge',
  'very unhealthy': 'bg-aqi-very-unhealthy border-aqi-very-unhealthy-edge',
  hazardous: 'bg-aqi-hazardous border-aqi-hazardous-edge',
}

/** A pointer to where the wind comes from, north up as on a map, and its speed. */
function WindNow({ windMph, windFrom }: Weather) {
  // Not `=== null`: just after a deploy, a cached answer can still lack it.
  if (typeof windMph !== 'number') return null
  if (windMph < 1) return 'No wind'
  if (typeof windFrom !== 'number') return `Wind ${windMph} mph`
  return (
    <span className="whitespace-nowrap">
      <span className="sr-only">Wind from the {compassPoint(windFrom)}, </span>
      <svg
        className="mr-1 inline-block size-[0.85em] align-[-0.06em]"
        viewBox="0 0 16 16"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M8 0.5L14 15L8 11.5L2 15Z" transform={`rotate(${windFrom} 8 8)`} />
      </svg>
      {windMph} mph
    </span>
  )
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

type ForestSceneProps = {
  /** Null until known, or when unavailable. */
  weather: Weather | null
  /** The US air quality index. */
  airQuality: number | null
  children: ReactNode
}

/**
 * The view behind the home page introduction, at Portland's time and in Portland's weather.
 * The children sit on the dark upper part of the sky. JS sets the state of the sky once a minute;
 * CSS does all the drawing and moving (see scene.css), paused on request or while off-screen.
 */
export function ForestScene({ weather, airQuality, children }: ForestSceneProps) {
  const ref = useRef<HTMLDivElement>(null)
  const isPainted = useRef(false)
  const [paused, setPaused] = useState(false)
  const [onScreen, setOnScreen] = useState(true)
  const isServerHtml = useIsServerHtml()
  const now = useMinute()
  useCloudDrawings(ref)
  useCloudDrift(ref, weather)
  useTreeWind(ref, weather, paused || !onScreen)
  const condition = weather?.condition ?? null

  const heavens = useMemo(() => now && { sky: skyAt(now), moon: moonAt(now) }, [now])
  useHomeLights(ref, heavens !== null && !heavens.sky.isDay && !paused && onScreen)
  const moonInWords = heavens && !heavens.sky.isDay ? moonNow(heavens.moon) : null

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

  // After the first paint, so that only weather that arrives later fades in.
  useEffect(() => {
    const timer = setTimeout(() => ref.current?.setAttribute('data-settled', ''), 100)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Not `!== null`: just after a deploy, a cached answer can still lack them.
  const hasWind = typeof weather?.windMph === 'number'
  const hasAirQuality = typeof airQuality === 'number'
  const label = paused ? 'Resume motion' : 'Pause motion'

  return (
    // The script changes this element's attributes before React sees it.
    <div
      ref={ref}
      className="scene"
      data-paused={paused || !onScreen}
      data-snow-cover={weather?.snowCover || undefined}
      style={{ '--slant': `${rainSlant(weather)}deg` } as CSSProperties}
      suppressHydrationWarning
    >
      {isServerHtml ? (
        <script
          dangerouslySetInnerHTML={{ __html: skyScript(condition) }}
          suppressHydrationWarning
        />
      ) : null}
      <Landscape />
      <PlaceNames />
      {now ? (
        <p className="sky-label">
          <span className="sr-only">Portland now: </span>
          <time dateTime={portlandDateTime(now)}>{formatPortlandTime(now)}</time>{' '}
          {weather ? <span>{describe(weather)}</span> : null}{' '}
          <span className="block">
            {hasWind ? <WindNow {...weather} /> : null}
            {hasWind && hasAirQuality ? ', ' : null}
            {hasAirQuality ? (
              <span className="whitespace-nowrap">
                <abbr title="Air quality index" className="no-underline">
                  AQI
                </abbr>{' '}
                {airQuality}
                <span
                  role="img"
                  aria-label={airQualityLevel(airQuality)}
                  title={`Air quality: ${airQualityLevel(airQuality)}`}
                  className={`ml-1.5 inline-block size-[0.65em] rounded-full border ${AQI_COLORS[airQualityLevel(airQuality)]}`}
                />
              </span>
            ) : null}
          </span>
          {moonInWords ? <span className="moon-phase">{moonInWords}</span> : null}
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
