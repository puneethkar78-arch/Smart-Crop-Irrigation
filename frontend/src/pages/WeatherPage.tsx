import React, { useState, useEffect } from 'react';
import {
  CloudSun,
  CloudRain,
  Thermometer,
  Wind,
  Droplets,
  Calendar,
  Compass,
  AlertCircle,
  TrendingUp,
  Cpu,
  Info
} from 'lucide-react';
import { api } from '../services/api';
import { WeatherData } from '../types';
import { SimulationBadge } from '../components/SimulationBadge';

export const WeatherPage: React.FC = () => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWeather = async () => {
      try {
        setLoading(true);
        const data = await api.getWeather();
        setWeather(data);
      } catch (err) {
        console.error("Failed to load weather data", err);
      } finally {
        setLoading(false);
      }
    };
    fetchWeather();
  }, []);

  if (loading || !weather) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const curr = weather.current;

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800">
              Agro-Meteorological Weather Monitoring
            </h2>
            <SimulationBadge label="Agro-Weather Simulated" />
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Real-time atmospheric telemetry and 7-day precipitation probability for irrigation scheduling.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-xl">
          <Compass className="w-4 h-4 text-emerald-600" />
          <span>{curr.location || 'Ludhiana Agro Zone, Punjab'}</span>
        </div>
      </div>

      {/* Current Weather Highlights Card */}
      <div className="bg-gradient-to-r from-sky-600 via-teal-600 to-emerald-600 rounded-2xl p-6 sm:p-8 text-white shadow-md relative overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-center">
          <div className="md:col-span-2">
            <span className="text-xs font-bold uppercase tracking-widest text-sky-200 block mb-1">
              Current Conditions
            </span>
            <div className="flex items-baseline gap-4">
              <span className="text-5xl font-black">{curr.temperature_c}°C</span>
              <span className="text-xl font-medium text-emerald-100">{curr.weather_condition}</span>
            </div>
            <p className="text-sm text-sky-100 mt-2 leading-relaxed">
              {curr.forecast_summary || 'Partly cloudy sky with zero precipitation expected next 48 hours.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 md:col-span-2">
            <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-xl border border-white/20">
              <div className="flex items-center gap-2 text-xs text-sky-200">
                <Droplets className="w-4 h-4" />
                <span>Relative Humidity</span>
              </div>
              <div className="text-2xl font-bold mt-1">{curr.humidity_pct}%</div>
            </div>

            <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-xl border border-white/20">
              <div className="flex items-center gap-2 text-xs text-sky-200">
                <CloudRain className="w-4 h-4" />
                <span>Rainfall Prob.</span>
              </div>
              <div className="text-2xl font-bold mt-1">{curr.rainfall_prob_pct}%</div>
            </div>

            <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-xl border border-white/20">
              <div className="flex items-center gap-2 text-xs text-sky-200">
                <Wind className="w-4 h-4" />
                <span>Wind Velocity</span>
              </div>
              <div className="text-2xl font-bold mt-1">{curr.wind_speed_kmh} km/h</div>
            </div>

            <div className="bg-white/10 backdrop-blur-md p-3.5 rounded-xl border border-white/20">
              <div className="flex items-center gap-2 text-xs text-sky-200">
                <Thermometer className="w-4 h-4" />
                <span>Dew Point</span>
              </div>
              <div className="text-2xl font-bold mt-1">16.2°C</div>
            </div>
          </div>
        </div>
      </div>

      {/* Irrigation Impact Analysis Card */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-base text-slate-800">
              Irrigation Impact & Agronomic Analysis
            </h3>
            <p className="text-xs text-slate-500">
              Calculated from ambient vapor pressure deficit and reference evapotranspiration
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400 font-medium">Daily Reference ET (ETo):</span>
              <span className="font-bold text-slate-700">{weather.impact_analysis.evapotranspiration_rate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400 font-medium">Soil Surface Desiccation:</span>
              <span className="font-bold text-slate-700">{weather.impact_analysis.soil_drying_speed}</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs space-y-1.5">
            <span className="font-bold text-emerald-800 uppercase tracking-wider block">
              Optimal Irrigation Timing:
            </span>
            <p className="text-emerald-950 font-medium leading-relaxed">
              {weather.impact_analysis.recommended_irrigation_timing}
            </p>
          </div>
        </div>

        <div className="mt-4 p-3 rounded-xl bg-sky-50 border border-sky-100 text-xs text-sky-800 flex items-center gap-2">
          <Info className="w-4 h-4 text-sky-600 shrink-0" />
          <span>{weather.impact_analysis.upcoming_rain_event}</span>
        </div>
      </div>

      {/* 7-Day Forecast Cards */}
      <div>
        <h3 className="font-bold text-base text-slate-800 mb-3">
          7-Day Agricultural Weather Forecast
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {weather.forecast_7_day.map((day, idx) => (
            <div
              key={idx}
              className={`p-4 rounded-2xl border text-center transition-all ${
                day.rainfall_prob_pct >= 50
                  ? 'bg-sky-50 border-sky-200 shadow-xs'
                  : 'bg-white border-slate-100 shadow-xs'
              }`}
            >
              <div className="text-xs font-bold text-slate-700 mb-1">{day.day}</div>
              <div className="my-2">
                {day.condition.toLowerCase().includes('rain') ? (
                  <CloudRain className="w-8 h-8 text-sky-500 mx-auto" />
                ) : (
                  <CloudSun className="w-8 h-8 text-amber-500 mx-auto" />
                )}
              </div>
              <div className="text-xs font-medium text-slate-500 truncate">{day.condition}</div>

              <div className="mt-2 text-sm font-extrabold text-slate-800">
                {day.temp_max}° / <span className="text-slate-400 font-normal">{day.temp_min}°</span>
              </div>

              <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] font-semibold text-sky-700">
                {day.rainfall_prob_pct}% Rain
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
