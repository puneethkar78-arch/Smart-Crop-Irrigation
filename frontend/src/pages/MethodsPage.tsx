import React, { useState, useEffect } from 'react';
import {
  SlidersHorizontal,
  Droplets,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  TrendingUp
} from 'lucide-react';
import { api } from '../services/api';
import { IrrigationMethodInfo } from '../types';
import { SimulationBadge } from '../components/SimulationBadge';

export const MethodsPage: React.FC = () => {
  const [methods, setMethods] = useState<IrrigationMethodInfo[]>([]);
  const [loading, setLoading] = useState(true);

  // Interactive Recommender State
  const [recCrop, setRecCrop] = useState<string>('Tomato');
  const [recSoil, setRecSoil] = useState<string>('Sandy Loam');
  const [recWater, setRecWater] = useState<string>('Low');
  const [recommendedMethod, setRecommendedMethod] = useState<string>('Drip Irrigation');
  const [recommendationReason, setRecommendationReason] = useState<string>('');

  useEffect(() => {
    const loadMethods = async () => {
      try {
        setLoading(true);
        const data = await api.getIrrigationMethods();
        setMethods(data);
      } catch (err) {
        console.error("Failed to load irrigation methods", err);
      } finally {
        setLoading(false);
      }
    };
    loadMethods();
  }, []);

  // Compute recommendation based on user criteria
  useEffect(() => {
    if (recWater === 'Low' || recCrop === 'Tomato' || recCrop === 'Potato') {
      setRecommendedMethod('Drip Irrigation');
      setRecommendationReason('With limited water availability and high-value vegetables, Drip Irrigation provides the highest water-use efficiency (90%) and prevents foliar diseases.');
    } else if (recCrop === 'Rice') {
      setRecommendedMethod('Surface / Flood Irrigation');
      setRecommendationReason('Paddy rice historically requires controlled standing basin water for weed suppression and physiological root immersion.');
    } else if (recSoil === 'Sandy' || recCrop === 'Wheat' || recCrop === 'Maize') {
      setRecommendedMethod('Sprinkler Irrigation');
      setRecommendationReason('Uniform overhead distribution provides consistent microclimates across undulating or sandy soils for cereal grains.');
    } else {
      setRecommendedMethod('Furrow Irrigation');
      setRecommendationReason('Well-suited for row-cropped agriculture on medium-to-heavy loamy soils with moderate water canal delivery.');
    }
  }, [recCrop, recSoil, recWater]);

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800">
              Irrigation Methods & Engineering Advisor
            </h2>
            <SimulationBadge label="Efficiency Benchmarked" />
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Comparative technical analysis of Drip, Sprinkler, Furrow, and Surface irrigation methods with water efficiency ratings.
          </p>
        </div>
      </div>

      {/* Interactive Method Suitability Recommender Card */}
      <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-700 rounded-2xl p-6 text-white shadow-md">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="w-5 h-5 text-amber-300" />
          <h3 className="font-bold text-base sm:text-lg">
            Interactive Method Suitability Advisor
          </h3>
        </div>
        <p className="text-xs sm:text-sm text-emerald-100 mb-5 max-w-2xl">
          Select your crop, soil texture, and local water availability to determine the most economically and agronomically suitable irrigation technique.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          <div>
            <label className="text-[11px] font-bold text-emerald-100 uppercase tracking-wider block mb-1">
              Select Crop:
            </label>
            <select
              value={recCrop}
              onChange={(e) => setRecCrop(e.target.value)}
              className="w-full text-xs font-bold p-2.5 rounded-xl bg-white/20 backdrop-blur-md text-white border border-white/30 focus:outline-none"
            >
              {['Tomato', 'Wheat', 'Rice', 'Cotton', 'Maize', 'Sugarcane', 'Potato', 'Groundnut', 'Chickpea'].map(c => (
                <option key={c} value={c} className="text-slate-800">{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold text-emerald-100 uppercase tracking-wider block mb-1">
              Soil Texture:
            </label>
            <select
              value={recSoil}
              onChange={(e) => setRecSoil(e.target.value)}
              className="w-full text-xs font-bold p-2.5 rounded-xl bg-white/20 backdrop-blur-md text-white border border-white/30 focus:outline-none"
            >
              {['Sandy Loam', 'Loam', 'Clay Loam', 'Clay', 'Sandy', 'Silt Loam'].map(s => (
                <option key={s} value={s} className="text-slate-800">{s}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-bold text-emerald-100 uppercase tracking-wider block mb-1">
              Water Availability:
            </label>
            <select
              value={recWater}
              onChange={(e) => setRecWater(e.target.value)}
              className="w-full text-xs font-bold p-2.5 rounded-xl bg-white/20 backdrop-blur-md text-white border border-white/30 focus:outline-none"
            >
              <option value="Low" className="text-slate-800">Low / Water Scarce</option>
              <option value="Moderate" className="text-slate-800">Moderate / Seasonal</option>
              <option value="Adequate" className="text-slate-800">Adequate / Canal Supply</option>
            </select>
          </div>
        </div>

        {/* Recommended Result Pill */}
        <div className="p-4 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200 block">
              Optimal Irrigation Method Recommendation:
            </span>
            <div className="text-lg font-black text-white mt-0.5">
              {recommendedMethod}
            </div>
            <p className="text-xs text-emerald-100 mt-1">{recommendationReason}</p>
          </div>

          <span className="px-3 py-1.5 rounded-xl bg-white text-emerald-800 font-extrabold text-xs shadow-xs self-start sm:self-auto shrink-0">
            Top Suitability Match
          </span>
        </div>
      </div>

      {/* Comparison Cards for the 4 Methods */}
      {loading ? (
        <div className="text-center py-12 text-slate-400">Loading methods...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {methods.map((method) => {
            const isTopPick = method.name === recommendedMethod;
            return (
              <div
                key={method.id}
                className={`bg-white rounded-2xl border p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between ${
                  isTopPick ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-slate-100'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-bold text-slate-800">{method.name}</h3>
                        {isTopPick && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                            Recommended
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-semibold text-emerald-700 block mt-0.5">
                        Water Efficiency: {method.water_efficiency_category}
                      </span>
                    </div>

                    <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex flex-col items-center justify-center font-black text-base border border-emerald-100">
                      <span>{method.water_efficiency_pct}%</span>
                      <span className="text-[8px] font-medium text-slate-400 uppercase">Eff.</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed mb-4">
                    {method.description}
                  </p>

                  {/* Advantages */}
                  <div className="space-y-1.5 mb-3">
                    <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                      Key Advantages:
                    </span>
                    {method.advantages.map((adv, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-slate-600">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{adv}</span>
                      </div>
                    ))}
                  </div>

                  {/* Limitations */}
                  <div className="space-y-1.5 mb-4">
                    <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                      Technical Limitations:
                    </span>
                    {method.limitations.map((lim, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs text-slate-500">
                        <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                        <span>{lim}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer specs */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>Cost: <strong>{method.cost_category}</strong></span>
                  <span>Payback: <strong>{method.roi_payback_years}</strong></span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
