import type { MoonState } from '~/utils/moon'
import type { WeatherCondition } from '~/utils/weather'

// Every icon is the view of the home page in small: Mount St. Helens behind the firs, and
// the weather over them. One unit is one pixel at the default size.
const BOX = 32

/**
 * Mount St. Helens as the eruption of 1980 left it: no peak but a wide, flat top, sagging into the
 * crater between two rims, on long, even slopes. Steeper and flatter-topped than in scene/skylines.ts,
 * to be recognized at this size.
 */
const MOUNTAIN =
  'M1 27V25.7Q6 22.6 8.8 16.4 9.6 14.4 11 14.1L12.6 13.3Q15.4 15.4 18.2 13.1L19.8 13.8Q21.2 14.2 22 16 24.8 22.4 30 25.7V27Z'
const SNOW_CAP =
  'M6.4 20.6Q7.8 18.6 8.8 16.4 9.6 14.4 11 14.1L12.6 13.3Q15.4 15.4 18.2 13.1L19.8 13.8Q21.2 14.2 22 16 23.2 18.8 24.8 20.8L22.4 19.8 21.2 22.6 19.2 19.4 17.2 23.6 15.2 19.8 13 22.8 11.2 19.6 9 22.4 8.2 20.2Z'
const HILL = 'M1.6 28Q.5 28 1 27 4 25.4 10 25.7T22 25.7 31 27Q31.5 28 30.4 28Z'
/** Three tiers of boughs around its own trunk, the tip at 0 0. */
const FIR = 'M0 0 2.7 4.2H1.6L3.7 7.8H2.4L4.8 12H-4.8L-2.4 7.8H-3.7L-1.6 4.2H-2.7Z'
const FIR_SNOW = 'M0 0 2.7 4.2 0 3.3-2.7 4.2ZM1.6 4.6 3.7 7.8 0 6.6-3.7 7.8-1.6 4.6Z'
/** Sets the land at the foot, with the summit just below the clouds. */
const LAND = 'translate(0 3.6)'
const MOON = 'M-1-5.5A5.5 5.5 0 1 0 5.5 1A4.6 4.6 0 0 1-1-5.5Z'
const CLOUD = 'M-7 8H6A6 6 0 1 0 5.9-4A8 8 0 0 0-8.8-1.7A5 5 0 0 0-7 8Z'
const BOLT = 'M14.5 14h6.6L18.4 19.4h4.2L12.2 30.5l2.7-8.2H11Z'
const RAIN = 'M6.4 16.6l-1.5 4.2M15.6 20.4l-1.5 4.2M26.4 15.4l-1.5 4.2'
const STORM_RAIN = 'M6.4 16.6l-1.5 4.2M27 15.4l-1.5 4.2'
const FLAKES = [
  [3.6, 23],
  [6, 19.2],
  [14.2, 24.2],
  [18.6, 20.6],
  [28, 20.5],
]

/** Center and scale. */
type At = [x: number, y: number, scale: number]

/** Small and to the sides, so that the outline of the mountain stays clear. */
const FIRS: At[] = [
  [4.4, 19.8, 0.6],
  [27.6, 18.8, 0.68],
  [23.4, 21.8, 0.45],
]

const FALLING = {
  rain: <path d={RAIN} className="stroke-weather-rain" strokeWidth={1.8} />,
  snow: FLAKES.map(([x, y]) => (
    <circle key={x} cx={x} cy={y} r={1.7} className="fill-weather-snow" />
  )),
  storm: (
    <>
      <path d={STORM_RAIN} className="stroke-weather-rain" strokeWidth={1.8} />
      <path d={BOLT} className="fill-weather-bolt" />
    </>
  ),
}

type Layers = {
  /** The sun, or the moon at night. */
  light?: At
  /** Whether clouds cover the sky and take its color. */
  overcast?: boolean
  /** Back to front; the last one is the brightest. */
  clouds?: At[]
  falling?: keyof typeof FALLING
  fog?: boolean
}

const lowClouds: At[] = [
  [23, 7, 0.62],
  [12.4, 8.2, 0.76],
]

const CONDITIONS: Record<WeatherCondition, Layers> = {
  clear: { light: [19, 8.6, 1.2] },
  'mostly-clear': { light: [20.5, 8.6, 1.2], clouds: [[8, 10.6, 0.52]] },
  'partly-cloudy': { light: [21.5, 8.4, 1.15], clouds: [[11.4, 9.6, 0.66]] },
  // prettier-ignore
  'mostly-cloudy': { light: [22.4, 7.8, 1.05], clouds: [[25.4, 11, 0.42], [12, 8.8, 0.76]] },
  cloudy: { overcast: true, clouds: lowClouds },
  fog: { overcast: true, fog: true },
  rain: { overcast: true, clouds: lowClouds, falling: 'rain' },
  snow: { overcast: true, clouds: lowClouds, falling: 'snow' },
  storm: { overcast: true, clouds: lowClouds, falling: 'storm' },
}

