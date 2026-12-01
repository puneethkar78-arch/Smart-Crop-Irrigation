export interface User {
  id: number;
  username: string;
  email: string;
  role: 'farmer' | 'admin';
  full_name: string;
  token?: string;
  profile?: {
    contact_number?: string;
    farm_location?: string;
    farm_size_hectares?: number;
    preferred_language?: string;
  };
}

export interface Crop {
  id: number;
  name: string;
  scientific_name: string;
  category: string;
  min_moisture_pct: number;
  max_moisture_pct: number;
  optimal_moisture_pct: number;
  base_kc: number;
  flowering_kc: number;
  harvesting_kc: number;
  root_depth_m: number;
  water_req_mm: number;
  growth_duration_days: number;
  description: string;
  suitable_soils: string;
  irrigation_frequency_days: number;
}

export interface Field {
  id: number;
  user_id: number;
  name: string;
  area_hectares: number;
  soil_type: string;
  current_moisture: number;
  soil_ph: number;
  crop_id: number;
  crop_name?: string;
  scientific_name?: string;
  crop_growth_stage: string;
  planting_date: string;
  irrigation_method: string;
  water_source: string;
  min_moisture_pct?: number;
  max_moisture_pct?: number;
  optimal_moisture_pct?: number;
  root_depth_m?: number;
  water_req_mm?: number;
  latitude?: number;
  longitude?: number;
}

export interface SensorReading {
  id: number;
  field_id: number;
  field_name?: string;
  moisture_pct: number;
  soil_temp_c: number;
  condition: 'Critical' | 'Low' | 'Optimal' | 'High';
  is_simulated: number;
  sensor_device_id?: number;
  device_name?: string;
  device_uid?: string;
  recorded_at: string;
}

export interface SensorDevice {
  id: number;
  device_name: string;
  device_uid: string;
  device_type: string;
  field_id: number;
  field_name?: string;
  status: 'online' | 'offline' | 'maintenance';
  battery_level: number;
  last_reading_time?: string;
  is_simulated: number;
}

export interface WeatherCurrent {
  location: string;
  temperature_c: number;
  humidity_pct: number;
  rainfall_mm: number;
  wind_speed_kmh: number;
  weather_condition: string;
  rainfall_prob_pct: number;
  forecast_summary: string;
  is_simulated: number;
}

export interface WeatherForecastDay {
  day: string;
  temp_max: number;
  temp_min: number;
  humidity: number;
  condition: string;
  rainfall_prob_pct: number;
  expected_rainfall_mm: number;
  is_simulated: number;
}

export interface WeatherData {
  current: WeatherCurrent;
  forecast_7_day: WeatherForecastDay[];
  impact_analysis: {
    evapotranspiration_rate: string;
    soil_drying_speed: string;
    recommended_irrigation_timing: string;
    upcoming_rain_event: string;
  };
  data_source: string;
  is_simulated: number;
}

export interface RuleTriggered {
  rule: string;
  condition: string;
  outcome: string;
}

export interface MLPrediction {
  daily_depletion_rate_pct: number;
  predicted_moisture_24h: number;
  predicted_moisture_48h: number;
  predicted_moisture_72h: number;
  drought_stress_risk: 'Low' | 'Moderate' | 'High';
  model_type: string;
}

export interface Recommendation {
  id?: number;
  field_id: number;
  field_name?: string;
  crop_id?: number;
  crop_name?: string;
  decision: string;
  decision_code: string;
  severity: 'critical' | 'warning' | 'optimal' | 'info';
  reason: string;
  suggested_action: string;
  rules_triggered: RuleTriggered[];
  confidence_pct: number;
  water_quantity_litres: number;
  water_quantity_m3: number;
  suggested_duration_minutes: number;
  soil_status?: string;
  current_moisture?: number;
  min_threshold?: number;
  optimal_threshold?: number;
  max_threshold?: number;
  ml_prediction?: MLPrediction;
  created_at?: string;
}

export interface CalculatorResult {
  crop_name: string;
  growth_stage: string;
  kc_value: number;
  etc_daily_mm: number;
  field_area_ha: number;
  soil_type: string;
  field_capacity_pct: number;
  wilting_point_pct: number;
  current_moisture_pct: number;
  irrigation_method: string;
  efficiency_pct: number;
  net_depth_mm: number;
  gross_depth_mm: number;
  water_required_litres: number;
  water_required_m3: number;
  duration_minutes: number;
  duration_formatted: string;
  pump_flow_rate_lph: number;
  baseline_flood_litres: number;
  water_saved_litres: number;
  water_saved_m3: number;
  water_savings_pct: number;
  agronomic_note: string;
}

export interface IrrigationMethodInfo {
  id: string;
  name: string;
  water_efficiency_pct: number;
  water_efficiency_category: string;
  description: string;
  advantages: string[];
  limitations: string[];
  suitable_crops: string[];
  cost_category: string;
  roi_payback_years: string;
}

export interface AlertItem {
  id: number;
  field_id?: number;
  field_name?: string;
  alert_type: string;
  priority: 'critical' | 'warning' | 'info';
  title: string;
  message: string;
  is_read: number;
  created_at: string;
}

export interface IrrigationHistoryItem {
  id: number;
  field_id: number;
  field_name: string;
  irrigation_date: string;
  water_volume_litres: number;
  water_volume_m3: number;
  duration_minutes: number;
  method: string;
  water_saved_litres: number;
  notes?: string;
}

export interface AnalyticsData {
  summary: {
    total_litres: number;
    total_m3: number;
    total_saved_litres: number;
    total_saved_m3: number;
    total_events: number;
  };
  daily_usage: { date: string; litres_used: number; litres_saved: number }[];
  field_consumption: { field_name: string; total_litres: number; saved_litres: number; sessions_count: number }[];
  method_distribution: { method: string; total_litres: number; count: number }[];
  history_log: IrrigationHistoryItem[];
}
