export type MoonState = {
  /** Upper limb above a flat horizon, allowing for refraction: published moonrise to moonset. */
  isUp: boolean
  /** While up, 0..1 from the last moonrise to the next moonset; while down, 0..1 from the last
   * moonset to the next moonrise. */
  progress: number
  /** Apparent altitude of the centre in degrees, as seen from Portland (parallax and refraction
   * included), negative below the horizon. */
  altitude: number
  /** Degrees clockwise from true north, 0..360. */
  azimuth: number
  /** Moonrise of the current pass, or the next one while down, in milliseconds since 1970. */
  riseTime: number
  /** Azimuth at that moonrise. */
  riseAzimuth: number
  /** Azimuth at moonset of that same pass. */
  setAzimuth: number
  /** Highest apparent altitude of that same pass, in degrees. */
  transitAltitude: number
  /** Lit fraction of the disc, 0..1. */
  illumination: number
  /** 0..1 through the lunation: 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter. */
  phase: number
  /** Which way the lit side faces on screen for someone in Portland looking at the moon: degrees
   * clockwise from straight up (towards the zenith) to the middle of the lit limb, 0..360. So 90
   * is lit on the right, 270 on the left. It is the parallactic angle minus the bright limb's
   * position angle; a disc drawn lit on top can be rotated by exactly this much. */
  brightLimbAngle: number
}