const place = ([x, y, scale]: At) => `translate(${x} ${y}) scale(${scale})`

function cloudColor({ falling }: Layers, night: boolean, isFront: boolean) {
  if (falling === 'storm') return isFront ? 'fill-weather-storm' : 'fill-weather-storm-far'
  if (night) return isFront ? 'fill-weather-night-cloud' : 'fill-weather-night-far-cloud'
  return isFront ? 'fill-weather-cloud' : 'fill-weather-far-cloud'
}

type Phase = Pick<MoonState, 'illumination' | 'phase'>

const MOON_RADIUS = 5.5

/** The moon as it is lit, upright: a waxing one from the right, a waning one from the left. */
function Moon({ illumination, phase }: Phase) {
  const edge = Math.abs(1 - 2 * illumination) * MOON_RADIUS
  const bulge = illumination < 0.5 ? 0 : 1
  return (
    <g transform={phase > 0.5 ? 'scale(-1 1)' : undefined}>
      <circle r={MOON_RADIUS} className="fill-weather-moon-dark" />
      <path
        d={`M0 ${-MOON_RADIUS}A${MOON_RADIUS} ${MOON_RADIUS} 0 0 1 0 ${MOON_RADIUS}A${edge} ${MOON_RADIUS} 0 0 ${bulge} 0 ${-MOON_RADIUS}Z`}
        className="fill-weather-moon"
      />
    </g>
  )
}

function Woods({ snowy = false }: { snowy?: boolean }) {
  return (
    <>
      <path d={HILL} className="fill-weather-fir" />
      {FIRS.map(at => (
        <g key={at[0]} transform={place(at)}>
          <path
            d={FIR}
            className="fill-weather-fir stroke-weather-fir-edge"
            // Divided by the scale so that every tree has the same line.
            strokeWidth={0.5 / at[2]}
          />
          {snowy && <path d={FIR_SNOW} className="fill-weather-snow" />}
        </g>
      ))}
    </>
  )
}

/** Tonight's moon on its own. */
export function MoonIcon({ moon, size = 32 }: { moon: Phase; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-7 -7 14 14" aria-hidden="true">
      <Moon {...moon} />
    </svg>
  )
}

/** The sun going down behind the mountain. */
export function DuskIcon({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${BOX} ${BOX}`}
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx={17} cy={16.5} r={11.5} className="fill-weather-dusk" />
      <circle cx={17} cy={16.5} r={7.8} className="fill-weather-halo" />
      <path d={MOUNTAIN} className="fill-weather-mountain-dusk" />
      <path d={SNOW_CAP} className="fill-weather-snow-dusk" />
      <Woods />
    </svg>
  )
}

interface WeatherIconProps {
  condition: WeatherCondition
  night?: boolean
  /** The phase to show at night; a crescent stands for any night without it. */
  moon?: Phase
  size?: number
}

export function WeatherIcon({ condition, night = false, moon, size = 32 }: WeatherIconProps) {
  const layers = CONDITIONS[condition]
  const { light, overcast, clouds = [], falling, fog } = layers

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${BOX} ${BOX}`}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {light && (
        <g transform={place(light)}>
          {night && moon && <Moon {...moon} />}
          {night && !moon && <path d={MOON} className="fill-weather-moon" />}
          {!night && (
            <>
              <circle r={7} className="fill-weather-halo" />
              <circle r={4.8} className="fill-weather-sun" />
            </>
          )}
        </g>
      )}
      <g transform={LAND} opacity={overcast ? 0.7 : 1}>
        <path d={MOUNTAIN} className="fill-weather-mountain" />
        <path d={SNOW_CAP} className="fill-weather-snow" />
      </g>
      {clouds.map((at, i) => (
        <path
          key={i}
          d={CLOUD}
          transform={place(at)}
          className={cloudColor(layers, night, i === clouds.length - 1)}
        />
      ))}
      <g transform={LAND}>
        <Woods snowy={falling === 'snow'} />
      </g>
      {falling && FALLING[falling]}
      {fog && (
        <path
          d="M3 12.5H20M10 18.5H29.5M2.5 24.5H21"
          className="stroke-weather-fog"
          strokeWidth={3.2}
        />
      )}
    </svg>
  )
}
