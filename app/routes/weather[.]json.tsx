import { cacheHeaders, type CachePolicy } from '~/utils/cache'
import { fetchWeatherReport, isComplete } from '~/utils/weather-report'

const current: CachePolicy = { browserMaxAge: 300, edgeMaxAge: 600 }
/** Something is missing: ask again soon. */
const unavailable: CachePolicy = { browserMaxAge: 60, edgeMaxAge: 60 }

export async function loader() {
  const report = await fetchWeatherReport()

  return Response.json(report, {
    headers: cacheHeaders(isComplete(report) ? current : unavailable),
  })
}
