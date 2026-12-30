import { fetchPortlandAirQuality } from '~/utils/air-quality'
import { fetchPortlandForecast, type Forecast } from '~/utils/forecast'
import { fetchPortlandWeather, type Weather } from '~/utils/weather'

/** Each part is null when unavailable. */
export type WeatherReport = {
  weather: Weather | null
  forecast: Forecast | null
  /** The US air quality index. */
  airQuality: number | null
}

export const NO_REPORT: WeatherReport = { weather: null, forecast: null, airQuality: null }

export async function fetchWeatherReport(): Promise<WeatherReport> {
  const [weather, forecast, airQuality] = await Promise.all([
    fetchPortlandWeather(),
    fetchPortlandForecast(),
    fetchPortlandAirQuality(),
  ])
  return { weather, forecast, airQuality }
}

/** The page does well without the air quality. */
export const isComplete = ({ weather, forecast }: WeatherReport) =>
  weather !== null && forecast !== null
