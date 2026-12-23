import { cacheHeaders, type CachePolicy } from '~/utils/cache'
import { fetchPortlandWeather } from '~/utils/weather'

const current: CachePolicy = { browserMaxAge: 300, edgeMaxAge: 600 }
/** No reading: ask again soon. */
const unavailable: CachePolicy = { browserMaxAge: 60, edgeMaxAge: 60 }

export async function loader() {
  const weather = await fetchPortlandWeather()

  return Response.json({ weather }, { headers: cacheHeaders(weather ? current : unavailable) })
}
