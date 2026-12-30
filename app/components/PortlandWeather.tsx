import { airQualityLevel } from '~/utils/air-quality'
import { compassPoint } from '~/utils/compass'
import { duskOn } from '~/utils/dusk'
import { describeMoon, moonAt } from '~/utils/moon'
import { formatPortlandTime } from '~/utils/portland-time'
import { skyAt } from '~/utils/sky'
import type { Weather } from '~/utils/weather'
import type { WeatherReport } from '~/utils/weather-report'

import { WeatherIcon } from './icons'
import { DuskIcon, MoonIcon } from './icons/WeatherIcon'
import { useMinute } from './scene/hooks'

function describeWind({ windMph, gustMph, windFrom }: Weather) {
  // Not `=== null`: just after a deploy, a cached answer can still lack it.
  if (typeof windMph !== 'number') return null
  if (windMph < 1) return 'No wind.'
  const from = windFrom === null ? '' : ` from the ${compassPoint(windFrom)}`
  const gusts = gustMph && gustMph > windMph ? `, with gusts of ${gustMph}` : ''
  return `Wind${from} at ${windMph} mph${gusts}.`
}

function describeNow(weather: Weather, airQuality: number | null) {
  const { label, temperatureF } = weather
  const sky = temperatureF === null ? label : `${temperatureF}°F, ${label.toLowerCase()}`
  const air =
    typeof airQuality === 'number'
      ? `The air quality is ${airQualityLevel(airQuality)} (${airQuality}).`
      : null
  return [`${sky}.`, describeWind(weather), air].filter(Boolean).join(' ')
}

/** " (in 2 hr 5 min)", or nothing once it has passed. */
function timeUntil(then: Date, now: Date) {
  const minutes = Math.ceil((then.getTime() - now.getTime()) / 60_000)
  if (minutes <= 0) return ''
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return ` (in ${[hours && `${hours} hr`, rest && `${rest} min`].filter(Boolean).join(' ')})`
}

/** When it gets dark and what moon there is. The server knows no time, so its page leaves room. */
function Evening({ now }: { now: Date | null }) {
  const moon = now && moonAt(now)
  const evening = now && duskOn(now)
  return (
    <ul aria-label="This evening" className={`mt-3 space-y-3 ${now ? '' : 'invisible'}`}>
      <li className="flex items-center gap-3">
        <span className="shrink-0">
          <DuskIcon />
        </span>
        <div className="phone:flex phone:gap-6">
          <h3 className="font-semibold phone:w-36 phone:shrink-0">Dusk</h3>
          <p>
            {evening
              ? `${formatPortlandTime(evening.dusk)}, sunset ${formatPortlandTime(evening.sunset)}${timeUntil(evening.sunset, now)}`
              : '\u00a0'}
          </p>
        </div>
      </li>
      <li className="flex items-center gap-3">
        <span className="shrink-0">
          <MoonIcon moon={moon ?? { illumination: 1, phase: 0.5 }} />
        </span>
        <div className="phone:flex phone:gap-6">
          <h3 className="font-semibold phone:w-36 phone:shrink-0">Moon</h3>
          <p>
            {moon
              ? `${describeMoon(moon).replace(' moon', '')}, ${Math.round(moon.illumination * 100)}% lit`
              : '\u00a0'}
          </p>
        </div>
      </li>
    </ul>
  )
}

type PortlandWeatherProps = WeatherReport & { headingClass: string }

/** The weather in the picture, in words, and what comes next. */
export function PortlandWeather({
  weather,
  forecast,
  airQuality,
  headingClass,
}: PortlandWeatherProps) {
  const now = useMinute()
  if (!weather && !forecast) return null
  const moon = now ? moonAt(now) : undefined

  return (
    <section aria-labelledby="portland-weather">
      <h2 id="portland-weather" className={headingClass}>
        Portland weather
      </h2>
      {weather ? (
        <>
          <div className="mt-4 flex items-center gap-4">
            <span className="shrink-0">
              <WeatherIcon
                condition={weather.condition}
                night={now !== null && !skyAt(now).isDay}
                moon={moon}
                size={56}
              />
            </span>
            <p className="text-pretty text-[clamp(1.19rem,1.6vw,1.45rem)] leading-normal">
              {describeNow(weather, airQuality)}
            </p>
          </div>
        </>
      ) : null}
      {forecast ? (
        <>
          <ul aria-label="Today" className="mt-7 space-y-3">
            {forecast.today.map(({ name, condition, label, temperatureF, isDaytime }) => (
              <li key={name} className="flex items-center gap-3">
                <span className="shrink-0">
                  <WeatherIcon condition={condition} night={!isDaytime} moon={moon} />
                </span>
                <div className="phone:flex phone:gap-6">
                  <h3 className="font-semibold phone:w-36 phone:shrink-0">{name}</h3>
                  <p>
                    {label}, {isDaytime ? 'high' : 'low'} {temperatureF}°
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <Evening now={now} />
          <ul
            aria-label="The days after"
            className="mt-8 grid gap-x-6 gap-y-5 phone:grid-cols-3 cols:grid-cols-6"
          >
            {forecast.week.map(({ name, condition, label, highF, lowF }) => (
              <li key={name} className="max-phone:grid max-phone:grid-cols-[2.75rem_6.5rem_1fr]">
                <span className="phone:mb-1.5 phone:block">
                  <WeatherIcon condition={condition} />
                </span>
                <h3 className="font-semibold">{name}</h3>
                <p className="tabular-nums">
                  <span className="sr-only">High </span>
                  {highF}°
                  {lowF === null ? null : (
                    <span className="text-muted">
                      <span className="sr-only">, low</span> {lowF}°
                    </span>
                  )}
                </p>
                <p className="text-pretty text-xs leading-snug text-muted max-phone:col-start-3">
                  {label}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-base text-muted">
            Forecast by the{' '}
            <a
              href="https://forecast.weather.gov/MapClick.php?lat=45.52&lon=-122.68"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="National Weather Service (opens in a new tab)"
              className="text-link"
            >
              National Weather Service
            </a>
            {typeof airQuality === 'number' ? (
              <>
                , air quality by{' '}
                <a
                  href="https://www.airnow.gov/?city=Portland&state=OR&country=USA"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="AirNow (opens in a new tab)"
                  className="text-link"
                >
                  AirNow
                </a>
              </>
            ) : null}
          </p>
        </>
      ) : null}
    </section>
  )
}
