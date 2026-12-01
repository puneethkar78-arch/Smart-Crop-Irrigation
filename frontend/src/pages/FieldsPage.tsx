import React, { useState, useEffect } from 'react';
import {
  Sprout,
  Plus,
  Edit2,
  Trash2,
  Droplets,
  Calendar,
  Layers,
  MapPin,
  CheckCircle,
  AlertCircle,
  X,
  Sparkles,
  Play
} from 'lucide-react';
import { api } from '../services/api';
import { Field, Crop } from '../types';
import { SimulationBadge } from '../components/SimulationBadge';

export const FieldsPage: React.FC<{ onNavigateToAdvisor?: (fieldId: number) => void }> = ({
  onNavigateToAdvisor
}) => {
  const [fields, setFields] = useState<Field[]>([]);
  const [crops, setCrops] = useState<Crop[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingField, setEditingField] = useState<Field | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    area_hectares: 2.5,
    soil_type: 'Loam',
    soil_ph: 6.8,
    crop_id: 1,
    crop_growth_stage: 'Vegetative',
    planting_date: new Date().toISOString().split('T')[0],
    irrigation_method: 'Drip Irrigation',
    water_source: 'Tube Well / Borewell'
  });

  const soilTypes = ['Loam', 'Clay Loam', 'Clay', 'Silt Loam', 'Sandy Loam', 'Sandy'];
  const stages = ['Germination', 'Vegetative', 'Flowering', 'Yield Formation', 'Ripening'];
  const methods = ['Drip Irrigation', 'Sprinkler Irrigation', 'Furrow Irrigation', 'Surface Irrigation'];
  const sources = ['Tube Well / Borewell', 'Canal', 'Rainwater Harvesting Pond', 'River Pump'];

  const loadData = async () => {
    try {
      setLoading(true);
      const [fieldsData, cropsData] = await Promise.all([api.getFields(), api.getCrops()]);
      setFields(fieldsData);
      setCrops(cropsData);
      if (cropsData.length > 0 && !formData.crop_id) {
        setFormData(prev => ({ ...prev, crop_id: cropsData[0].id }));
      }
    } catch (err) {
      console.error("Failed to load fields data", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAddModal = () => {
    setEditingField(null);
    setFormData({
      name: '',
      area_hectares: 2.5,
      soil_type: 'Loam',
      soil_ph: 6.8,
      crop_id: crops[0]?.id || 1,
      crop_growth_stage: 'Vegetative',
      planting_date: new Date().toISOString().split('T')[0],
      irrigation_method: 'Drip Irrigation',
      water_source: 'Tube Well / Borewell'
    });
    setShowModal(true);
  };

  const openEditModal = (field: Field) => {
    setEditingField(field);
    setFormData({
      name: field.name,
      area_hectares: field.area_hectares,
      soil_type: field.soil_type,
      soil_ph: field.soil_ph,
      crop_id: field.crop_id,
      crop_growth_stage: field.crop_growth_stage,
      planting_date: field.planting_date || new Date().toISOString().split('T')[0],
      irrigation_method: field.irrigation_method,
      water_source: field.water_source
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingField) {
        await api.updateField(editingField.id, formData);
      } else {
        await api.createField(formData);
      }
      setShowModal(false);
      loadData();
    } catch (err) {
      console.error("Failed to save field", err);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.deleteField(id);
      setDeleteConfirmId(null);
      loadData();
    } catch (err) {
      console.error("Failed to delete field", err);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800">
              Farmer Field Management
            </h2>
            <SimulationBadge />
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Manage your cultivated parcels, soil properties, crop lifecycle, and localized irrigation sources.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-600/20 transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Field</span>
        </button>
      </div>

      {/* Field Cards Grid */}
      {loading ? (
        <div className="text-center py-12 text-slate-400">Loading fields...</div>
      ) : fields.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-200">
          <Sprout className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="font-bold text-slate-700">No fields added yet</h3>
          <p className="text-sm text-slate-400 mt-1 mb-4">Add your first agricultural parcel to start automated monitoring.</p>
          <button
            onClick={openAddModal}
            className="px-4 py-2 bg-emerald-600 text-white rounded-xl font-bold text-sm"
          >
            Add Field Now
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {fields.map((field) => {
            const crop = crops.find(c => c.id === field.crop_id);
            const isMoistureLow = field.current_moisture < (field.min_moisture_pct || 35);
            return (
              <div
                key={field.id}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
              >
                {/* Card Header */}
                <div className="p-5 border-b border-slate-100">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                        {crop?.name || 'Crop'} ({field.area_hectares} ha)
                      </span>
                      <h3 className="text-lg font-bold text-slate-800 mt-1">
                        {field.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditModal(field)}
                        className="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg hover:bg-slate-50 transition-colors"
                        title="Edit Field"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeleteConfirmId(field.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                        title="Delete Field"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Soil Moisture Bar */}
                  <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-slate-600 flex items-center gap-1">
                        <Droplets className="w-3.5 h-3.5 text-teal-600" />
                        Soil Moisture
                      </span>
                      <span className={`font-bold ${isMoistureLow ? 'text-rose-600' : 'text-emerald-700'}`}>
                        {field.current_moisture}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          field.current_moisture < 35
                            ? 'bg-rose-500'
                            : field.current_moisture < 45
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, field.current_moisture)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400 mt-1 font-medium">
                      <span>Min: {field.min_moisture_pct || 35}%</span>
                      <span>Target: {field.optimal_moisture_pct || 55}%</span>
                    </div>
                  </div>
                </div>

                {/* Details Grid */}
                <div className="p-5 space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-50">
                    <span className="text-slate-400">Growth Stage:</span>
                    <span className="font-semibold text-slate-700">{field.crop_growth_stage}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-50">
                    <span className="text-slate-400">Soil Type & pH:</span>
                    <span className="font-semibold text-slate-700">{field.soil_type} (pH {field.soil_ph})</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-50">
                    <span className="text-slate-400">Irrigation Method:</span>
                    <span className="font-semibold text-slate-700">{field.irrigation_method}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-50">
                    <span className="text-slate-400">Water Source:</span>
                    <span className="font-semibold text-slate-700">{field.water_source}</span>
                  </div>
                  <div className="flex justify-between py-1">
                    <span className="text-slate-400">Planting Date:</span>
                    <span className="font-semibold text-slate-700">{field.planting_date || 'N/A'}</span>
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="p-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between">
                  <button
                    onClick={() => onNavigateToAdvisor ? onNavigateToAdvisor(field.id) : null}
                    className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Run AI Prescription</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <h3 className="font-bold text-lg text-slate-800">
                {editingField ? 'Edit Field Information' : 'Add New Agricultural Parcel'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                  Field Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. East Valley - Tomato Patch"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-emerald-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                    Area (Hectares) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    required
                    value={formData.area_hectares}
                    onChange={(e) => setFormData({ ...formData, area_hectares: parseFloat(e.target.value) || 0.1 })}
                    className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-emerald-500 font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                    Soil pH Level
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="4.0"
                    max="9.0"
                    value={formData.soil_ph}
                    onChange={(e) => setFormData({ ...formData, soil_ph: parseFloat(e.target.value) || 6.8 })}
                    className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-emerald-500 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                    Cultivated Crop *
                  </label>
                  <select
                    value={formData.crop_id}
                    onChange={(e) => setFormData({ ...formData, crop_id: parseInt(e.target.value) })}
                    className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-emerald-500 font-medium"
                  >
                    {crops.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                    Growth Stage *
                  </label>
                  <select
                    value={formData.crop_growth_stage}
                    onChange={(e) => setFormData({ ...formData, crop_growth_stage: e.target.value })}
                    className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-emerald-500 font-medium"
                  >
                    {stages.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                    Soil Texture *
                  </label>
                  <select
                    value={formData.soil_type}
                    onChange={(e) => setFormData({ ...formData, soil_type: e.target.value })}
                    className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-emerald-500 font-medium"
                  >
                    {soilTypes.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                    Planting Date
                  </label>
                  <input
                    type="date"
                    value={formData.planting_date}
                    onChange={(e) => setFormData({ ...formData, planting_date: e.target.value })}
                    className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-emerald-500 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                    Irrigation Method *
                  </label>
                  <select
                    value={formData.irrigation_method}
                    onChange={(e) => setFormData({ ...formData, irrigation_method: e.target.value })}
                    className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-emerald-500 font-medium"
                  >
                    {methods.map((m) => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-1">
                    Water Source *
                  </label>
                  <select
                    value={formData.water_source}
                    onChange={(e) => setFormData({ ...formData, water_source: e.target.value })}
                    className="w-full text-sm p-2.5 rounded-xl border border-slate-200 focus:outline-emerald-500 font-medium"
                  >
                    {sources.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                >
                  {editingField ? 'Save Changes' : 'Create Field'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg text-slate-800">Delete Field Parcel?</h3>
            <p className="text-xs text-slate-500 mt-1 mb-5">
              This will permanently remove the field, associated moisture telemetries, and historical irrigation logs.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirmId)}
                className="px-4 py-2 text-xs font-bold bg-rose-600 text-white hover:bg-rose-700 rounded-xl shadow-xs"
              >
                Yes, Delete Field
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
