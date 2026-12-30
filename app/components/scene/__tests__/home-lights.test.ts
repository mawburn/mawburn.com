import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { darkShare, stay, useHomeLights } from '../home-lights'

const MINUTE = 60_000
const HOMES = 90

describe('darkShare', () => {
  it('leaves most homes lit, and fewer late at night than in the evening', () => {
    const [evening, late, night, morning] = [19, 23, 2, 6].map(darkShare)

    expect(evening).toBeLessThan(0.2)
    expect(late).toBeGreaterThan(evening)
    expect(night).toBeGreaterThan(late)
    expect(night).toBeLessThan(0.5)
    expect(morning).toBeLessThan(night)
  })
})

describe('stay', () => {
  it('keeps a home dark for more than a minute, and lit for longer than dark', () => {
    expect(stay(true, 0.15, 0)).toBeGreaterThan(MINUTE)
    expect(stay(false, 0.15, 0.5)).toBeGreaterThan(stay(true, 0.15, 0.5))
  })
})

describe('useHomeLights', () => {
  // 7 PM in Portland.
  beforeEach(() => vi.useFakeTimers({ now: new Date('2026-12-23T03:00:00Z') }))
  afterEach(() => vi.useRealTimers())

  function setUp(active = true) {
    const scene = document.createElement('div')
    scene.innerHTML = `<svg class="twinkle"><circle /></svg><svg class="home-lights">${'<circle />'.repeat(HOMES)}</svg>`
    const homes = [...scene.querySelectorAll('.home-lights circle')]
    const ref = { current: scene }
    const hook = renderHook(props => useHomeLights(ref, props.active), {
      initialProps: { active },
    })
    const states = () => homes.map(home => home.hasAttribute('data-off'))
    return { ...hook, scene, states, dark: () => states().filter(Boolean).length }
  }

  it('switches a few homes a minute, one at a time, and leaves most of them lit', () => {
    const { states, dark } = setUp()
    let switches = 0
    let mostAtOnce = 0
    for (let second = 0; second < 3600; second++) {
      const before = states()
      vi.advanceTimersByTime(1000)
      const changed = states().filter((isDark, i) => isDark !== before[i]).length
      switches += changed
      mostAtOnce = Math.max(mostAtOnce, changed)
      expect(dark()).toBeLessThan(HOMES * 0.45)
    }

    expect(switches / 60).toBeGreaterThan(4)
    expect(switches / 60).toBeLessThan(16)
    expect(mostAtOnce).toBeLessThan(8)
  })

  it('touches nothing but the homes', () => {
    const { scene } = setUp()
    vi.advanceTimersByTime(60 * MINUTE)

    expect(scene.querySelector('.twinkle [data-off]')).toBeNull()
  })

  it('does nothing by day', () => {
    const { dark } = setUp(false)
    vi.advanceTimersByTime(60 * MINUTE)

    expect(dark()).toBe(0)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('stands still while paused and goes on from there', () => {
    const { rerender, states } = setUp()
    vi.advanceTimersByTime(10 * MINUTE)
    const before = states()

    rerender({ active: false })
    expect(vi.getTimerCount()).toBe(0)
    vi.advanceTimersByTime(60 * MINUTE)
    expect(states()).toEqual(before)

    rerender({ active: true })
    expect(states()).toEqual(before)
    vi.advanceTimersByTime(10 * MINUTE)
    expect(states()).not.toEqual(before)
  })

  it('stops when the picture goes away', () => {
    setUp().unmount()

    expect(vi.getTimerCount()).toBe(0)
  })
})
