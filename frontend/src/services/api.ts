const API_BASE = '/api';

export const api = {
  // Auth
  login: async (credentials: { email?: string; username?: string; password?: string }) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    });
    return res.json();
  },

  register: async (userData: any) => {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    return res.json();
  },

  // Dashboard
  getDashboardStats: async () => {
    const res = await fetch(`${API_BASE}/dashboard/stats`);
    return res.json();
  },

  // Fields
  getFields: async () => {
    const res = await fetch(`${API_BASE}/fields`);
    return res.json();
  },

  getField: async (id: number) => {
    const res = await fetch(`${API_BASE}/fields/${id}`);
    return res.json();
  },

  createField: async (fieldData: any) => {
    const res = await fetch(`${API_BASE}/fields`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fieldData)
    });
    return res.json();
  },

  updateField: async (id: number, fieldData: any) => {
    const res = await fetch(`${API_BASE}/fields/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fieldData)
    });
    return res.json();
  },

  deleteField: async (id: number) => {
    const res = await fetch(`${API_BASE}/fields/${id}`, {
      method: 'DELETE'
    });
    return res.json();
  },

  // Crops
  getCrops: async () => {
    const res = await fetch(`${API_BASE}/crops`);
    return res.json();
  },

  createCrop: async (cropData: any) => {
    const res = await fetch(`${API_BASE}/crops`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cropData)
    });
    return res.json();
  },

  updateCrop: async (id: number, cropData: any) => {
    const res = await fetch(`${API_BASE}/crops/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cropData)
    });
    return res.json();
  },

  deleteCrop: async (id: number) => {
    const res = await fetch(`${API_BASE}/crops/${id}`, {
      method: 'DELETE'
    });
    return res.json();
  },

  // Sensors
  getSensorReadings: async (fieldId?: number) => {
    const url = fieldId ? `${API_BASE}/sensors/readings?field_id=${fieldId}` : `${API_BASE}/sensors/readings`;
    const res = await fetch(url);
    return res.json();
  },

  getSensorDevices: async () => {
    const res = await fetch(`${API_BASE}/sensors/devices`);
    return res.json();
  },

  simulateSensor: async (fieldId: number, moisturePct?: number) => {
    const res = await fetch(`${API_BASE}/sensors/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ field_id: fieldId, moisture_pct: moisturePct })
    });
    return res.json();
  },

  ingestIotSensor: async (data: { device_uid: string; moisture_pct: number; soil_temp_c?: number; battery?: number }) => {
    const res = await fetch(`${API_BASE}/sensors/ingest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  // Weather
  getWeather: async () => {
    const res = await fetch(`${API_BASE}/weather`);
    return res.json();
  },

  // AI Recommendations
  getRecommendations: async (fieldId?: number) => {
    const url = fieldId ? `${API_BASE}/recommendations?field_id=${fieldId}` : `${API_BASE}/recommendations`;
    const res = await fetch(url);
    return res.json();
  },

  evaluateFieldAI: async (fieldId: number, waterAvailability: string = 'Adequate') => {
    const res = await fetch(`${API_BASE}/recommendations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ field_id: fieldId, water_availability: waterAvailability })
    });
    return res.json();
  },

  // Calculator
  calculateWaterRequirement: async (params: any) => {
    const res = await fetch(`${API_BASE}/calculator`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    });
    return res.json();
  },

  // Methods
  getIrrigationMethods: async () => {
    const res = await fetch(`${API_BASE}/irrigation-methods`);
    return res.json();
  },

  // Alerts
  getAlerts: async () => {
    const res = await fetch(`${API_BASE}/alerts`);
    return res.json();
  },

  markAlertRead: async (alertId?: number, markAll: boolean = false) => {
    const res = await fetch(`${API_BASE}/alerts`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ alert_id: alertId, mark_all: markAll })
    });
    return res.json();
  },

  // Analytics & Logging
  getAnalytics: async () => {
    const res = await fetch(`${API_BASE}/analytics`);
    return res.json();
  },

  logIrrigation: async (data: { field_id: number; water_volume_litres: number; duration_minutes: number; method: string; notes?: string }) => {
    const res = await fetch(`${API_BASE}/irrigation/log`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  // Settings
  getSettings: async () => {
    const res = await fetch(`${API_BASE}/settings`);
    return res.json();
  },

  updateSettings: async (settingsData: any) => {
    const res = await fetch(`${API_BASE}/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settingsData)
    });
    return res.json();
  }
};
