import type { WeatherData, AirQualityData, GeocodingResult, HistoricalWeatherData } from '../types';

export async function getWeatherData(lat: number, lon: number): Promise<{ weather: WeatherData; airQuality: AirQualityData; historical: HistoricalWeatherData }> {
  // Get today's date and the date 3 years ago for the historical data query
  const endDate = new Date();
  const startDate = new Date();
  startDate.setDate(endDate.getDate() - (365 * 3));
  
  const formatDate = (date: Date) => date.toISOString().split('T')[0];
  const formattedStartDate = formatDate(startDate);
  const formattedEndDate = formatDate(endDate);

  const currentParams = [
    'temperature_2m', 'relative_humidity_2m', 'precipitation', 'wind_speed_10m',
    'apparent_temperature', 'soil_temperature_0cm', 'soil_moisture_0_to_1cm',
    'shortwave_radiation', 'et0_fao_evapotranspiration', 'vapour_pressure_deficit'
  ].join(',');
  const historicalParams = [
    'temperature_2m_max', 'temperature_2m_min', 'precipitation_sum',
    'shortwave_radiation_sum', 'et0_fao_evapotranspiration_sum', 'vapour_pressure_deficit_max'
  ].join(',');
  const airQualityParams = [
    'european_aqi', 'us_aqi', 'carbon_monoxide', 'nitrogen_dioxide',
    'sulphur_dioxide', 'ozone', 'pm2_5', 'pm10', 'dust'
  ].join(',');

  const currentUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=${currentParams}`;
  const historicalUrl = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${formattedStartDate}&end_date=${formattedEndDate}&daily=${historicalParams}`;
  const airQualityUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=${airQualityParams}`;


  try {
    const [currentResponse, historicalResponse, airQualityResponse] = await Promise.all([
      fetch(currentUrl),
      fetch(historicalUrl),
      fetch(airQualityUrl),
    ]);

    if (!currentResponse.ok || !historicalResponse.ok || !airQualityResponse.ok) {
        if (!currentResponse.ok) console.error("Current weather fetch failed:", await currentResponse.text());
        if (!historicalResponse.ok) console.error("Historical weather fetch failed:", await historicalResponse.text());
        if (!airQualityResponse.ok) console.error("Air quality fetch failed:", await airQualityResponse.text());
        throw new Error('Failed to fetch environmental data');
    }

    const currentJson = await currentResponse.json();
    const historicalJson = await historicalResponse.json();
    const airQualityJson = await airQualityResponse.json();

    return {
      weather: currentJson.current as WeatherData,
      airQuality: airQualityJson.current as AirQualityData,
      historical: { daily: historicalJson.daily } as HistoricalWeatherData,
    };
  } catch (error) {
    console.error("Error fetching weather or air quality data:", error);
    throw error;
  }
}

export async function geocodeLocation(query: string): Promise<GeocodingResult> {
    const geocodeUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`;

    try {
        const response = await fetch(geocodeUrl);
        if (!response.ok) {
            throw new Error('Failed to fetch geocoding data');
        }
        const data = await response.json();
        if (!data.results || data.results.length === 0) {
            throw new Error('Location not found');
        }
        return data.results[0] as GeocodingResult;
    } catch (error) {
        console.error("Error geocoding location:", error);
        throw error;
    }
}