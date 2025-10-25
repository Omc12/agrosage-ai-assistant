import React, { useState, useEffect, useCallback } from 'react';
import { getWeatherData, geocodeLocation } from './services/weatherService';
import { getFarmingRecommendations } from './services/geminiService';
import type { WeatherData, AirQualityData, HistoricalWeatherData, SoilHealthData } from './types';
import WeatherDisplay from './components/WeatherDisplay';
import RecommendationDisplay from './components/RecommendationDisplay';
import UserInputForm from './components/UserInputForm';
import LocationInput from './components/LocationInput';
import { Loader, Leaf } from 'lucide-react';

const App: React.FC = () => {
  const [location, setLocation] = useState<{ lat: number; lon: number; name?: string } | null>(null);
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [historicalData, setHistoricalData] = useState<HistoricalWeatherData | null>(null);
  const [airQuality, setAirQuality] = useState<AirQualityData | null>(null);
  const [soilHealthData, setSoilHealthData] = useState<SoilHealthData>({});
  const [recommendation, setRecommendation] = useState<string>('');
  const [isLoadingLocation, setIsLoadingLocation] = useState<boolean>(true);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isChangingLocation, setIsChangingLocation] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [locationError, setLocationError] = useState<string>('');

  const fetchWeatherForLocation = useCallback(async (lat: number, lon: number, name?: string) => {
    try {
      setLocationError('');
      setIsLoadingLocation(true);
      const { weather, airQuality, historical } = await getWeatherData(lat, lon);
      setWeatherData(weather);
      setAirQuality(airQuality);
      setHistoricalData(historical);
      setLocation({ lat, lon, name });
      setRecommendation(''); // Clear old recommendations
      setSoilHealthData({}); // Clear soil data on location change
    } catch (err) {
      setLocationError('Failed to fetch weather data for the location. Please try another city.');
      console.error(err);
    } finally {
      setIsLoadingLocation(false);
    }
  }, []);

  const handleManualLocation = async (city: string) => {
    try {
      const geoResult = await geocodeLocation(city);
      await fetchWeatherForLocation(geoResult.latitude, geoResult.longitude, geoResult.name);
      setIsChangingLocation(false); // Hide location input after successful fetch
    } catch (err) {
      setLocationError(`Could not find location "${city}". Please check the spelling and try again.`);
    }
  };

  const fetchInitialLocation = useCallback(async () => {
    setIsLoadingLocation(true);
    setLocationError('');
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 });
      });
      const { latitude: lat, longitude: lon } = position.coords;
      await fetchWeatherForLocation(lat, lon, 'Your Current Location');
    } catch (err) {
      setLocationError('Could not get location automatically. Please enter your city manually.');
      console.error(err);
    } finally {
      setIsLoadingLocation(false);
    }
  }, [fetchWeatherForLocation]);

  useEffect(() => {
    fetchInitialLocation();
  }, [fetchInitialLocation]);

  const handleGetRecommendations = async (cropName: string, hasDisease: boolean, diseaseName: string, pestResistance: string, diseaseDetails: string, soilHealth: SoilHealthData) => {
    if (!cropName || !location || !weatherData || !airQuality || !historicalData) {
      setError('Please fill in all fields and ensure location/weather data is loaded.');
      return;
    }
    setIsGenerating(true);
    setError('');
    setRecommendation('');
    setSoilHealthData(soilHealth);

    try {
      const response = await getFarmingRecommendations({
        location,
        weatherData,
        historicalData,
        airQuality,
        cropName,
        hasDisease,
        diseaseName,
        pestResistance,
        diseaseDetails,
        soilHealthData: soilHealth,
      });
      setRecommendation(response);
    } catch (err)
 {
      setError('Failed to get recommendations from AI. Please try again.');
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };
  
  const handleChangeLocation = () => {
    setIsChangingLocation(true);
    setRecommendation('');
  };

  const renderContent = () => {
    if (isLoadingLocation) {
       return (
        <div className="flex flex-col items-center justify-center h-64 bg-gray-800/20 rounded-2xl p-8">
          <Loader className="animate-spin text-emerald-400" size={48} />
          <p className="mt-4 text-lg text-gray-300">Fetching local data...</p>
        </div>
      );
    }

    if (isChangingLocation || (locationError && !location)) {
      return <LocationInput onLocationSubmit={handleManualLocation} error={locationError} />;
    }

    if (weatherData && airQuality && location) {
      return (
        <>
            <WeatherDisplay weather={weatherData} airQuality={airQuality} location={location} onChangeLocation={handleChangeLocation} soilHealth={soilHealthData} />
            <UserInputForm onSubmit={handleGetRecommendations} isGenerating={isGenerating} />
            <RecommendationDisplay recommendation={recommendation} isGenerating={isGenerating} />
            {error && (
                <div className="mt-4 bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg relative" role="alert">
                    <strong className="font-bold">Oops! </strong>
                    <span className="block sm:inline">{error}</span>
                </div>
            )}
        </>
      );
    }
    
    return null;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 via-emerald-950 to-gray-900 text-white font-sans p-4 sm:p-6 md:p-8">
      <div className="container mx-auto max-w-3xl">
        <header className="text-center mb-8 md:mb-12">
           <div className="inline-flex items-center gap-3">
              <Leaf className="w-8 h-8 text-emerald-400" />
              <h1 className="text-3xl md:text-4xl font-bold text-white tracking-tight">AgroSage AI Assistant</h1>
           </div>
          <p className="text-md text-emerald-400/70 mt-2">Your AI-powered guide to smarter farming</p>
        </header>
        <main className="space-y-8">
          {renderContent()}
        </main>
      </div>
    </div>
  );
};

export default App;