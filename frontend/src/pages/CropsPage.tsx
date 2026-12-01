import React, { useState, useEffect } from 'react';
import {
  Wheat,
  Plus,
  Edit2,
  Trash2,
  Droplets,
  Calendar,
  Layers,
  Sparkles,
  X,
  ShieldCheck,
  Info
} from 'lucide-react';
import { api } from '../services/api';
import { Crop, User } from '../types';
import { SimulationBadge } from '../components/SimulationBadge';

export const CropsPage: React.FC<{ user?: User | null }> = ({ user }) => {
  const [crops, setCrops] = useState<Crop[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCrop, setEditingCrop] = useState<Crop | null>(null);

  const isAdmin = user?.role === 'admin';

  const [formData, setFormData] = useState({
    name: '',
    scientific_name: '',
    category: 'Cereals',
    min_moisture_pct: 35.0,
    max_moisture_pct: 70.0,
    optimal_moisture_pct: 55.0,
    base_kc: 0.4,
    flowering_kc: 1.15,
    harvesting_kc: 0.5,
    root_depth_m: 0.8,
    water_req_mm: 500.0,
    growth_duration_days: 120,
    description: '',
    suitable_soils: 'Loam, Clay Loam',
    irrigation_frequency_days: 5
  });

  const loadCrops = async () => {
    try {
      setLoading(true);
      const data = await api.getCrops();
      setCrops(data);
    } catch (err) {
      console.error("Failed to load crops", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCrops();
  }, []);

  const openAddModal = () => {
    setEditingCrop(null);
    setFormData({
      name: '',
      scientific_name: '',
      category: 'Cereals',
      min_moisture_pct: 40.0,
      max_moisture_pct: 70.0,
      optimal_moisture_pct: 55.0,
      base_kc: 0.4,
      flowering_kc: 1.15,
      harvesting_kc: 0.5,
      root_depth_m: 0.8,
      water_req_mm: 500.0,
      growth_duration_days: 120,
      description: '',
      suitable_soils: 'Loam, Clay Loam',
      irrigation_frequency_days: 5
    });
    setShowModal(true);
  };

  const openEditModal = (crop: Crop) => {
    setEditingCrop(crop);
    setFormData({
      name: crop.name,
      scientific_name: crop.scientific_name,
      category: crop.category,
      min_moisture_pct: crop.min_moisture_pct,
      max_moisture_pct: crop.max_moisture_pct,
      optimal_moisture_pct: crop.optimal_moisture_pct,
      base_kc: crop.base_kc,
      flowering_kc: crop.flowering_kc,
      harvesting_kc: crop.harvesting_kc,
      root_depth_m: crop.root_depth_m,
      water_req_mm: crop.water_req_mm,
      growth_duration_days: crop.growth_duration_days,
      description: crop.description,
      suitable_soils: crop.suitable_soils,
      irrigation_frequency_days: crop.irrigation_frequency_days
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCrop) {
        await api.updateCrop(editingCrop.id, formData);
      } else {
        await api.createCrop(formData);
      }
      setShowModal(false);
      loadCrops();
    } catch (err) {
      console.error("Failed to save crop", err);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this crop specification?")) return;
    try {
      await api.deleteCrop(id);
      loadCrops();
    } catch (err) {
      console.error("Failed to delete crop", err);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800">
              Crop Agronomic Catalog & Phenology
            </h2>
            <SimulationBadge label="FAO-56 Calibrated" />
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Reference database of optimal soil moisture thresholds, FAO crop coefficients (Kc), water requirements, and rooting depths.
          </p>
        </div>

        {isAdmin ? (
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm shadow-md transition-all self-start md:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Crop Spec (Admin)</span>
          </button>
        ) : (
          <div className="text-xs font-semibold text-slate-500 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl flex items-center gap-1.5">
            <Info className="w-4 h-4 text-emerald-600" />
            <span>Viewing as Farmer (Admin can edit policies)</span>
          </div>
        )}
      </div>

      {/* Crop Cards Grid */}
      {loading ? (
        <div className="text-center py-12 text-slate-400">Loading crops catalog...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {crops.map((crop) => (
            <div
              key={crop.id}
              className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
            >
              <div className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      {crop.category}
                    </span>
                    <h3 className="text-lg font-bold text-slate-800 mt-1">
                      {crop.name}
                    </h3>
                    <p className="text-xs italic text-slate-400">{crop.scientific_name}</p>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditModal(crop)}
                        className="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg hover:bg-slate-50"
                        title="Edit Crop"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(crop.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                        title="Delete Crop"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-600 mt-3 line-clamp-2 leading-relaxed">
                  {crop.description}
                </p>

                {/* Moisture Band Pill */}
                <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-500">Optimal Moisture:</span>
                    <span className="font-extrabold text-emerald-700">{crop.optimal_moisture_pct}%</span>
                  </div>
                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full"
                      style={{ width: `${crop.optimal_moisture_pct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400 mt-1">
                    <span>Wilting: {crop.min_moisture_pct}%</span>
                    <span>Max: {crop.max_moisture_pct}%</span>
                  </div>
                </div>

                {/* Key Metrics Grid */}
                <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Flowering Kc</span>
                    <span className="font-bold text-slate-800">{crop.flowering_kc}</span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Total Season Water</span>
                    <span className="font-bold text-slate-800">{crop.water_req_mm} mm</span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Root Depth</span>
                    <span className="font-bold text-slate-800">{crop.root_depth_m} m</span>
                  </div>

                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 block text-[11px]">Growth Period</span>
                    <span className="font-bold text-slate-800">{crop.growth_duration_days} days</span>
                  </div>
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between">
                <span>Suitable Soils: {crop.suitable_soils}</span>
                <span className="font-semibold text-emerald-700">~{crop.irrigation_frequency_days}d interval</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Crop Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <h3 className="font-bold text-lg text-slate-800">
                {editingCrop ? 'Edit Crop Parameters' : 'Add New Agricultural Crop Specification'}
              </h3>
              <button onClick={() => setShowModal(false)} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">Crop Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-purple-500 font-medium"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">Scientific Name</label>
                  <input
                    type="text"
                    value={formData.scientific_name}
                    onChange={(e) => setFormData({ ...formData, scientific_name: e.target.value })}
                    className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-purple-500 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">Min Moisture %</label>
                  <input
                    type="number"
                    step="0.5"
                    value={formData.min_moisture_pct}
                    onChange={(e) => setFormData({ ...formData, min_moisture_pct: parseFloat(e.target.value) || 30 })}
                    className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-purple-500 font-medium"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">Optimal %</label>
                  <input
                    type="number"
                    step="0.5"
                    value={formData.optimal_moisture_pct}
                    onChange={(e) => setFormData({ ...formData, optimal_moisture_pct: parseFloat(e.target.value) || 55 })}
                    className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-purple-500 font-medium"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">Max %</label>
                  <input
                    type="number"
                    step="0.5"
                    value={formData.max_moisture_pct}
                    onChange={(e) => setFormData({ ...formData, max_moisture_pct: parseFloat(e.target.value) || 75 })}
                    className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-purple-500 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">Base Kc</label>
                  <input
                    type="number"
                    step="0.05"
                    value={formData.base_kc}
                    onChange={(e) => setFormData({ ...formData, base_kc: parseFloat(e.target.value) || 0.4 })}
                    className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-purple-500 font-medium"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">Flowering Kc</label>
                  <input
                    type="number"
                    step="0.05"
                    value={formData.flowering_kc}
                    onChange={(e) => setFormData({ ...formData, flowering_kc: parseFloat(e.target.value) || 1.15 })}
                    className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-purple-500 font-medium"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">Root Depth (m)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={formData.root_depth_m}
                    onChange={(e) => setFormData({ ...formData, root_depth_m: parseFloat(e.target.value) || 0.8 })}
                    className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-purple-500 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-purple-500 font-medium"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-sm font-bold bg-purple-600 hover:bg-purple-700 text-white shadow-sm"
                >
                  {editingCrop ? 'Save Changes' : 'Save Crop Spec'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
