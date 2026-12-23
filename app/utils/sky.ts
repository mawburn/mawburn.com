export type SkyState = {
  /** Sun above the horizon (sunrise to sunset, standard -0.833 degrees). */
  isDay: boolean
  /** 0..1 from sunrise to sunset by day; 0..1 from sunset to the next sunrise by night. */
  progress: number
  /** Real altitude of the sun in degrees, negative below the horizon. */
  altitude: number
  /** Compass direction of the sun now: degrees clockwise from true north, 0..360. */
  azimuth: number
  /** Azimuth of a sunrise (upper limb on a flat horizon): by day the one that began this day, by
   * night the next one. */
  riseAzimuth: number
  /** Azimuth of a sunset: by day the one that will end this day, by night the one just passed. */
  setAzimuth: number
}

// The page inlines `skyAt.toString()` to paint the right time of day before hydration, so the
// body must not reference anything outside itself. It also declares no inner functions, which
// some bundlers wrap in a `__name` helper that would not exist in the page.
export function skyAt(date: Date): SkyState {
  const latitude = 45.5152
  const longitude = -122.6784
  const radians = Math.PI / 180
  const dayMs = 86400000
  const now = date.getTime()
  const today = Math.floor(now / dayMs)
  const sinLat = Math.sin(latitude * radians)
  const cosLat = Math.cos(latitude * radians)
  const crossings: number[] = []
  const bearings: number[] = []
  let altitude = 0
  let azimuth = 0

  // Index -1 finds the altitude now; 0..7 find sunrise and sunset for the four days around now.
  for (let i = -1; i < 8; i++) {
    const side = i % 2 === 0 ? -1 : 1
    const day = today - 2 + Math.floor(i / 2)
    // 20:10 UTC is about solar noon in Portland; each pass moves closer to the crossing.
    let at = i < 0 ? now : day * dayMs + 1210 * 60000

    for (let pass = 0; pass < (i < 0 ? 1 : 3); pass++) {
      // NOAA solar position equations.
      const t = (at / dayMs + 2440587.5 - 2451545) / 36525
      const meanLong = ((280.46646 + t * (36000.76983 + t * 0.0003032)) % 360) * radians
      const anomaly = (357.52911 + t * (35999.05029 - t * 0.0001537)) * radians
      const eccentricity = 0.016708634 - t * (0.000042037 + t * 0.0000001267)
      const center =
        Math.sin(anomaly) * (1.914602 - t * (0.004817 + t * 0.000014)) +
        Math.sin(2 * anomaly) * (0.019993 - t * 0.000101) +
        Math.sin(3 * anomaly) * 0.000289
      const omega = (125.04 - 1934.136 * t) * radians
      const apparentLong = meanLong + (center - 0.00569 - 0.00478 * Math.sin(omega)) * radians
      const seconds = 21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))
      const obliquity = (23 + (26 + seconds / 60) / 60 + 0.00256 * Math.cos(omega)) * radians
      const declination = Math.asin(Math.sin(obliquity) * Math.sin(apparentLong))
      const y = Math.tan(obliquity / 2) ** 2
      // Equation of time, in minutes.
      const equation =
        (4 / radians) *
        (y * Math.sin(2 * meanLong) -
          2 * eccentricity * Math.sin(anomaly) +
          4 * eccentricity * y * Math.sin(anomaly) * Math.cos(2 * meanLong) -
          0.5 * y * y * Math.sin(4 * meanLong) -
          1.25 * eccentricity * eccentricity * Math.sin(2 * anomaly))
      const sinDec = Math.sin(declination)
      const cosDec = Math.cos(declination)

      if (i < 0) {
        const solarMinutes = (at - today * dayMs) / 60000 + equation + 4 * longitude
        const hourAngle = (solarMinutes / 4 - 180) * radians
        altitude = Math.asin(sinLat * sinDec + cosLat * cosDec * Math.cos(hourAngle)) / radians
        azimuth =
          Math.atan2(
            Math.sin(hourAngle),
            Math.cos(hourAngle) * sinLat - (sinDec / cosDec) * cosLat
          ) /
            radians +
          180
      } else {
        const horizon = Math.sin(-0.833 * radians)
        const halfDay = Math.acos((horizon - sinLat * sinDec) / (cosLat * cosDec)) / radians
        const noon = 720 - 4 * longitude - equation
        at = day * dayMs + (noon + side * 4 * halfDay) * 60000
        // East of north at sunrise, mirrored to the west at sunset. The last pass wins.
        const east = Math.acos((sinDec - sinLat * horizon) / (cosLat * Math.cos(0.833 * radians)))
        bearings[i] = side < 0 ? east / radians : 360 - east / radians
      }
    }

    if (i >= 0) crossings.push(at)
  }

  // Sunrises sit at even positions, sunsets at odd ones, in time order.
  let next = 1
  while (next < crossings.length - 1 && crossings[next] <= now) next++
  const start = crossings[next - 1]
  const rise = next % 2 === 1 ? next - 1 : next

  return {
    isDay: next % 2 === 1,
    progress: (now - start) / (crossings[next] - start),
    altitude,
    azimuth,
    riseAzimuth: bearings[rise],
    setAzimuth: bearings[next % 2 === 1 ? next : next - 1],
  }
}
