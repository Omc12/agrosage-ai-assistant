export interface WeatherData {
  temperature_2m: number;
  relative_humidity_2m: number;
  precipitation: number;
  wind_speed_10m: number;
  apparent_temperature: number;
  soil_temperature_0cm: number;
  soil_moisture_0_to_1cm: number;
  shortwave_radiation: number;
  et0_fao_evapotranspiration: number;
  vapour_pressure_deficit: number;
}

export interface HistoricalWeatherData {
  daily: {
    time: string[];
    temperature_2m_max: (number | null)[];
    temperature_2m_min: (number | null)[];
    precipitation_sum: (number | null)[];
    shortwave_radiation_sum: (number | null)[];
    et0_fao_evapotranspiration_sum: (number | null)[];
    vapour_pressure_deficit_max: (number | null)[];
  }
}

export interface AirQualityData {
  european_aqi: number;
  us_aqi: number;
  carbon_monoxide: number;
  nitrogen_dioxide: number;
  sulphur_dioxide: number;
  ozone: number;
  pm2_5: number;
  pm10: number;
  dust: number;
}

export interface SoilHealthData {
  ph?: number;
  nitrogen?: number;
  phosphorus?: number;
  potassium?: number;
  organicMatter?: number;
}

export interface ChemicalRecommendation {
  productName: string;
  type: string;
  notes: string;
}

export interface RecommendationParams {
  location: { lat: number; lon: number; name?: string };
  weatherData: WeatherData;
  historicalData: HistoricalWeatherData;
  airQuality: AirQualityData;
  cropName: string;
  hasDisease: boolean;
  diseaseName: string;
  pestResistance: string;
  diseaseDetails: string;
  soilHealthData: SoilHealthData;
}

export interface GeocodingResult {
  latitude: number;
  longitude: number;
  name: string;
  country: string;
}