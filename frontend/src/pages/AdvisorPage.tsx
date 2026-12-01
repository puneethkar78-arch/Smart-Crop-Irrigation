import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Bot,
  CheckCircle,
  AlertTriangle,
  Clock,
  Droplets,
  TrendingDown,
  Cpu,
  ArrowRight,
  ShieldAlert,
  Play,
  RotateCcw,
  Check,
  Info
} from 'lucide-react';
import { api } from '../services/api';
import { Field, Crop, Recommendation } from '../types';
import { SimulationBadge } from '../components/SimulationBadge';

export const AdvisorPage: React.FC<{ initialFieldId?: number }> = ({ initialFieldId }) => {
  const [fields, setFields] = useState<Field[]>([]);
  const [selectedFieldId, setSelectedFieldId] = useState<number>(initialFieldId || 1);
  const [waterAvailability, setWaterAvailability] = useState<string>('Adequate');
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [appliedSuccess, setAppliedSuccess] = useState(false);

  // Load fields
  useEffect(() => {
    const loadFields = async () => {
      try {
        const data = await api.getFields();
        setFields(data);
        if (data.length > 0 && !selectedFieldId) {
          setSelectedFieldId(data[0].id);
        }
      } catch (err) {
        console.error("Failed to load fields", err);
      }
    };
    loadFields();
  }, []);

  // Run AI Evaluation
  const runEvaluation = async (fieldId: number) => {
    try {
      setLoading(true);
      setAppliedSuccess(false);
      const res = await api.evaluateFieldAI(fieldId, waterAvailability);
      setRecommendation(res);
    } catch (err) {
      console.error("AI Evaluation failed", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedFieldId) {
      runEvaluation(selectedFieldId);
    }
  }, [selectedFieldId, waterAvailability]);

  const handleApplyIrrigation = async () => {
    if (!recommendation) return;
    try {
      setApplying(true);
      await api.logIrrigation({
        field_id: selectedFieldId,
        water_volume_litres: recommendation.water_quantity_litres || 60000,
        duration_minutes: recommendation.suggested_duration_minutes || 90,
        method: fields.find(f => f.id === selectedFieldId)?.irrigation_method || 'Drip Irrigation',
        notes: `Executed AI Recommendation: ${recommendation.decision}`
      });
      setAppliedSuccess(true);
      // Re-run evaluation after irrigation to reflect increased moisture
      setTimeout(() => {
        runEvaluation(selectedFieldId);
      }, 1200);
    } catch (err) {
      console.error("Failed to log irrigation", err);
    } finally {
      setApplying(false);
    }
  };

  const selectedField = fields.find(f => f.id === selectedFieldId) || fields[0];

  const getSeverityBadge = (decision: string) => {
    if (decision?.includes('CRITICAL') || decision?.includes('REQUIRED')) {
      return 'bg-rose-100 text-rose-800 border-rose-200';
    }
    if (decision?.includes('DELAY') || decision?.includes('REDUCE')) {
      return 'bg-amber-100 text-amber-800 border-amber-200';
    }
    return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800">
              AI-Based Smart Irrigation Recommendation
            </h2>
            <SimulationBadge label="Python Rule Engine Active" />
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Intelligent agronomic decision engine synthesizing soil moisture, growth phenology, vapor deficit, and 7-day rainfall forecasts.
          </p>
        </div>

        {/* Field & Water Availability Selectors */}
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Field Parcel:
            </label>
            <select
              value={selectedFieldId}
              onChange={(e) => setSelectedFieldId(Number(e.target.value))}
              className="p-2 text-sm font-bold rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-emerald-500"
            >
              {fields.map(f => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.current_moisture}%)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Water Source Level:
            </label>
            <select
              value={waterAvailability}
              onChange={(e) => setWaterAvailability(e.target.value)}
              className="p-2 text-sm font-bold rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-emerald-500"
            >
              <option value="Adequate">Adequate / Abundant</option>
              <option value="Moderate">Moderate</option>
              <option value="Low">Low / Scarcity Mode</option>
            </select>
          </div>

          <button
            onClick={() => runEvaluation(selectedFieldId)}
            disabled={loading}
            className="self-end px-4 py-2 text-sm font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs flex items-center gap-1.5"
          >
            <Sparkles className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Re-Evaluate</span>
          </button>
        </div>
      </div>

      {/* Main Recommendation Presentation Card */}
      {loading ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-100 shadow-sm">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <h4 className="font-bold text-slate-700">Evaluating Agronomic Rules in Python...</h4>
          <p className="text-xs text-slate-400 mt-1">Cross-referencing soil moisture, crop stage coefficients, and weather forecast.</p>
        </div>
      ) : recommendation ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          {/* Card Top Header */}
          <div className="p-6 bg-slate-50/80 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20">
                <Bot className="w-7 h-7" />
              </div>
              <div>
                <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">
                  Target Field: {recommendation.field_name || selectedField?.name}
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
                  {recommendation.decision}
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className={`px-4 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider border ${getSeverityBadge(recommendation.decision)}`}>
                {recommendation.decision}
              </span>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block uppercase font-bold">Confidence Score</span>
                <span className="text-sm font-extrabold text-emerald-700">{recommendation.confidence_pct}% Match</span>
              </div>
            </div>
          </div>

          {/* Reason & Action Grid */}
          <div className="p-6 space-y-5">
            {/* Why was this recommendation generated? */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-2 mb-2">
                <Info className="w-4 h-4 text-emerald-600" />
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Agronomic Diagnostic Reason:
                </h4>
              </div>
              <p className="text-sm font-medium text-slate-800 leading-relaxed">
                {recommendation.reason}
              </p>
            </div>

            {/* Prescribed Action */}
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="w-4 h-4 text-emerald-700" />
                <h4 className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
                  Prescribed Field Action:
                </h4>
              </div>
              <p className="text-sm font-semibold text-emerald-950 leading-relaxed">
                {recommendation.suggested_action}
              </p>
            </div>

            {/* Water Quantity & Runtime Prescription */}
            {recommendation.water_quantity_litres > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-center">
                  <span className="text-xs font-semibold text-slate-500 uppercase">Estimated Water Demand</span>
                  <div className="text-2xl font-extrabold text-slate-800 mt-1">
                    {recommendation.water_quantity_litres.toLocaleString()} L
                  </div>
                  <span className="text-[11px] text-slate-400">Total gross volume required</span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-center">
                  <span className="text-xs font-semibold text-slate-500 uppercase">Volumetric Demand (m³)</span>
                  <div className="text-2xl font-extrabold text-teal-700 mt-1">
                    {recommendation.water_quantity_m3} m³
                  </div>
                  <span className="text-[11px] text-slate-400">Cubic metres water quota</span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-center">
                  <span className="text-xs font-semibold text-slate-500 uppercase">Pump Run Duration</span>
                  <div className="text-2xl font-extrabold text-emerald-700 mt-1">
                    ~{recommendation.suggested_duration_minutes} mins
                  </div>
                  <span className="text-[11px] text-slate-400">At standard emitter flow rate</span>
                </div>
              </div>
            )}

            {/* Rules Triggered Breakdown (Section 7 requirement: Show the rules triggered) */}
            <div>
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                Expert System Decision Rules Triggered:
              </h4>

              <div className="space-y-2">
                {recommendation.rules_triggered && recommendation.rules_triggered.map((rule, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:border-emerald-300 transition-colors"
                  >
                    <div>
                      <span className="font-extrabold text-emerald-700 mr-2">{rule.rule}:</span>
                      <span className="text-slate-700 font-medium">{rule.condition}</span>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold self-start sm:self-auto shrink-0">
                      {rule.outcome}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Optional Machine Learning 72-Hour Prediction Box */}
            {recommendation.ml_prediction && (
              <div className="p-4 rounded-xl bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-teal-700" />
                    <h4 className="text-xs font-bold text-teal-900 uppercase tracking-wider">
                      Machine Learning 72-Hour Soil Moisture Forecast
                    </h4>
                  </div>
                  <span className="text-[11px] font-semibold text-teal-700 bg-white/80 px-2 py-0.5 rounded-md border border-teal-200">
                    {recommendation.ml_prediction.model_type}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="bg-white p-2.5 rounded-lg border border-teal-100">
                    <span className="text-[11px] text-slate-400 block">Daily Depletion Rate</span>
                    <span className="text-base font-bold text-slate-800">
                      -{recommendation.ml_prediction.daily_depletion_rate_pct}% / day
                    </span>
                  </div>

                  <div className="bg-white p-2.5 rounded-lg border border-teal-100">
                    <span className="text-[11px] text-slate-400 block">In 24 Hours</span>
                    <span className="text-base font-bold text-slate-800">
                      {recommendation.ml_prediction.predicted_moisture_24h}%
                    </span>
                  </div>

                  <div className="bg-white p-2.5 rounded-lg border border-teal-100">
                    <span className="text-[11px] text-slate-400 block">In 48 Hours</span>
                    <span className="text-base font-bold text-slate-800">
                      {recommendation.ml_prediction.predicted_moisture_48h}%
                    </span>
                  </div>

                  <div className="bg-white p-2.5 rounded-lg border border-teal-100">
                    <span className="text-[11px] text-slate-400 block">Drought Stress Risk</span>
                    <span className={`text-base font-bold ${
                      recommendation.ml_prediction.drought_stress_risk === 'High'
                        ? 'text-rose-600'
                        : recommendation.ml_prediction.drought_stress_risk === 'Moderate'
                        ? 'text-amber-600'
                        : 'text-emerald-600'
                    }`}>
                      {recommendation.ml_prediction.drought_stress_risk} Risk
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Execute Prescription Button */}
            <div className="pt-3 flex items-center justify-between">
              <span className="text-xs text-slate-400">
                Action will update field moisture and log consumption in the database.
              </span>

              {appliedSuccess ? (
                <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm">
                  <Check className="w-4 h-4" />
                  <span>Irrigation Applied & Logged!</span>
                </div>
              ) : (
                <button
                  onClick={handleApplyIrrigation}
                  disabled={applying || !recommendation.decision.includes('REQUIRED')}
                  className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm shadow-md transition-all ${
                    recommendation.decision.includes('REQUIRED')
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Play className="w-4 h-4" />
                  <span>{applying ? 'Logging Cycle...' : 'Execute Recommended Irrigation'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
