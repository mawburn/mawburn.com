import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { Weather } from '~/utils/weather'

import { treeWind, useTreeWind } from '../tree-wind'

const wind = (
  windMph: number | null,
  windFrom: number | null = 270,
  gustMph: number | null = null
) => treeWind({ windMph, windFrom, gustMph })

describe('treeWind', () => {
  it('leaves the trees almost still when calm and moves them more the harder it blows', () => {
    const [calm, light, moving, strong] = [1, 8, 15, 30].map(mph => wind(mph))

    expect(calm.reach).toBeLessThan(0.3)
    expect(calm.lean).toBe(0)
    expect(light.reach).toBeGreaterThan(1)
    expect(moving.reach).toBeGreaterThan(light.reach * 1.5)
    expect(strong.reach).toBeGreaterThan(moving.reach)
    expect(strong.lean).toBeGreaterThan(moving.lean)
    expect(strong.tempo).toBeGreaterThan(light.tempo)
  })

  it('stops growing in a gale', () => {
    expect(wind(80)).toEqual(wind(30))
  })

  it('counts gusts', () => {
    expect(wind(10, 270, 30)).toEqual(wind(20))
    expect(wind(null, 270, 20)).toEqual(wind(12, 270, 20))
  })

  it('leans the way the wind blows across the view', () => {
    const west = wind(20, 270)
    const east = wind(20, 90)

    expect(west.lean).toBeGreaterThan(0)
    expect(west.reach).toBeGreaterThan(0)
    expect(east.lean).toBe(-west.lean)
    expect(east.reach).toBe(-west.reach)
    // Along the view (from behind the viewer): hardly any lean, but still shaken.
    expect(Math.abs(wind(20, 220).lean)).toBeLessThan(0.05)
    expect(Math.abs(wind(20, 220).reach)).toBeGreaterThan(west.reach / 2)
  })

  it('takes an unknown wind, missing or null, as a light breeze', () => {
    const unknown = treeWind(null)

    expect(unknown).toEqual(treeWind({} as Weather))
    expect(unknown).toEqual(wind(null, null))
    expect(unknown.reach).toBeGreaterThan(0.8)
    expect(unknown.reach).toBeLessThan(1.6)
  })
})

describe('useTreeWind', () => {
  const weather = (windMph: number) => ({ windMph, gustMph: null, windFrom: 270 }) as Weather

  function setUp() {
    const scene = document.createElement('div')
    scene.innerHTML = '<div class="wind"></div>'
    const layer = scene.firstElementChild as HTMLElement
    const sway = { animationName: 'tree-gust', updatePlaybackRate: vi.fn() }
    const snowFading = { updatePlaybackRate: vi.fn() }
    const easing = { play: vi.fn(), pause: vi.fn() }
    layer.getAnimations = ((options?: { subtree: boolean }) =>
      options?.subtree ? [sway, snowFading] : [easing]) as unknown as HTMLElement['getAnimations']
    return { ref: { current: scene }, layer, sway, snowFading, easing }
  }

  it('sets lean, reach and tempo without touching durations', () => {
    const { ref, layer, sway, snowFading } = setUp()
    renderHook(() => useTreeWind(ref, weather(30), false))

    const { lean, reach, tempo } = treeWind(weather(30))
    expect(layer.style.getPropertyValue('--wind-lean')).toBe(`${lean}deg`)
    expect(layer.style.getPropertyValue('--wind-reach')).toBe(`${reach}deg`)
    expect(sway.updatePlaybackRate).toHaveBeenCalledWith(tempo)
    expect(snowFading.updatePlaybackRate).not.toHaveBeenCalled()
  })

  it('holds a new wind back while paused', () => {
    const { ref, layer, easing } = setUp()
    const { rerender } = renderHook(({ mph, paused }) => useTreeWind(ref, weather(mph), paused), {
      initialProps: { mph: 8, paused: false },
    })
    const before = layer.style.getPropertyValue('--wind-reach')

    rerender({ mph: 30, paused: true })
    expect(easing.pause).toHaveBeenCalled()
    expect(layer.style.getPropertyValue('--wind-reach')).toBe(before)

    rerender({ mph: 30, paused: false })
    expect(layer.style.getPropertyValue('--wind-reach')).not.toBe(before)
  })
})
