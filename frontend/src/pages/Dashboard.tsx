import React, { useState, useEffect } from 'react';
import {
  Sprout,
  Droplets,
  CloudRain,
  Thermometer,
  Wind,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  Sparkles,
  RefreshCw,
  Plus,
  Play,
  TrendingDown,
  Clock,
  ShieldCheck,
  ChevronRight,
  Cpu
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar
} from 'recharts';
import { api } from '../services/api';
import { MoistureGauge } from '../components/MoistureGauge';
import { SimulationBadge } from '../components/SimulationBadge';

interface DashboardProps {
  onNavigate: (tab: string) => void;
  onOpenAddField?: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate, onOpenAddField }) => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [activeFieldId, setActiveFieldId] = useState<number>(1);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const data = await api.getDashboardStats();
      setStats(data);
      if (data.fields && data.fields.length > 0 && !activeFieldId) {
        setActiveFieldId(data.fields[0].id);
      }
    } catch (err) {
      console.error("Failed to load dashboard stats", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleSimulateSensor = async () => {
    try {
      setSimulating(true);
      await api.simulateSensor(activeFieldId);
      await fetchStats();
    } catch (err) {
      console.error("Simulation failed", err);
    } finally {
      setSimulating(false);
    }
  };

  const activeField = stats?.fields?.find((f: any) => f.id === activeFieldId) || stats?.fields?.[0];

  // Sample weekly water chart data
  const chartData = [
    { day: 'Mon', water: 120, saved: 48 },
    { day: 'Tue', water: 95, saved: 38 },
    { day: 'Wed', water: 180, saved: 72 },
    { day: 'Thu', water: 140, saved: 56 },
    { day: 'Fri', water: 210, saved: 84 },
    { day: 'Sat', water: 110, saved: 44 },
    { day: 'Sun', water: 85, saved: 34 },
  ];

  if (loading && !stats) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm font-medium text-slate-500">Loading AquaCrop AI Telemetry...</p>
        </div>
      </div>
    );
  }

  const primaryRec = stats?.recent_recommendations?.[0];

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner / Welcome & Quick Actions */}
      <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-700 rounded-2xl p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 opacity-10 pointer-events-none flex items-center pr-10">
          <Droplets className="w-72 h-72 text-white" />
        </div>

        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-semibold mb-3 border border-white/20">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>AI Automated Irrigation Active</span>
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mb-2">
            AquaCrop AI – Smart Crop Irrigation Dashboard
          </h2>
          <p className="text-emerald-50 text-sm sm:text-base leading-relaxed mb-6 max-w-2xl">
            Real-time agro-meteorological monitoring, soil moisture sensors, and FAO-56 intelligent watering prescriptions designed to save up to 45% farm water.
          </p>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigate('advisor')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-emerald-800 font-bold text-sm shadow-md hover:bg-emerald-50 hover:shadow-lg transition-all transform active:scale-95"
            >
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>Launch AI Advisor</span>
            </button>

            <button
              onClick={handleSimulateSensor}
              disabled={simulating}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700/80 hover:bg-emerald-700 text-white font-medium text-sm border border-emerald-400/40 backdrop-blur-sm transition-all"
            >
              <RefreshCw className={`w-4 h-4 ${simulating ? 'animate-spin' : ''}`} />
              <span>{simulating ? 'Simulating...' : 'Simulate Sensor Reading'}</span>
            </button>

            <button
              onClick={() => onNavigate('calculator')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-800/60 hover:bg-teal-800 text-white font-medium text-sm border border-teal-400/40 backdrop-blur-sm transition-all"
            >
              <span>Water Calculator</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Cultivated Area */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Cultivated Area
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <Sprout className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-800">
              {stats?.total_cultivated_area_ha || 0}
            </span>
            <span className="text-sm font-medium text-slate-500">Hectares</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Across {stats?.field_count || 0} active farm field plots
          </p>
        </div>

        {/* Current Average Soil Moisture */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Avg Soil Moisture
            </span>
            <div className="w-9 h-9 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center">
              <Droplets className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-800">
              {stats?.avg_soil_moisture || 0}%
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
              stats?.avg_soil_moisture < 35
                ? 'bg-rose-100 text-rose-700'
                : stats?.avg_soil_moisture < 45
                ? 'bg-amber-100 text-amber-700'
                : 'bg-emerald-100 text-emerald-700'
            }`}>
              {stats?.avg_soil_moisture < 35 ? 'Critical' : stats?.avg_soil_moisture < 45 ? 'Low' : 'Optimal'}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Target threshold band: 40% - 75%
          </p>
        </div>

        {/* Total Water Consumption */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Water Consumed
            </span>
            <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
              <CloudRain className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-800">
              {((stats?.total_water_consumed_litres || 0) / 1000).toFixed(0)}
            </span>
            <span className="text-sm font-medium text-slate-500">m³ (kL)</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {(stats?.total_water_consumed_litres || 0).toLocaleString()} Litres applied
          </p>
        </div>

        {/* Water-Saving Statistics */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Water Conserved
            </span>
            <div className="w-9 h-9 rounded-xl bg-green-100 text-green-700 flex items-center justify-center">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-700">
              {((stats?.total_water_saved_litres || 0) / 1000).toFixed(0)}
            </span>
            <span className="text-sm font-medium text-emerald-600">m³ Saved</span>
          </div>
          <p className="text-xs text-emerald-600 font-semibold mt-1">
            ~42% saved vs traditional flood irrigation
          </p>
        </div>
      </div>

      {/* Weather & Environmental Telemetry Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Thermometer className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Ambient Temperature</div>
            <div className="text-base font-bold text-slate-800">
              {stats?.latest_weather?.temperature_c || 24.5}°C
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
            <Droplets className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Relative Humidity</div>
            <div className="text-base font-bold text-slate-800">
              {stats?.latest_weather?.humidity_pct || 58}%
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <CloudRain className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Rainfall Forecast</div>
            <div className="text-base font-bold text-slate-800">
              {stats?.latest_weather?.rainfall_prob_pct || 15}% Prob. (0 mm)
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
            <Wind className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-medium">Wind Speed</div>
            <div className="text-base font-bold text-slate-800">
              {stats?.latest_weather?.wind_speed_kmh || 11.2} km/h
            </div>
          </div>
        </div>

        <div className="flex items-center">
          <button
            onClick={() => onNavigate('weather')}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
          >
            <span>7-Day Agro Forecast</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Middle Section: Live Field Soil Gauge + Latest AI Recommendation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Field Moisture Gauge & Selector */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-bold text-base text-slate-800">Live Soil Moisture Monitor</h3>
              <p className="text-xs text-slate-500">Capacitive probe telemetry</p>
            </div>
            <SimulationBadge />
          </div>

          {/* Field Selector Dropdown */}
          <div className="mb-2">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Select Field:
            </label>
            <select
              value={activeFieldId}
              onChange={(e) => setActiveFieldId(Number(e.target.value))}
              className="w-full text-sm font-semibold p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-emerald-500"
            >
              {stats?.fields?.map((f: any) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.crop_name || 'Crop'} - {f.current_moisture}%)
                </option>
              ))}
            </select>
          </div>

          {/* Moisture Gauge Component */}
          {activeField && (
            <div className="py-2">
              <MoistureGauge
                value={activeField.current_moisture}
                minThreshold={activeField.min_moisture_pct || 35}
                maxThreshold={activeField.max_moisture_pct || 75}
                optimalThreshold={activeField.optimal_moisture_pct || 55}
                size={220}
              />
              <div className="grid grid-cols-2 gap-2 text-center text-xs mt-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div>
                  <span className="text-slate-400 block">Current Stage</span>
                  <span className="font-bold text-slate-700">{activeField.crop_growth_stage}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">Irrigation Method</span>
                  <span className="font-bold text-slate-700">{activeField.irrigation_method}</span>
                </div>
              </div>
            </div>
          )}

          <button
            onClick={() => onNavigate('soil')}
            className="w-full mt-4 py-2 text-center text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 rounded-xl hover:bg-emerald-100 transition-colors"
          >
            View Full Soil Moisture Telemetry →
          </button>
        </div>

        {/* Right 2 Columns: Next AI Irrigation Recommendation Card */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-800">
                    Next Irrigation Recommendation
                  </h3>
                  <p className="text-xs text-slate-500">Generated by AquaCrop AI Rule-Based Engine</p>
                </div>
              </div>

              {primaryRec && (
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                  primaryRec.decision.includes('REQUIRED')
                    ? 'bg-rose-100 text-rose-800 border border-rose-200'
                    : primaryRec.decision.includes('DELAY')
                    ? 'bg-sky-100 text-sky-800 border border-sky-200'
                    : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                }`}>
                  {primaryRec.decision}
                </span>
              )}
            </div>

            {primaryRec ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                      Target: {primaryRec.field_name} ({primaryRec.crop_name})
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      Confidence: {primaryRec.confidence_pct || 96}%
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 font-medium leading-relaxed">
                    {primaryRec.reason}
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <div className="text-xs font-bold text-emerald-800 uppercase tracking-wider mb-1">
                    Suggested Action:
                  </div>
                  <p className="text-sm text-emerald-900 font-medium">
                    {primaryRec.suggested_action}
                  </p>
                </div>

                {/* Prescribed Dosage Metrics */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-center">
                    <div className="text-xs text-slate-400">Prescribed Water</div>
                    <div className="text-base font-bold text-slate-800">
                      {(primaryRec.water_quantity_litres || 0).toLocaleString()} L
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-center">
                    <div className="text-xs text-slate-400">Volume (m³)</div>
                    <div className="text-base font-bold text-slate-800">
                      {primaryRec.water_quantity_m3 || 0} m³
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-center">
                    <div className="text-xs text-slate-400">Run Duration</div>
                    <div className="text-base font-bold text-slate-800">
                      ~{primaryRec.suggested_duration_minutes || 0} mins
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-slate-400">
                <Clock className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                <p className="text-sm font-medium">No recommendations generated yet.</p>
                <button
                  onClick={() => onNavigate('advisor')}
                  className="mt-3 text-xs font-bold text-emerald-700 underline"
                >
                  Run Advisor Analysis Now
                </button>
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Evaluated with FAO-56 dual crop coefficient formulas
            </span>
            <button
              onClick={() => onNavigate('advisor')}
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
            >
              <span>Explore Rule Explanation</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Section: Water Consumption Trends & Recent Irrigation Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Water Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-base text-slate-800">
                Weekly Water Consumption & Savings
              </h3>
              <p className="text-xs text-slate-500">Litres used vs Litres conserved (m³)</p>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <span className="flex items-center gap-1 text-sky-600">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500"></span> Applied
              </span>
              <span className="flex items-center gap-1 text-emerald-600">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Saved
              </span>
            </div>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorWater" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284c7" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#0284c7" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorSaved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="water" name="Water Used (kL)" stroke="#0284c7" strokeWidth={2} fillOpacity={1} fill="url(#colorWater)" />
                <Area type="monotone" dataKey="saved" name="Water Conserved (kL)" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorSaved)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Irrigation Activity History */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-base text-slate-800">
                Recent Irrigation History
              </h3>
              <button
                onClick={() => onNavigate('analytics')}
                className="text-xs font-bold text-emerald-700 hover:underline"
              >
                View Log
              </button>
            </div>

            <div className="space-y-3">
              {stats?.recent_activity?.length > 0 ? (
                stats.recent_activity.map((act: any, idx: number) => (
                  <div
                    key={act.id || idx}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-xs text-slate-800">{act.field_name}</div>
                      <div className="text-[11px] text-slate-400">
                        {act.method} • {act.duration_minutes} mins
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-bold text-sky-700">
                        {((act.water_volume_litres || 0) / 1000).toFixed(0)} m³
                      </div>
                      <div className="text-[10px] text-emerald-600 font-semibold">
                        +{(act.water_saved_litres / 1000).toFixed(0)} m³ saved
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-400 py-4 text-center">No irrigation logged yet.</div>
              )}
            </div>
          </div>

          <button
            onClick={() => onNavigate('analytics')}
            className="w-full mt-4 py-2 text-center text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
          >
            Export Comprehensive Irrigation PDF →
          </button>
        </div>
      </div>
    </div>
  );
};
