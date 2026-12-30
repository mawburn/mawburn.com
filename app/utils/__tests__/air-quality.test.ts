import { afterEach, describe, expect, it, vi } from 'vitest'

import { airQualityLevel, fetchPortlandAirQuality, parseAirQuality } from '~/utils/air-quality'

const NOW = Date.parse('2026-12-30T21:24:00Z')

const line = (
  value: string | number,
  { area = 'Portland|OR', time = '13:00', type = 'O', pollutant = 'OZONE' } = {}
) =>
  `12/30/26|12/30/26|${time}|PST|0|${type}|Y|${area}|45.5380|-122.6560|${pollutant}|${value}|Good|No||Oregon Dept. of Environmental Quality`

describe('parseAirQuality', () => {
  it('takes the highest pollutant measured now', () => {
    const readings = [line(23), line(41, { pollutant: 'PM2.5' }), line(12)].join('\r\n')
    expect(parseAirQuality(readings, NOW)).toBe(41)
  })

  it.each([
    ['a forecast', line(50, { type: 'F', time: '' })],
    ["yesterday's value", line(50, { type: 'Y', time: '' })],
    ['Portland, Maine', line(50, { area: 'Portland|ME' })],
    ['a reading from this morning', line(50, { time: '08:00' })],
    ['a reading without a number', line('')],
    ['an empty file', ''],
  ])('ignores %s', (_, readings) => {
    expect(parseAirQuality(readings, NOW)).toBeNull()
  })
})

describe('airQualityLevel', () => {
  it.each([
    [0, 'good'],
    [50, 'good'],
    [51, 'moderate'],
    [150, 'unhealthy for sensitive groups'],
    [301, 'hazardous'],
  ])('names the level of %i', (index, level) => {
    expect(airQualityLevel(index)).toBe(level)
  })
})

describe('fetchPortlandAirQuality', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('is null when the service fails', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 503 })))
    await expect(fetchPortlandAirQuality()).resolves.toBeNull()
  })
})
