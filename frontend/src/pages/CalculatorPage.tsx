import React, { useState, useEffect } from 'react';
import {
  Calculator,
  Droplets,
  Sparkles,
  Layers,
  Clock,
  TrendingDown,
  Info,
  CheckCircle,
  HelpCircle
} from 'lucide-react';
import { api } from '../services/api';
import { Crop, CalculatorResult } from '../types';
import { SimulationBadge } from '../components/SimulationBadge';

export const CalculatorPage: React.FC = () => {
  const [crops, setCrops] = useState<Crop[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CalculatorResult | null>(null);

  // Form Inputs
  const [cropName, setCropName] = useState<string>('Wheat');
  const [fieldAreaHa, setFieldAreaHa] = useState<number>(3.5);
  const [soilType, setSoilType] = useState<string>('Loam');
  const [growthStage, setGrowthStage] = useState<string>('Flowering');
  const [currentMoisture, setCurrentMoisture] = useState<number>(32.0);
  const [irrigationMethod, setIrrigationMethod] = useState<string>('Drip Irrigation');
  const [flowRateLph, setFlowRateLph] = useState<number>(25000);
  const [customEfficiency, setCustomEfficiency] = useState<string>('');

  const soilTypes = ['Loam', 'Clay Loam', 'Clay', 'Silt Loam', 'Sandy Loam', 'Sandy'];
  const stages = ['Germination', 'Vegetative', 'Flowering', 'Yield Formation', 'Ripening'];
  const methods = ['Drip Irrigation', 'Sprinkler Irrigation', 'Furrow Irrigation', 'Surface Irrigation'];

  useEffect(() => {
    const loadCrops = async () => {
      try {
        const data = await api.getCrops();
        setCrops(data);
      } catch (err) {
        console.error("Failed to load crops", err);
      }
    };
    loadCrops();
  }, []);

  const handleCalculate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    try {
      setLoading(true);
      const res = await api.calculateWaterRequirement({
        crop_name: cropName,
        field_area_ha: fieldAreaHa,
        soil_type: soilType,
        growth_stage: growthStage,
        current_moisture: currentMoisture,
        irrigation_method: irrigationMethod,
        flow_rate_lph: flowRateLph,
        custom_efficiency: customEfficiency ? parseFloat(customEfficiency) / 100 : undefined
      });
      setResult(res);
    } catch (err) {
      console.error("Calculation failed", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleCalculate();
  }, [cropName, fieldAreaHa, soilType, growthStage, currentMoisture, irrigationMethod, flowRateLph]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800">
              Smart Water Requirement Calculator
            </h2>
            <SimulationBadge label="FAO-56 Irrigation Engine" />
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Compute precise crop evapotranspiration (ETc), volumetric irrigation needs (L & m³), pump runtime, and water savings.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Inputs Form */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <h3 className="font-bold text-base text-slate-800 mb-4 flex items-center gap-2">
            <Calculator className="w-5 h-5 text-emerald-600" />
            <span>Field & Agronomic Parameters</span>
          </h3>

          <form onSubmit={handleCalculate} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                Crop Variety *
              </label>
              <select
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                className="w-full text-sm font-semibold p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:outline-emerald-500"
              >
                {crops.length > 0 ? (
                  crops.map(c => <option key={c.id} value={c.name}>{c.name}</option>)
                ) : (
                  ['Wheat', 'Rice', 'Cotton', 'Maize', 'Sugarcane', 'Tomato', 'Potato', 'Groundnut', 'Chickpea'].map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))
                )}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Field Area (Hectares)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={fieldAreaHa}
                  onChange={(e) => setFieldAreaHa(parseFloat(e.target.value) || 0.1)}
                  className="w-full text-sm font-semibold p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:outline-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Current Soil Moisture (%)
                </label>
                <input
                  type="number"
                  step="1"
                  min="5"
                  max="95"
                  value={currentMoisture}
                  onChange={(e) => setCurrentMoisture(parseFloat(e.target.value) || 10)}
                  className="w-full text-sm font-semibold p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:outline-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Soil Texture
                </label>
                <select
                  value={soilType}
                  onChange={(e) => setSoilType(e.target.value)}
                  className="w-full text-sm font-semibold p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:outline-emerald-500"
                >
                  {soilTypes.map(st => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Growth Stage
                </label>
                <select
                  value={growthStage}
                  onChange={(e) => setGrowthStage(e.target.value)}
                  className="w-full text-sm font-semibold p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:outline-emerald-500"
                >
                  {stages.map(st => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Irrigation Method
                </label>
                <select
                  value={irrigationMethod}
                  onChange={(e) => setIrrigationMethod(e.target.value)}
                  className="w-full text-sm font-semibold p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:outline-emerald-500"
                >
                  {methods.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Pump Flow (L/hr)
                </label>
                <input
                  type="number"
                  step="1000"
                  min="1000"
                  value={flowRateLph}
                  onChange={(e) => setFlowRateLph(parseFloat(e.target.value) || 1000)}
                  className="w-full text-sm font-semibold p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:outline-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                Custom System Efficiency % (Optional)
              </label>
              <input
                type="number"
                min="30"
                max="98"
                placeholder="Leave blank for method standard"
                value={customEfficiency}
                onChange={(e) => setCustomEfficiency(e.target.value)}
                className="w-full text-sm p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:outline-emerald-500 font-medium"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>{loading ? 'Calculating...' : 'Recalculate Water Requirement'}</span>
            </button>
          </form>
        </div>

        {/* Right Output Dashboard */}
        <div className="lg:col-span-7 space-y-6">
          {result ? (
            <>
              {/* Primary Output Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm text-center">
                  <span className="text-xs font-semibold text-slate-400 uppercase">
                    Water Required (Litres)
                  </span>
                  <div className="text-2xl font-black text-slate-800 mt-2">
                    {result.water_required_litres.toLocaleString()} L
                  </div>
                  <span className="text-[11px] text-slate-400 mt-1 block">
                    Gross volumetric application
                  </span>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm text-center">
                  <span className="text-xs font-semibold text-slate-400 uppercase">
                    Volume in Cubic Metres
                  </span>
                  <div className="text-2xl font-black text-teal-700 mt-2">
                    {result.water_required_m3} m³
                  </div>
                  <span className="text-[11px] text-slate-400 mt-1 block">
                    kL irrigation quota
                  </span>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm text-center">
                  <span className="text-xs font-semibold text-slate-400 uppercase">
                    Pumping Run Duration
                  </span>
                  <div className="text-2xl font-black text-emerald-700 mt-2">
                    {result.duration_formatted}
                  </div>
                  <span className="text-[11px] text-slate-400 mt-1 block">
                    At {result.pump_flow_rate_lph.toLocaleString()} L/hr
                  </span>
                </div>
              </div>

              {/* Water Savings & Efficiency Comparison */}
              <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-6 rounded-2xl text-white shadow-md">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <TrendingDown className="w-5 h-5 text-emerald-200" />
                    <h4 className="font-bold text-base">Conservation vs Flood Irrigation</h4>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-white/20 text-xs font-extrabold">
                    {result.water_savings_pct}% Water Saved
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div className="bg-white/10 p-3.5 rounded-xl border border-white/20">
                    <span className="text-xs text-emerald-100 block">Baseline Surface Flood Requirement</span>
                    <span className="text-xl font-bold mt-1 block">
                      {result.baseline_flood_litres.toLocaleString()} Litres
                    </span>
                  </div>

                  <div className="bg-white/10 p-3.5 rounded-xl border border-white/20">
                    <span className="text-xs text-emerald-100 block">Net Water Conserved</span>
                    <span className="text-xl font-bold text-amber-200 mt-1 block">
                      {result.water_saved_litres.toLocaleString()} Litres ({result.water_saved_m3} m³)
                    </span>
                  </div>
                </div>
              </div>

              {/* Technical Agronomic Breakdown Table */}
              <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                <h4 className="font-bold text-sm text-slate-800 uppercase tracking-wider mb-4">
                  FAO-56 Dual Crop Evapotranspiration Parameters
                </h4>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block">Crop Coefficient (Kc)</span>
                    <span className="font-bold text-slate-800 text-sm">{result.kc_value}</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block">Daily ETc</span>
                    <span className="font-bold text-slate-800 text-sm">{result.etc_daily_mm} mm/day</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block">Irrigation Efficiency</span>
                    <span className="font-bold text-slate-800 text-sm">{result.efficiency_pct}%</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block">Soil Field Capacity</span>
                    <span className="font-bold text-slate-800 text-sm">{result.field_capacity_pct}%</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block">Permanent Wilting Point</span>
                    <span className="font-bold text-slate-800 text-sm">{result.wilting_point_pct}%</span>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block">Net Irrigation Depth</span>
                    <span className="font-bold text-slate-800 text-sm">{result.net_depth_mm} mm</span>
                  </div>
                </div>

                <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 flex items-start gap-2">
                  <Info className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Agronomic Note:</strong> {result.agronomic_note}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-12 text-slate-400">Enter parameters to compute.</div>
          )}
        </div>
      </div>
    </div>
  );
};
