import React, { useState, useEffect } from 'react';
import {
  Droplets,
  Thermometer,
  RefreshCw,
  AlertTriangle,
  Cpu,
  TrendingDown,
  Layers,
  ArrowUpRight,
  CheckCircle,
  Sliders,
  Radio
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { api } from '../services/api';
import { MoistureGauge } from '../components/MoistureGauge';
import { SimulationBadge, HardwareIotBadge } from '../components/SimulationBadge';
import { Field, SensorReading, SensorDevice } from '../types';

export const SoilMonitoringPage: React.FC = () => {
  const [fields, setFields] = useState<Field[]>([]);
  const [selectedFieldId, setSelectedFieldId] = useState<number>(1);
  const [readings, setReadings] = useState<SensorReading[]>([]);
  const [devices, setDevices] = useState<SensorDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [customMoistureInput, setCustomMoistureInput] = useState<string>('34.0');

  const loadData = async (fieldId: number) => {
    try {
      setLoading(true);
      const [fData, rData, dData] = await Promise.all([
        api.getFields(),
        api.getSensorReadings(fieldId),
        api.getSensorDevices()
      ]);
      setFields(fData);
      setReadings(rData);
      setDevices(dData);
    } catch (err) {
      console.error("Failed to load soil telemetry", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(selectedFieldId);
  }, [selectedFieldId]);

  const handleSimulate = async (forceVal?: number) => {
    try {
      setSimulating(true);
      await api.simulateSensor(selectedFieldId, forceVal);
      await loadData(selectedFieldId);
    } catch (err) {
      console.error("Simulation failed", err);
    } finally {
      setSimulating(false);
    }
  };

  const selectedField = fields.find(f => f.id === selectedFieldId) || fields[0];
  const assignedDevice = devices.find(d => d.field_id === selectedFieldId);

  // Field-wise comparison chart data
  const comparisonData = fields.map(f => ({
    name: f.name.split(' - ')[0] || f.name,
    moisture: f.current_moisture,
    min: f.min_moisture_pct || 35,
    max: f.max_moisture_pct || 75
  }));

  // Historical trend data
  const trendData = readings.map((r, i) => ({
    time: r.recorded_at ? new Date(r.recorded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit' }) : `T-${i}`,
    moisture: r.moisture_pct,
    temp: r.soil_temp_c,
    condition: r.condition
  }));

  const getConditionColor = (cond: string) => {
    switch (cond?.toLowerCase()) {
      case 'critical': return 'text-red-600 bg-red-50 border-red-200';
      case 'low': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'optimal': return 'text-emerald-600 bg-emerald-50 border-emerald-200';
      case 'high': return 'text-sky-600 bg-sky-50 border-sky-200';
      default: return 'text-slate-600 bg-slate-50 border-slate-200';
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800">
              Soil Moisture & Telemetry Center
            </h2>
            <SimulationBadge />
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Real-time subsurface moisture monitoring with four-tier threshold indicators: Red (Critical), Orange (Low), Green (Optimal), Blue (High).
          </p>
        </div>

        {/* Field Switcher */}
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Field:</label>
          <select
            value={selectedFieldId}
            onChange={(e) => setSelectedFieldId(Number(e.target.value))}
            className="p-2.5 text-sm font-bold rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-emerald-500"
          >
            {fields.map(f => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.current_moisture}%)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Critical Alert Banner if Low */}
      {selectedField && selectedField.current_moisture < (selectedField.min_moisture_pct || 35) && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-rose-800">
                Critical Low Soil Moisture Detected in {selectedField.name}!
              </h4>
              <p className="text-xs text-rose-700 mt-0.5">
                Current reading is {selectedField.current_moisture}%, below the critical minimum threshold ({selectedField.min_moisture_pct || 35}%). Crop is experiencing wilting stress.
              </p>
            </div>
          </div>
          <button
            onClick={() => handleSimulate(55.0)}
            className="hidden sm:block px-3 py-1.5 text-xs font-bold rounded-xl bg-rose-600 text-white hover:bg-rose-700 shadow-xs"
          >
            Simulate Irrigation Inflow
          </button>
        </div>
      )}

      {/* Live Soil Monitoring Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Gauge & Status Details */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Subsurface Probe Telemetry
              </span>
              {assignedDevice ? (
                <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                  <Radio className="w-3.5 h-3.5 text-emerald-500" />
                  {assignedDevice.device_uid}
                </span>
              ) : (
                <span className="text-xs text-slate-400">Probe Active</span>
              )}
            </div>

            {selectedField && (
              <div className="py-2">
                <MoistureGauge
                  value={selectedField.current_moisture}
                  minThreshold={selectedField.min_moisture_pct || 35}
                  maxThreshold={selectedField.max_moisture_pct || 75}
                  optimalThreshold={selectedField.optimal_moisture_pct || 55}
                  size={230}
                />
              </div>
            )}

            {/* Threshold Indicators Legend */}
            <div className="grid grid-cols-2 gap-2 mt-4 text-xs font-semibold">
              <div className="p-2.5 rounded-xl border border-red-200 bg-red-50 text-red-700 flex items-center justify-between">
                <span>Critical Wilting:</span>
                <span className="font-bold">&lt; {selectedField?.min_moisture_pct || 35}%</span>
              </div>
              <div className="p-2.5 rounded-xl border border-orange-200 bg-orange-50 text-orange-700 flex items-center justify-between">
                <span>Low Moisture:</span>
                <span className="font-bold">35% - 45%</span>
              </div>
              <div className="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 flex items-center justify-between">
                <span>Optimal Band:</span>
                <span className="font-bold">45% - 75%</span>
              </div>
              <div className="p-2.5 rounded-xl border border-sky-200 bg-sky-50 text-sky-700 flex items-center justify-between">
                <span>High / Saturated:</span>
                <span className="font-bold">&gt; {selectedField?.max_moisture_pct || 75}%</span>
              </div>
            </div>
          </div>

          {/* Subsurface Temperature & pH */}
          <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-2 gap-3 text-center">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-xs text-slate-400 flex items-center justify-center gap-1">
                <Thermometer className="w-3.5 h-3.5 text-amber-500" />
                Soil Temp
              </span>
              <span className="text-lg font-bold text-slate-800">
                {readings[0]?.soil_temp_c || 22.4}°C
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <span className="text-xs text-slate-400 flex items-center justify-center gap-1">
                <Layers className="w-3.5 h-3.5 text-teal-500" />
                Soil pH
              </span>
              <span className="text-lg font-bold text-slate-800">
                {selectedField?.soil_ph || 6.8}
              </span>
            </div>
          </div>
        </div>

        {/* Center & Right: 7-Day Moisture Trend Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-base text-slate-800">
                  Moisture Trend & Depletion Curve
                </h3>
                <p className="text-xs text-slate-500">
                  Historical readings for {selectedField?.name}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleSimulate()}
                  disabled={simulating}
                  className="px-3 py-1.5 text-xs font-bold rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${simulating ? 'animate-spin' : ''}`} />
                  <span>Cycle Sensor</span>
                </button>
              </div>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="time" stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <YAxis domain={[15, 90]} stroke="#94a3b8" fontSize={11} tickLine={false} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="moisture"
                    name="Moisture (%)"
                    stroke="#10b981"
                    strokeWidth={3}
                    dot={{ fill: '#10b981', r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="temp"
                    name="Soil Temp (°C)"
                    stroke="#f59e0b"
                    strokeWidth={1.5}
                    strokeDasharray="3 3"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Interactive Simulation Sandbox Bar */}
          <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-emerald-600" />
                IoT Sensor Simulator Sandbox
              </span>
              <span className="text-[11px] text-slate-500">
                Override moisture to test AI decision reactions
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => handleSimulate(28.0)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-100 text-red-700 hover:bg-red-200"
              >
                Set Critical Drop (28%)
              </button>
              <button
                onClick={() => handleSimulate(42.0)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-orange-100 text-orange-700 hover:bg-orange-200"
              >
                Set Low (42%)
              </button>
              <button
                onClick={() => handleSimulate(55.0)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
              >
                Set Optimal (55%)
              </button>
              <button
                onClick={() => handleSimulate(82.0)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-sky-100 text-sky-700 hover:bg-sky-200"
              >
                Set Saturated (82%)
              </button>

              <div className="flex items-center gap-2 ml-auto">
                <input
                  type="number"
                  min="10"
                  max="95"
                  value={customMoistureInput}
                  onChange={(e) => setCustomMoistureInput(e.target.value)}
                  className="w-16 text-xs p-1.5 border border-slate-300 rounded-lg bg-white"
                />
                <button
                  onClick={() => handleSimulate(parseFloat(customMoistureInput))}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  Inject
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Field-Wise Moisture Comparison Bar Chart */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-base text-slate-800">
              Cross-Field Soil Moisture Comparison
            </h3>
            <p className="text-xs text-slate-500">
              Multi-field moisture comparison vs crop-specific wilting points
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1 text-slate-500">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Current Moisture (%)
            </span>
          </div>
        </div>

        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} />
              <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} tickLine={false} />
              <Tooltip />
              <Bar dataKey="moisture" name="Current Moisture %" radius={[6, 6, 0, 0]}>
                {comparisonData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.moisture < entry.min ? '#ef4444' : entry.moisture < 45 ? '#f97316' : '#10b981'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
