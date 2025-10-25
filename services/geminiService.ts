import { GoogleGenAI } from "@google/genai";
import type { RecommendationParams, HistoricalWeatherData, SoilHealthData } from '../types';

const compileHistoricalWeather = (historical: HistoricalWeatherData): string => {
  if (!historical.daily || historical.daily.time.length < 365 * 2) { // Check for at least 2 years of data
    return 'Insufficient historical data for multi-year climate analysis (requires at least 2 years).';
  }

  const { 
    time, 
    temperature_2m_max: maxTemps, 
    temperature_2m_min: minTemps, 
    precipitation_sum: precip,
    shortwave_radiation_sum: radiation,
    et0_fao_evapotranspiration_sum: evapotranspiration,
    vapour_pressure_deficit_max: vpd
  } = historical.daily;

  const monthlyTotals: { [key: string]: { 
      maxTemps: number[], 
      minTemps: number[], 
      totalPrecip: number,
      totalRadiation: number,
      totalEvapotranspiration: number,
      maxVpds: number[]
  } } = {};

  time.forEach((dateStr, i) => {
    const yearMonth = dateStr.substring(0, 7); // YYYY-MM
    if (!monthlyTotals[yearMonth]) {
      monthlyTotals[yearMonth] = { 
          maxTemps: [], minTemps: [], totalPrecip: 0, 
          totalRadiation: 0, totalEvapotranspiration: 0, maxVpds: [] 
      };
    }
    if (maxTemps[i] !== null) monthlyTotals[yearMonth].maxTemps.push(maxTemps[i] as number);
    if (minTemps[i] !== null) monthlyTotals[yearMonth].minTemps.push(minTemps[i] as number);
    if (precip[i] !== null) monthlyTotals[yearMonth].totalPrecip += precip[i] as number;
    if (radiation[i] !== null) monthlyTotals[yearMonth].totalRadiation += radiation[i] as number;
    if (evapotranspiration[i] !== null) monthlyTotals[yearMonth].totalEvapotranspiration += evapotranspiration[i] as number;
    if (vpd[i] !== null) monthlyTotals[yearMonth].maxVpds.push(vpd[i] as number);
  });

  const monthlySummaries = Object.entries(monthlyTotals).map(([yearMonth, data]) => {
    const avgMaxTemp = data.maxTemps.reduce((a, b) => a + b, 0) / (data.maxTemps.length || 1);
    const avgMinTemp = data.minTemps.reduce((a, b) => a + b, 0) / (data.minTemps.length || 1);
    const avgVpd = data.maxVpds.reduce((a, b) => a + b, 0) / (data.maxVpds.length || 1);
    return {
      monthIndex: new Date(yearMonth + '-02').getMonth(), // 0-11
      avgMaxTemp,
      avgMinTemp,
      totalPrecip: data.totalPrecip,
      totalRadiation: data.totalRadiation,
      totalEvapotranspiration: data.totalEvapotranspiration,
      avgVpd
    };
  });

  const longTermAggregates: { [key: number]: { 
      avgMaxTemps: number[], 
      avgMinTemps: number[], 
      totalPrecips: number[],
      totalRadiations: number[],
      totalEvapotranspirations: number[],
      avgVpds: number[]
   } } = Array.from({ length: 12 }, () => ({ 
       avgMaxTemps: [], avgMinTemps: [], totalPrecips: [], 
       totalRadiations: [], totalEvapotranspirations: [], avgVpds: [] 
    }));

  monthlySummaries.forEach(summary => {
    longTermAggregates[summary.monthIndex].avgMaxTemps.push(summary.avgMaxTemp);
    longTermAggregates[summary.monthIndex].avgMinTemps.push(summary.avgMinTemp);
    longTermAggregates[summary.monthIndex].totalPrecips.push(summary.totalPrecip);
    longTermAggregates[summary.monthIndex].totalRadiations.push(summary.totalRadiation);
    longTermAggregates[summary.monthIndex].totalEvapotranspirations.push(summary.totalEvapotranspiration);
    longTermAggregates[summary.monthIndex].avgVpds.push(summary.avgVpd);
  });
  
  const longTermStats = Object.values(longTermAggregates).map((data, index) => {
    const avgMaxTemp = data.avgMaxTemps.reduce((a, b) => a + b, 0) / (data.avgMaxTemps.length || 1);
    const avgMinTemp = data.avgMinTemps.reduce((a, b) => a + b, 0) / (data.avgMinTemps.length || 1);
    const avgTotalPrecip = data.totalPrecips.reduce((a, b) => a + b, 0) / (data.totalPrecips.length || 1);
    const avgTotalRadiation = data.totalRadiations.reduce((a, b) => a + b, 0) / (data.totalRadiations.length || 1);
    const avgTotalEvapotranspiration = data.totalEvapotranspirations.reduce((a, b) => a + b, 0) / (data.totalEvapotranspirations.length || 1);
    const avgVpd = data.avgVpds.reduce((a, b) => a + b, 0) / (data.avgVpds.length || 1);
    return { 
        monthIndex: index, avgMaxTemp, avgMinTemp, avgTotalPrecip,
        avgTotalRadiation, avgTotalEvapotranspiration, avgVpd
    };
  });

  const hottestMonth = longTermStats.reduce((prev, curr) => (curr.avgMaxTemp > prev.avgMaxTemp ? curr : prev));
  const coldestMonth = longTermStats.reduce((prev, curr) => (curr.avgMinTemp < prev.avgMinTemp ? curr : prev));
  const wettestMonth = longTermStats.reduce((prev, curr) => (curr.avgTotalPrecip > prev.avgTotalPrecip ? curr : prev));
  const driestMonth = longTermStats.reduce((prev, curr) => (curr.avgTotalPrecip < prev.avgTotalPrecip ? curr : prev));
  const sunniestMonth = longTermStats.reduce((prev, curr) => (curr.avgTotalRadiation > prev.avgTotalRadiation ? curr : prev));
  const highestWaterLossMonth = longTermStats.reduce((prev, curr) => (curr.avgTotalEvapotranspiration > prev.avgTotalEvapotranspiration ? curr : prev));

  const last30DaysData = {
    maxTemps: (maxTemps.slice(-30).filter(t => t !== null) as number[]),
    precip: (precip.slice(-30).filter(p => p !== null) as number[]),
  };
  const last30DaysAvgMaxTemp = last30DaysData.maxTemps.reduce((a, b) => a + b, 0) / (last30DaysData.maxTemps.length || 1);
  const last30DaysTotalPrecip = last30DaysData.precip.reduce((a, b) => a + b, 0);
  
  const currentMonthIndex = new Date().getMonth();
  const referenceMonthStats = longTermStats[currentMonthIndex];
  
  let recentTempComparison = "normal for this time of year";
  if (last30DaysAvgMaxTemp > referenceMonthStats.avgMaxTemp + 2) recentTempComparison = `significantly warmer than the long-term average of ${referenceMonthStats.avgMaxTemp.toFixed(1)}°C`;
  if (last30DaysAvgMaxTemp < referenceMonthStats.avgMaxTemp - 2) recentTempComparison = `significantly cooler than the long-term average of ${referenceMonthStats.avgMaxTemp.toFixed(1)}°C`;
  
  let recentPrecipComparison = "normal for this time of year";
  if (referenceMonthStats.avgTotalPrecip > 5 && last30DaysTotalPrecip > referenceMonthStats.avgTotalPrecip * 1.5) recentPrecipComparison = "wetter than the long-term average";
  if (last30DaysTotalPrecip < referenceMonthStats.avgTotalPrecip * 0.5) recentPrecipComparison = "drier than the long-term average";

  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const getMonthName = (monthIndex: number) => monthNames[monthIndex];

  return `
- **Multi-Year Climate Profile:**
  - **Temperature Extremes:** Hottest in ${getMonthName(hottestMonth.monthIndex)} (${hottestMonth.avgMaxTemp.toFixed(1)}°C), Coldest in ${getMonthName(coldestMonth.monthIndex)} (${coldestMonth.avgMinTemp.toFixed(1)}°C).
  - **Precipitation Extremes:** Wettest in ${getMonthName(wettestMonth.monthIndex)} (~${wettestMonth.avgTotalPrecip.toFixed(0)} mm/month), Driest in ${getMonthName(driestMonth.monthIndex)} (~${driestMonth.avgTotalPrecip.toFixed(0)} mm/month).
  - **Sunlight & Energy:** Highest solar energy in ${getMonthName(sunniestMonth.monthIndex)}.
  - **Water & Plant Stress:** Highest water loss (evapotranspiration) and potential plant stress (VPD) in ${getMonthName(highestWaterLossMonth.monthIndex)}.
- **Recent 30-Day Trend Analysis:**
  - **Temperature:** The last month has been **${recentTempComparison}**.
  - **Precipitation:** The last month has been **${recentPrecipComparison}**.
  `;
};

