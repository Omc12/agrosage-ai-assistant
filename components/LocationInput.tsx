import React, { useState } from 'react';
import { MapPin, Search } from 'lucide-react';

interface LocationInputProps {
  onLocationSubmit: (city: string) => void;
  error: string;
}

const LocationInput: React.FC<LocationInputProps> = ({ onLocationSubmit, error }) => {
  const [city, setCity] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (city) {
      onLocationSubmit(city);
    }
  };

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm p-8 rounded-2xl shadow-lg ring-1 ring-white/10 max-w-md mx-auto text-center">
      <MapPin className="w-12 h-12 text-emerald-400 mx-auto mb-4" />
      <h2 className="text-2xl font-bold text-white mb-2">Enter Your Location</h2>
      <p className="text-gray-300 mb-6">
        We couldn't detect your location. Please enter your city to get local conditions.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="relative">
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g., San Francisco, Nairobi"
            className="w-full px-4 py-3 pl-10 border border-gray-600/50 rounded-lg shadow-sm focus:ring-emerald-500 focus:border-emerald-500 transition bg-gray-900/70 text-white placeholder-gray-500"
            required
          />
           <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
        </div>
        
        {error && <p className="text-red-400 text-sm">{error}</p>}
        
        <button
          type="submit"
          className="w-full flex justify-center items-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-base font-medium text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-emerald-500 transition-colors"
        >
          Get Weather Data
        </button>
      </form>
    </div>
  );
};

export default LocationInput;