// Inlined into the page like `skyAt`: the body references nothing outside itself and declares no
// inner functions. The position is Meeus, Astronomical Algorithms, chapter 47, largest terms only.
export function moonAt(date: Date): MoonState {
  const rad = Math.PI / 180
  const sinLat = Math.sin(45.5152 * rad)
  const cosLat = Math.cos(45.5152 * rad)
  const now = date.getTime()
  const step = 1800000
  // Rows of: size, then multiples of D, M, M', F. Sizes are millionths of a degree.
  const longitudes = [
    6288774, 0, 0, 1, 0, 1274027, 2, 0, -1, 0, 658314, 2, 0, 0, 0, 213618, 0, 0, 2, 0, -185116, 0,
    1, 0, 0, -114332, 0, 0, 0, 2, 58793, 2, 0, -2, 0, 57066, 2, -1, -1, 0, 53322, 2, 0, 1, 0, 45758,
    2, -1, 0, 0, -40923, 0, 1, -1, 0, -34720, 1, 0, 0, 0, -30383, 0, 1, 1, 0, 15327, 2, 0, 0, -2,
    -12528, 0, 0, 1, 2, 10980, 0, 0, 1, -2, 10675, 4, 0, -1, 0, 10034, 0, 0, 3, 0,
  ]
  const latitudes = [
    5128122, 0, 0, 0, 1, 280602, 0, 0, 1, 1, 277693, 0, 0, 1, -1, 173237, 2, 0, 0, -1, 55413, 2, 0,
    -1, 1, 46271, 2, 0, -1, -1, 32573, 2, 0, 0, 1, 17198, 0, 0, 2, 1, 9266, 2, 0, 1, -1, 8822, 0, 0,
    2, -1,
  ]
  // Thousandths of a kilometre, taken with the cosine.
  const distances = [
    -20905355, 0, 0, 1, 0, -3699111, 2, 0, -1, 0, -2955968, 2, 0, 0, 0, -569925, 0, 0, 2, 0, 246158,
    2, 0, -2, 0, -204586, 2, -1, 0, 0, -170733, 2, 0, 1, 0, -152138, 2, -1, -1, 0,
  ]
  // Each moonrise and moonset found: its time, azimuth, and the highest altitude before it.
  const times: number[] = []
  const azimuths: number[] = []
  const peaks: number[] = []
  let peak = 0
  let lastHeight = 0
  let lastAltitude = 0
  let olderAltitude = 0
  let lastAzimuth = 0
  let isUp = false
  let altitude = 0
  let azimuth = 0
  let illumination = 0
  let phase = 0
  let brightLimbAngle = 0

  // Half hours from 20 before now to 36 after, enough for the pass after this one.
  for (let k = -40; k <= 72; k++) {
    const at = now + k * step
    // Days since J2000, and centuries of terrestrial time (about 69 s ahead).
    const days = at / 86400000 - 10957.5
    const t = (days + 0.0008) / 36525
    const d = (297.8501921 + 445267.1114034 * t) * rad
    const m = (357.5291092 + 35999.0502909 * t) * rad
    const mm = (134.9633964 + 477198.8675055 * t) * rad
    const f = (93.272095 + 483202.0175233 * t) * rad
    let lon = 0
    let lat = 0
    let distance = 385000.56

    for (let i = 0; i < longitudes.length; i += 5) {
      lon +=
        longitudes[i] *
        Math.sin(
          longitudes[i + 1] * d +
            longitudes[i + 2] * m +
            longitudes[i + 3] * mm +
            longitudes[i + 4] * f
        )
    }
    for (let i = 0; i < latitudes.length; i += 5) {
      lat +=
        latitudes[i] *
        Math.sin(
          latitudes[i + 1] * d + latitudes[i + 2] * m + latitudes[i + 3] * mm + latitudes[i + 4] * f
        )
    }
    for (let i = 0; i < distances.length; i += 5) {
      distance +=
        (distances[i] / 1000) *
        Math.cos(
          distances[i + 1] * d + distances[i + 2] * m + distances[i + 3] * mm + distances[i + 4] * f
        )
    }
    lon = (218.3164477 + 481267.88123421 * t + lon / 1e6) * rad
    lat = (lat / 1e6) * rad

    const tilt = (23.4393 - 0.013 * t) * rad
    const ra = Math.atan2(
      Math.sin(lon) * Math.cos(tilt) - Math.tan(lat) * Math.sin(tilt),
      Math.cos(lon)
    )
    const dec = Math.asin(
      Math.sin(lat) * Math.cos(tilt) + Math.cos(lat) * Math.sin(tilt) * Math.sin(lon)
    )
    const hour = (280.46061837 + 360.98564736629 * days - 122.6784) * rad - ra
    const geocentric = Math.asin(sinLat * Math.sin(dec) + cosLat * Math.cos(dec) * Math.cos(hour))
    const parallax = Math.asin(6378.14 / distance)
    const trueAltitude = (geocentric - parallax * Math.cos(geocentric)) / rad
    // Positive while the upper limb shows: 34' of refraction plus the moon's radius.
    const height = trueAltitude + 0.5667 + (0.2725 * parallax) / rad
    const bent = Math.max(trueAltitude, -1)
    const apparent = trueAltitude + 1.02 / 60 / Math.tan((bent + 10.3 / (bent + 5.11)) * rad)
    const bearing =
      Math.atan2(Math.sin(hour), Math.cos(hour) * sinLat - Math.tan(dec) * cosLat) / rad + 180

    // A parabola through the last three samples gives the height of the transit.
    if (k > -39 && lastAltitude >= olderAltitude && lastAltitude > apparent) {
      peak =
        lastAltitude -
        (olderAltitude - apparent) ** 2 / (8 * (olderAltitude - 2 * lastAltitude + apparent))
    }
    if (k > -40 && height > 0 !== lastHeight > 0) {
      const part = lastHeight / (lastHeight - height)
      times.push(at - step + part * step)
      azimuths.push(lastAzimuth + part * (bearing - lastAzimuth))
      peaks.push(peak)
    }

    if (k === 0) {
      const anomaly = (357.52911 + 35999.05029 * t) * rad
      const sun =
        (280.46646 +
          36000.76983 * t +
          1.9146 * Math.sin(anomaly) +
          0.02 * Math.sin(2 * anomaly) -
          0.0057) *
        rad
      const sunRa = Math.atan2(Math.cos(tilt) * Math.sin(sun), Math.cos(sun))
      const sunDec = Math.asin(Math.sin(tilt) * Math.sin(sun))
      const limb = Math.atan2(
        Math.cos(sunDec) * Math.sin(sunRa - ra),
        Math.sin(sunDec) * Math.cos(dec) - Math.cos(sunDec) * Math.sin(dec) * Math.cos(sunRa - ra)
      )
      const parallactic = Math.atan2(
        Math.sin(hour),
        (sinLat / cosLat) * Math.cos(dec) - Math.sin(dec) * Math.cos(hour)
      )
      isUp = height > 0
      altitude = apparent
      azimuth = bearing
      illumination = (1 - Math.cos(lat) * Math.cos(lon - sun)) / 2
      phase = (((((lon - sun) / rad) % 360) + 360) % 360) / 360
      brightLimbAngle = ((parallactic - limb) / rad + 720) % 360
    }

    lastHeight = height
    olderAltitude = lastAltitude
    lastAltitude = apparent
    lastAzimuth = bearing
  }

  let next = 1
  while (next < times.length - 1 && times[next] <= now) next++
  const rise = isUp ? next - 1 : next

  return {
    isUp,
    progress: (now - times[next - 1]) / (times[next] - times[next - 1]),
    altitude,
    azimuth,
    riseTime: times[rise],
    riseAzimuth: azimuths[rise],
    setAzimuth: azimuths[rise + 1],
    transitAltitude: peaks[rise + 1],
    illumination,
    phase,
    brightLimbAngle,
  }
}

/** The phase in words. */
export function describeMoon({ phase, illumination }: MoonState) {
  if (illumination < 0.02) return 'New moon'
  if (illumination > 0.975) return 'Full moon'
  if (phase > 0.22 && phase < 0.28) return 'First quarter moon'
  if (phase > 0.72 && phase < 0.78) return 'Last quarter moon'
  const shape = phase < 0.25 || phase > 0.75 ? 'crescent' : 'gibbous'
  return `${phase < 0.5 ? 'Waxing' : 'Waning'} ${shape} moon`
}