const formatSoilHealth = (soil: SoilHealthData): string => {
    const entries = [
        soil.ph && `pH: ${soil.ph}`,
        soil.nitrogen && `Nitrogen: ${soil.nitrogen} ppm`,
        soil.phosphorus && `Phosphorus: ${soil.phosphorus} ppm`,
        soil.potassium && `Potassium: ${soil.potassium} ppm`,
        soil.organicMatter && `Organic Matter: ${soil.organicMatter}%`
    ].filter(Boolean); // Remove any undefined/null entries

    if (entries.length === 0) {
        return 'Not specified';
    }

    return '\n    - ' + entries.join('\n    - ');
};

const buildPrompt = (params: RecommendationParams): string => {
  const { location, weatherData, historicalData, airQuality, cropName, hasDisease, diseaseName, pestResistance, diseaseDetails, soilHealthData } = params;

  const diseaseStatusString = hasDisease 
    ? `Affected by: ${diseaseName}` 
    : 'Appears healthy';
    
  const diseaseDetailsString = hasDisease && diseaseDetails 
    ? `\n    - **Observed Symptoms:** ${diseaseDetails}`
    : '';

  return `
    You are an expert agronomist and agricultural scientist AI assistant named AgroSage. Your recommendations must be strategic, taking into account both long-term climate patterns and recent weather anomalies. Your goal is to provide a prioritized, actionable, and easy-to-understand farming action plan.

    **Farming Context:**
    - **Location:** ${location.name ? location.name + ` (Lat: ${location.lat.toFixed(4)}, Lon: ${location.lon.toFixed(4)})` : `Lat: ${location.lat.toFixed(4)}, Lon: ${location.lon.toFixed(4)}`}
    - **Crop Name:** ${cropName}
    - **Disease Status:** ${diseaseStatusString}${diseaseDetailsString}
    - **Known Pest Resistance:** ${pestResistance || 'Not specified'}
    - **Soil Health Data:** ${formatSoilHealth(soilHealthData)}

    **Long-Term Climate Profile (Last 3 Years) & Recent Trends:**
    ${compileHistoricalWeather(historicalData)}
    - **Detailed Current Conditions:**
      - **Air:** ${weatherData.temperature_2m}°C (feels like ${weatherData.apparent_temperature}°C), ${weatherData.relative_humidity_2m}% humidity.
      - **Soil:** ${weatherData.soil_temperature_0cm}°C temperature, ${weatherData.soil_moisture_0_to_1cm.toFixed(3)} m³/m³ moisture content.
      - **Atmosphere:** ${weatherData.shortwave_radiation} W/m² solar radiation, ${weatherData.et0_fao_evapotranspiration} mm evapotranspiration, ${weatherData.vapour_pressure_deficit} kPa vapor pressure deficit.
      - **Air Quality:** US AQI of ${airQuality.us_aqi} (PM2.5: ${airQuality.pm2_5} µg/m³, Dust: ${airQuality.dust} µg/m³).

    **Your Task:**
    Based on the **long-term climate profile, recent trends, and the detailed current conditions**, generate a concise and direct farming plan. The plan should be seasonally appropriate for the location's climate. The most important section is chemical recommendations, which MUST come first. Use Markdown for formatting.

    ---

    **Priority 0: Chemical & Product Recommendations**
    For the recommended chemicals, provide your response **ONLY** inside a single JSON code block. The JSON should be an array of objects, where each object has "productName", "type", and "notes" (a brief 1-sentence description) as keys. Example:
    \`\`\`json
    [
      {
        "productName": "Copper Oxychloride",
        "type": "Fungicide",
        "notes": "Effective against fungal and bacterial diseases. Apply as a foliar spray."
      },
      {
        "productName": "Neem Oil",
        "type": "Organic Insecticide/Fungicide",
        "notes": "Broad-spectrum control for pests like aphids and mites. Also controls powdery mildew."
      }
    ]
    \`\`\`
    
    **Priority 1: Pest & Disease Control Actions**
    - ${hasDisease 
      ? `List brief, non-chemical actions for **${diseaseName}** (e.g., 'Prune and destroy affected leaves', 'Increase air circulation') that are relevant to the climate.` 
      : `List brief, preventative actions (e.g., 'Scout for pests common in this climate', 'Sterilize tools').`}
    
    **Priority 2: Nutrient Management Actions**
    - List brief nutrient points considering the season, recent rainfall, and **especially the provided soil health data** (e.g., 'Apply slow-release nitrogen for sustained growth', 'Supplement with micronutrients if recent rains caused leaching').

    **Priority 3: Irrigation & Water Management Actions**
    - List brief watering instructions based on the climate profile (e.g., 'Plan for drip irrigation during the upcoming dry season', 'Water deeply but infrequently').

    **Priority 4: General Seasonal Actions**
    - List brief actions relevant to the current season (e.g., 'Prepare for frost protection as colder months approach', 'Mulch soil to conserve moisture for the hot season').

    ---

    **Comprehensive Summary & Rationale**
    - Provide a brief summary (3-4 key bullet points max) explaining the reasoning for the plan based on the long-term climate and recent trends. Keep it short.

    **Prioritized Action Checklist (Next 7 Days)**
    - Conclude with a checklist of the top 3 most urgent actions for the coming week. Be extremely brief.
  `;
};

export const getFarmingRecommendations = async (params: RecommendationParams): Promise<string> => {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set");
    }

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const prompt = buildPrompt(params);
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: prompt,
        });

        return response.text;
    } catch (error) {
        console.error("Error generating recommendations from Gemini:", error);
        throw new Error("Failed to communicate with the AI model.");
    }
};