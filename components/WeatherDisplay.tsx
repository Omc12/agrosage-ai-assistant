import React from 'react';
import type { WeatherData, AirQualityData, SoilHealthData } from '../types';
import { Thermometer, Droplets, Wind, MapPin, Gauge, Edit2, Sprout, Waves, TestTube, Nut, Layers } from 'lucide-react';

interface WeatherDisplayProps {
  weather: WeatherData;
  airQuality: AirQualityData;
  location: { lat: number; lon: number; name?: string };
  onChangeLocation: () => void;
  soilHealth?: SoilHealthData;
}

const WeatherMetric: React.FC<{ icon: React.ReactNode; label: string; value: string | number; unit: string; colorClass?: string }> = ({ icon, label, value, unit, colorClass = 'text-white' }) => (
    <div className="flex items-center gap-3">
        <div className="bg-gray-700/50 p-2 rounded-full">{icon}</div>
        <div>
            <p className="text-sm text-gray-400">{label}</p>
            <p className={`font-bold text-lg ${colorClass}`}>{value} <span className="text-sm font-normal text-gray-400">{unit}</span></p>
        </div>
    </div>
);

const WeatherDisplay: React.FC<WeatherDisplayProps> = ({ weather, airQuality, location, onChangeLocation, soilHealth }) => {
  const getAqiQuality = (aqi: number) => {
    if (aqi <= 50) return { text: 'Good', color: 'text-green-400' };
    if (aqi <= 100) return { text: 'Moderate', color: 'text-yellow-400' };
    if (aqi <= 150) return { text: 'Unhealthy for Sensitive', color: 'text-orange-400' };
    if (aqi <= 200) return { text: 'Unhealthy', color: 'text-red-400' };
    if (aqi <= 300) return { text: 'Very Unhealthy', color: 'text-purple-400' };
    return { text: 'Hazardous', color: 'text-red-500' };
  };

  const aqiInfo = getAqiQuality(airQuality.us_aqi);
  const hasSoilData = soilHealth && Object.values(soilHealth).some(v => v !== undefined && v !== null && v !== '');

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm p-4 sm:p-6 rounded-2xl shadow-lg ring-1 ring-white/10">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
            <div>
                 <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-400 mb-1">Step 1: Environmental Conditions</h2>
                <div className="flex items-center text-gray-300">
                    <MapPin className="w-5 h-5 mr-2 text-gray-400 flex-shrink-0" />
                    <span className="text-lg font-semibold truncate">{location.name || `Lat: ${location.lat.toFixed(2)}, Lon: ${location.lon.toFixed(2)}`}</span>
                </div>
            </div>
            <button 
              onClick={onChangeLocation} 
              className="mt-2 sm:mt-0 text-sm flex items-center px-3 py-1.5 rounded-md bg-gray-700/60 hover:bg-gray-700 transition-colors text-emerald-400 font-semibold"
            >
                <Edit2 className="w-4 h-4 mr-2" />
                Change Location
            </button>
        </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-2 text-left">
        <WeatherMetric icon={<Thermometer size={22} className="text-red-400" />} label="Air Temp" value={weather.temperature_2m.toFixed(1)} unit="°C" />
        <WeatherMetric icon={<Droplets size={22} className="text-blue-400" />} label="Humidity" value={weather.relative_humidity_2m.toFixed(0)} unit="%" />
        <WeatherMetric icon={<Wind size={22} className="text-gray-400" />} label="Wind" value={weather.wind_speed_10m.toFixed(1)} unit="km/h" />
        <WeatherMetric icon={<Gauge size={22} className={aqiInfo.color} />} label="US AQI" value={airQuality.us_aqi} unit={aqiInfo.text} colorClass={aqiInfo.color} />
        <WeatherMetric icon={<Sprout size={22} className="text-lime-400" />} label="Soil Temp" value={weather.soil_temperature_0cm.toFixed(1)} unit="°C" />
        <WeatherMetric icon={<Waves size={22} className="text-cyan-400" />} label="Soil Moisture" value={weather.soil_moisture_0_to_1cm.toFixed(3)} unit="m³/m³" />
      </div>

       {hasSoilData && (
        <>
            <hr className="my-4 border-gray-700/60" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-400/80 mb-3">Soil Health</h3>
             <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-2 text-left">
                {soilHealth.ph && <WeatherMetric icon={<TestTube size={22} className="text-indigo-400" />} label="Soil pH" value={soilHealth.ph.toFixed(1)} unit="" />}
                {soilHealth.nitrogen && <WeatherMetric icon={<Nut size={22} className="text-orange-400" />} label="Nitrogen (N)" value={soilHealth.nitrogen} unit="ppm" />}
                {soilHealth.phosphorus && <WeatherMetric icon={<Nut size={22} className="text-rose-400" />} label="Phosphorus (P)" value={soilHealth.phosphorus} unit="ppm" />}
                {soilHealth.potassium && <WeatherMetric icon={<Nut size={22} className="text-yellow-400" />} label="Potassium (K)" value={soilHealth.potassium} unit="ppm" />}
                {soilHealth.organicMatter && <WeatherMetric icon={<Layers size={22} className="text-amber-500" />} label="Organic Matter" value={soilHealth.organicMatter.toFixed(1)} unit="%" />}
            </div>
        </>
      )}

    </div>
  );
};

export default WeatherDisplay;