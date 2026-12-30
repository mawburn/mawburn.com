const POINTS = [
  'north',
  'northeast',
  'east',
  'southeast',
  'south',
  'southwest',
  'west',
  'northwest',
]

/** The nearest of eight points of the compass, for degrees clockwise from north. */
export const compassPoint = (degrees: number) => POINTS[Math.round(degrees / 45) % POINTS.length]
