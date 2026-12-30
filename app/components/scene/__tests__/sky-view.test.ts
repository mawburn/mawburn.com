// @vitest-environment node
// esbuild does not run in jsdom.
import { minify } from 'terser'
import { transformWithEsbuild } from 'vite'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { moonAt } from '~/utils/moon'
import { skyAt } from '~/utils/sky'
import type { WeatherCondition } from '~/utils/weather'

import { pickClouds } from '../clouds'
import { paintSky, skyScript, skyView } from '../sky-view'

const HOUR = 3_600_000
// Noon on the winter solstice, the spring equinox and the summer solstice in Portland.
const NOONS = ['2026-12-21T20:00Z', '2026-03-20T19:00Z', '2026-06-21T19:00Z'].map(Date.parse)
const [WINTER_NOON] = NOONS

const viewAt = (time: number | string, condition: WeatherCondition | null = null) => {
  const date = new Date(time)
  return skyView(skyAt(date), moonAt(date), condition)
}

/** Every ten minutes of the three days. */
const moments = NOONS.flatMap(noon =>
  Array.from({ length: 144 }, (_, i) => noon - 12 * HOUR + (i * HOUR) / 6)
)

describe('skyView', () => {
  it('has the sun up by day only', () => {
    expect(viewAt(WINTER_NOON).data.sun).toBe('up')
    expect(viewAt(WINTER_NOON + 12 * HOUR).data.sun).toBe('down')
  })

  it('moves sunrise and sunset along the horizon with the season', () => {
    const [winter, spring, summer] = NOONS.map(noon => {
      const day = moments.filter(time => Math.abs(time - noon) < 12 * HOUR)
      const up = day.filter(time => viewAt(time).data.sun === 'up').map(time => viewAt(time).vars)
      return {
        rise: up[0]['sun-across'],
        set: up[up.length - 1]['sun-across'],
        top: Math.max(...up.map(vars => vars['sun-lift'])),
      }
    })
    // Up on the right and down on the left, always left of the mountain, nearer to it in summer.
    expect(winter.rise).toBeGreaterThan(spring.rise)
    expect(spring.rise).toBeGreaterThan(summer.rise)
    expect(summer.rise).toBeGreaterThan(0.2)
    expect(winter.set).toBeLessThan(spring.set)
    expect(spring.set).toBeLessThan(summer.set)
    expect(summer.set).toBeLessThan(-0.33)
    // And higher in between.
    expect(summer.top).toBeGreaterThan(spring.top)
    expect(spring.top).toBeGreaterThan(winter.top)
  })

  it('puts the time beside the sun, the moon, or in its resting place', () => {
    expect(viewAt(WINTER_NOON).data.label).toMatch(/sun$/)
    // The night before full moon, and the night of the new moon.
    expect(viewAt('2026-12-23T04:00Z').data.label).toMatch(/moon$/)
    expect(viewAt('2026-12-09T06:00Z').data.label).toBe('rest')
  })

  it('lights the land with the moon', () => {
    const full = viewAt('2026-12-24T06:00Z')
    const crescent = viewAt('2026-12-13T02:00Z')
    const none = viewAt('2026-12-09T06:00Z')
    expect(full.vars.moonlight).toBeGreaterThan(0.9)
    expect(crescent.vars.moonlight).toBeGreaterThan(0)
    expect(crescent.vars.moonlight).toBeLessThan(0.4)
    expect([none.vars.moon, none.vars.moonlight]).toEqual([0, 0])
    expect([full.data.moon, crescent.data.moon]).toEqual(['gibbous', 'crescent'])
  })

  it('hides a moon that comes close to the sun', () => {
    // New moon, both high at midday.
    expect(viewAt('2026-12-08T20:00Z').vars.moon).toBe(0)
    // First quarter: well apart, and paler than at night.
    const { moon } = viewAt('2026-12-16T22:30Z').vars
    expect(moon).toBeGreaterThan(0.3)
    expect(moon).toBeLessThan(0.7)
  })

  it('is fully night from 45 minutes after sunset to 45 minutes before sunrise', () => {
    // Sunset is at 16:30 and sunrise at 07:48.
    for (const time of ['2026-12-22T01:16Z', '2026-12-22T15:02Z']) {
      const { vars } = viewAt(time)
      expect(vars.night).toBeGreaterThan(0.99)
      expect(vars.afterglow).toBeLessThan(0.05)
      expect(vars.dawn).toBeLessThan(0.01)
    }
  })

  it('keeps dusk where the sun went down and dawn where it comes up', () => {
    const dusk = viewAt('2026-12-22T00:45Z')
    const dawn = viewAt('2026-12-22T15:32Z')
    expect(dusk.data.twilight).toBe('dusk')
    expect(dusk.vars.horizon).toBeLessThan(-0.3)
    expect(dawn.data.twilight).toBe('dawn')
    expect(dawn.vars.horizon).toBeGreaterThan(0.2)
    expect(dusk.vars.afterglow).toBeGreaterThan(0.4)
    expect(dawn.vars.afterglow).toBeGreaterThan(0.4)
  })

  it('changes gently from minute to minute', () => {
    for (const time of moments) {
      const before = viewAt(time)
      const after = viewAt(time + 60_000)
      for (const name of ['sun-lift', 'day', 'night', 'dawn', 'afterglow', 'lean', 'moonlight']) {
        const step = Math.abs(after.vars[name] - before.vars[name])
        // The mountain's light may turn a little further when sun and moon change places.
        const limit = before.data.sun === after.data.sun ? 0.08 : 0.25
        expect(step, `${name} at ${new Date(time).toISOString()}`).toBeLessThan(limit)
      }
    }
  })

  it('uses light lettering at night and under a storm', () => {
    expect(viewAt(WINTER_NOON).data.ink).toBe('dark')
    expect(viewAt(WINTER_NOON, 'storm').data.ink).toBe('light')
    expect(viewAt(WINTER_NOON + 12 * HOUR).data.ink).toBe('light')
  })

  it('shows a clear sky while the weather is unknown', () => {
    expect(viewAt(WINTER_NOON).data.weather).toBe('clear')
    expect(viewAt(WINTER_NOON, 'snow').data.weather).toBe('snow')
  })
})

