const TIME_ZONE = 'America/Los_Angeles'

// `undefined` locale = the visitor's browser locale (12/24h etc.).
const visitorFormat = new Intl.DateTimeFormat(undefined, {
  timeZone: TIME_ZONE,
  timeStyle: 'short',
})
const machineFormat = new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, timeStyle: 'short' })

/** The time in Portland, as the visitor writes times. */
export const formatPortlandTime = (date: Date) => visitorFormat.format(date)

/** The same as "17:42", for the `dateTime` attribute. */
export const portlandDateTime = (date: Date) => machineFormat.format(date)
