import { moonAt, type MoonState } from '~/utils/moon'
import { skyAt, type SkyState } from '~/utils/sky'
import type { WeatherCondition } from '~/utils/weather'

import { pickClouds } from './clouds'

export type SkyView = {
  /** Numbers for scene.css, set as custom properties of the same name. */
  vars: Record<string, number>
  /** Words for scene.css, set as data attributes. */
  data: Record<string, string>
}

/**
 * Everything the picture needs to know about the sky. The view looks north-east: sun and moon come
 * up on the right and go down on the left, further out in winter than in summer. The middle of
 * their path is really behind the viewer; the picture folds it into the same sky.
 *
 * Positions across are parts of the screen's width from its middle, positive to the right.
 *
 * This function and `paintSky` are inlined into the page like `skyAt`, so the same rules hold: they
 * reference nothing outside themselves and declare no inner functions.
 */
export function skyView(
  sky: SkyState,
  moon: MoonState,
  condition: WeatherCondition | null
): SkyView {
  const { isDay, altitude } = sky
  // The sun's noon height follows from where it rises.
  const noon = 44.5 + (Math.asin(0.7 * Math.cos((sky.riseAzimuth * Math.PI) / 180)) * 180) / Math.PI

  // [progress, altitude, highest altitude, rise azimuth, set azimuth] of the sun and the moon.
  const paths = [
    [isDay ? sky.progress : 1, altitude, noon, sky.riseAzimuth, sky.setAzimuth],
    [moon.progress, moon.altitude, moon.transitAltitude, moon.riseAzimuth, moon.setAzimuth],
  ]
  const places = []
  for (const [progress, height, highest, riseAzimuth, setAzimuth] of paths) {
    // From the summer solstice (0) to the winter solstice (1); the moon goes a little further.
    const riseOut = Math.min(1.08, Math.max(0, (riseAzimuth - 55) / 67))
    const setOut = Math.min(1.08, Math.max(0, (305 - setAzimuth) / 67))
    const rise = 0.24 + 0.19 * riseOut
    const set = -0.345 - 0.085 * setOut
    const across = rise + (set - rise) * progress

    // The real altitude sets the height. Left of the middle the path turns to one that passes over
    // the mountain and only then goes down beside it.
    const real = Math.pow(Math.min(1, Math.max(0, height) / 68), 0.68)
    const turn = Math.min(1, Math.max(0, (0.04 - across) / 0.19))
    const down = Math.min(1, Math.max(0, (across - set) / (-0.168 - set)))
    const season = Math.min(1, Math.max(0, (highest - 21) / 47))
    const over = (0.78 + 0.2 * season) * Math.pow(Math.sin((Math.PI / 2) * down), 1.25)
    const lift = Math.max(real, real + (over - real) * turn * turn * (3 - 2 * turn))
    // Hidden behind the ridge at both ends.
    const edge = Math.min(1, Math.max(0, Math.min(progress, 1 - progress) / 0.03))
    places.push({
      rise,
      set,
      across,
      lift: lift - 0.22 * (1 - edge * edge * (3 - 2 * edge)),
      // For narrow screens, where the mountain reaches further out.
      tuck: (1 - Math.min(1, setOut)) * progress * progress,
    })
  }
  const [sunPlace, moonPlace] = places

  // Smooth steps from 0 to 1.
  const steps = [
    [0, 15, altitude], // full day
    [-6.5, 1, altitude], // end of night
    [0.01, 0.05, moon.illumination], // too thin to see
    [0.11, 0.15, isDay ? Math.abs(moonPlace.across - sunPlace.across) : 1], // clear of the sun
    [-1, 16, moon.altitude], // moonlight reaches the land
  ]
  for (const step of steps) {
    const t = Math.min(1, Math.max(0, (step[2] - step[0]) / (step[1] - step[0])))
    step[0] = t * t * (3 - 2 * t)
  }
  const day = steps[0][0]
  const night = 1 - steps[1][0]
  const moonSeen = moon.isUp ? steps[2][0] * steps[3][0] : 0
  const moonlight = moon.isUp ? Math.pow(moon.illumination, 0.7) * steps[4][0] : 0

  // Where the horizon is brightest: at the sun, and after it has gone, where it went down or will
  // come up.
  const morning = isDay ? sky.progress < 0.5 : sky.progress >= 0.5
  const horizon = isDay ? sunPlace.across : morning ? sunPlace.rise : sunPlace.set

  // The time stays with the sun by day and the moon by night, or rests above the city.
  const anchor = isDay ? 'sun' : moonSeen > 0.02 ? 'moon' : 'rest'
  const beside = isDay ? sunPlace : moonPlace
  const labelAcross = anchor === 'rest' ? 0.2 : beside.across

  // How far the moon is from the sun on the side where the time stands, so that a pale daytime
  // moon can make way for it. Near sunset the side depends on the width of the screen.
  const ahead = moonPlace.across - sunPlace.across
  const isBehind = labelAcross > 0 ? ahead > 0 : labelAcross > -0.227 && ahead < 0

  return {
    vars: {
      'sun-across': sunPlace.across,
      'sun-lift': sunPlace.lift,
      'sun-tuck': sunPlace.tuck,
      'moon-across': moonPlace.across,
      'moon-lift': moonPlace.lift,
      'moon-tuck': moonPlace.tuck,
      moon: moonSeen * (0.6 + 0.4 * night),
      'moon-room': !isDay || isBehind ? 1 : Math.abs(ahead),
      moonlight,
      lit: moon.illumination,
      limb: moon.brightLimbAngle,
      'label-across': labelAcross,
      'label-lift': anchor === 'rest' ? 0.42 : beside.lift,
      'label-tuck': anchor === 'rest' ? 0 : beside.tuck,
      horizon,
      day,
      night,
      dawn: morning ? (1 - day) * (1 - night) : 0,
      // Dusk or dawn glowing on without the sun, strongest halfway into the night.
      afterglow: 4 * night * (1 - night),
      // Where the light on the mountain comes from, handed from the last sun to the moon.
      lean: horizon * (1 - night) + moonPlace.across * night * Math.min(1, moonlight * 3),
    },
    data: {
      sun: isDay ? 'up' : 'down',
      moon: moon.illumination < 0.5 ? 'crescent' : 'gibbous',
      label:
        anchor === 'rest'
          ? 'rest'
          : `${labelAcross > 0 ? 'rising' : labelAcross > -0.227 ? 'high' : 'setting'} ${anchor}`,
      twilight: morning ? 'dawn' : 'dusk',
      // Where dark and light lettering trade places, measured on the picture. Storm is dark all day.
      ink: condition !== 'storm' && altitude > -1.2 ? 'dark' : 'light',
      weather: condition ?? 'clear',
    },
  }
}

export function paintSky(element: HTMLElement, view: SkyView) {
  for (const name in view.vars) {
    element.style.setProperty(`--${name}`, view.vars[name].toFixed(4))
  }
  for (const name in view.data) element.setAttribute(`data-${name}`, view.data[name])
}

/**
 * The page is cached, so the HTML cannot know the time. This script runs as the first child of the
 * scene and sets the sky and picks the clouds, in the weather that came with the page, before anything of it is painted.
 */
export const skyScript = (condition: WeatherCondition | null) =>
  `{const now=new Date(),scene=document.currentScript.parentElement;(${pickClouds})(scene);(${paintSky})(scene,(${skyView})((${skyAt})(now),(${moonAt})(now),${JSON.stringify(condition)}))}`
