import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import type { Weather } from '~/utils/weather'

import { cloudDrift, rainSlant, useCloudDrift } from '../clouds'

const wind = (windMph: number | null, windFrom: number | null) => ({ windMph, windFrom })

describe('cloudDrift', () => {
  it('keeps the usual pace while the wind is unknown', () => {
    const usual = { across: 1, away: 0 }
    expect(cloudDrift(null)).toEqual(usual)
    expect(cloudDrift(wind(null, 270))).toEqual(usual)
    // An answer cached before the wind was added.
    expect(cloudDrift({} as Weather)).toEqual(usual)
  })

  it('almost stops when it is calm', () => {
    expect(cloudDrift(wind(0, null))).toEqual({ across: 0.1, away: 0 })
  })

  // The view is to the north-east.
  it.each([
    ['north-west', 310, 1, 0],
    ['south-east', 130, -1, 0],
    ['south-west', 220, 0, 1],
    ['north-east', 40, 0, -1],
    ['west', 265, Math.SQRT1_2, Math.SQRT1_2],
    ['south', 175, -Math.SQRT1_2, Math.SQRT1_2],
  ])('goes the way a wind from the %s blows', (_, from, across, away) => {
    const drift = cloudDrift(wind(8, from))
    expect(drift.across).toBeCloseTo(across)
    expect(drift.away).toBeCloseTo(away)
  })

  it('goes faster in more wind, within limits', () => {
    expect(cloudDrift(wind(16, 310)).across).toBeCloseTo(2)
    expect(cloudDrift(wind(80, 310)).across).toBeCloseTo(4)
    expect(cloudDrift(wind(1, 310)).across).toBeCloseTo(0.35)
  })

  it('takes a wind without a direction as one across the view', () => {
    expect(cloudDrift(wind(12, null))).toEqual({ across: 1.5, away: 0 })
  })
})

describe('rainSlant', () => {
  it('lets the rain fall the way the wind blows, never too flat', () => {
    // Turned to the left, its lower end is further right.
    expect(rainSlant(wind(8, 310) as Weather)).toBe(-4.5)
    expect(rainSlant(wind(60, 310) as Weather)).toBe(-9)
    expect(rainSlant(wind(60, 130) as Weather)).toBe(9)
  })
})

describe('useCloudDrift', () => {
  const LOOP = 520_000

  function setUp(animationName = 'drift', { currentTime = 100_000, delay = -30_000 } = {}) {
    const animation = {
      animationName,
      currentTime,
      playbackRate: 1,
      effect: {
        timing: { duration: LOOP, delay, direction: 'normal' },
        getTiming() {
          return this.timing
        },
        updateTiming(changes: { direction: string }) {
          this.timing = { ...this.timing, ...changes }
        },
      },
      updatePlaybackRate(rate: number) {
        this.playbackRate = rate
      },
    }
    const scene = document.createElement('div')
    const cloud = document.createElement('div')
    cloud.className = 'cloud-copy'
    cloud.getAnimations = () => [
      animation as unknown as ReturnType<HTMLElement['getAnimations']>[0],
    ]
    scene.appendChild(cloud)
    document.body.appendChild(scene)
    const ref = { current: scene }
    const hook = renderHook((weather: Weather | null) => useCloudDrift(ref, weather), {
      initialProps: null as Weather | null,
    })
    return {
      animation,
      cloud,
      blow: (mph: number, from: number) => hook.rerender(wind(mph, from) as Weather),
    }
  }

  afterEach(() => document.body.replaceChildren())

  it('changes pace and direction without moving the clouds', () => {
    const { animation, blow } = setUp()
    /** How far along its path the cloud is, from 0 to 1. */
    const place = () => {
      const { delay, direction } = animation.effect.getTiming()
      const done = ((animation.currentTime - delay) % LOOP) / LOOP
      return direction === 'reverse' ? 1 - done : done
    }
    const before = place()

    blow(16, 310)
    expect(animation.playbackRate).toBeCloseTo(2)
    expect(animation.effect.getTiming().direction).toBe('normal')
    expect(place()).toBeCloseTo(before)

    // Never a negative rate, which browsers cannot animate off the main thread.
    blow(16, 130)
    expect(animation.playbackRate).toBeCloseTo(2)
    expect(animation.effect.getTiming().direction).toBe('reverse')
    expect(place()).toBeCloseTo(before)

    blow(16, 310)
    expect(animation.effect.getTiming().direction).toBe('normal')
    expect(place()).toBeCloseTo(before)
  })

  // Before its time is 0 an animation has not started, even with a negative delay.
  it('never turns a cloud back to before its start', () => {
    const { animation, blow } = setUp('recede', { currentTime: 2_000, delay: -LOOP / 2 })
    blow(16, 40)
    expect(animation.effect.getTiming().direction).toBe('reverse')
    expect(animation.currentTime).toBeGreaterThanOrEqual(0)
    expect((animation.currentTime + LOOP / 2) % LOOP).toBeCloseTo(LOOP / 2 - 2_000)
  })

  it('moves the clouds away from the viewer or closer with the wind along the view', () => {
    const { animation, blow } = setUp('recede')
    blow(16, 220)
    expect(animation.effect.getTiming().direction).toBe('normal')
    blow(16, 40)
    expect(animation.playbackRate).toBeCloseTo(2)
    expect(animation.effect.getTiming().direction).toBe('reverse')
  })

  it('gives clouds that appear later the pace of the wind', () => {
    const { animation, cloud, blow } = setUp()
    blow(16, 310)
    animation.playbackRate = 1
    cloud.dispatchEvent(new window.Event('animationstart', { bubbles: true }))
    expect(animation.playbackRate).toBeCloseTo(2)
  })
})