describe('skyScript', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    return () => {
      vi.useRealTimers()
      vi.unstubAllGlobals()
    }
  })

  /** Stands in for the scene's element and keeps what is set on it. */
  function recorder() {
    const set: Record<string, string> = {}
    const keep = (name: string, value: string) => {
      set[name] = value
    }
    return { set, style: { setProperty: keep }, setAttribute: keep }
  }

  /** Runs the script with nothing but globals in reach, as the page does. */
  function runInPage(source: string, time: number) {
    const parentElement = recorder()
    vi.stubGlobal('document', { currentScript: { parentElement } })
    vi.setSystemTime(time)
    new Function(source)()
    return parentElement.set
  }

  /** The script of a build that minified the functions before their source is read. */
  async function scriptWith(minifier: (source: string) => Promise<string | undefined>) {
    const [pick, paint, view, sky, moon] = await Promise.all(
      [pickClouds, paintSky, skyView, skyAt, moonAt].map(async fn =>
        String(new Function(`${await minifier(`globalThis.built = ${fn}`)};return built`)())
      )
    )
    return `{const now=new Date(),scene=document.currentScript.parentElement;(${pick})(scene);(${paint})(scene,(${view})((${sky})(now),(${moon})(now),"storm"))}`
  }

  it.each([
    ['as it is', async () => skyScript('storm')],
    ['minified by terser', () => scriptWith(async code => (await minify(code)).code)],
    [
      'minified by esbuild with kept names, as wrangler does',
      () =>
        scriptWith(
          async code =>
            (await transformWithEsbuild(code, 'inline.js', { minify: true, keepNames: true })).code
        ),
    ],
  ])('paints the same sky as React, %s', async (_, load) => {
    const source = await load()

    for (const time of moments.filter((_, i) => i % 12 === 0)) {
      const { vars, data } = viewAt(time, 'storm')
      expect(runInPage(source, time)).toEqual({
        ...Object.fromEntries(
          ['few', 'scattered', 'broken', 'deck', 'ragged'].map(kind => [
            `--clouds-${kind}`,
            expect.stringMatching(
              new RegExp(`^url\\(/images/ridges/clouds-${kind}-[1-3]\\.webp\\)$`)
            ),
          ])
        ),
        '--from': expect.stringMatching(/^[01]\.\d{3}$/),
        '--mirror': expect.stringMatching(/^-?1$/),
        ...Object.fromEntries(Object.entries(vars).map(([k, v]) => [`--${k}`, v.toFixed(4)])),
        ...Object.fromEntries(Object.entries(data).map(([k, v]) => [`data-${k}`, v])),
      })
    }
  })

  it('cannot end its own script element', () => {
    expect(skyScript('partly-cloudy')).not.toMatch(/<\/script|<!--/i)
  })
})
