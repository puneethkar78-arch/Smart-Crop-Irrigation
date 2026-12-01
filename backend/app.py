import os
import json
import random
from datetime import datetime, timedelta
from flask import Flask, request, jsonify
from flask_cors import CORS
from werkzeug.security import check_password_hash, generate_password_hash

from database import get_db_connection, init_db
from ai_engine import RuleBasedAdvisor, MLMoisturePredictor
from calculator import WaterRequirementCalculator

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}})

advisor = RuleBasedAdvisor()
predictor = MLMoisturePredictor()

# Initialize DB on start
init_db()

# --- Helper Utilities ---
def dict_from_row(row):
    return dict(row) if row else None

def dicts_from_rows(rows):
    return [dict(r) for r in rows]

# ==========================================
# 1. AUTHENTICATION
# ==========================================
@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email_or_user = data.get('email', '').strip()
    password = data.get('password', '').strip()

    if not email_or_user or not password:
        return jsonify({'error': 'Email and password are required.'}), 400

    conn = get_db_connection()
    user = conn.execute(
        "SELECT * FROM users WHERE email = ? OR username = ?",
        (email_or_user, email_or_user)
    ).fetchone()

    if not user or not check_password_hash(user['password_hash'], password):
        conn.close()
        return jsonify({'error': 'Invalid credentials. Please verify your email and password.'}), 401

    profile = conn.execute(
        "SELECT * FROM farmer_profiles WHERE user_id = ?",
        (user['id'],)
    ).fetchone()
    conn.close()

    user_dict = dict(user)
    user_dict.pop('password_hash', None)
    if profile:
        user_dict['profile'] = dict(profile)
    user_dict['token'] = f"mock-token-aquacrop-{user['id']}-{user['role']}"

    return jsonify({
        'message': 'Login successful',
        'user': user_dict
    })

@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    username = data.get('username', '').strip()
    email = data.get('email', '').strip()
    password = data.get('password', '').strip()
    full_name = data.get('full_name', '').strip()
    role = data.get('role', 'farmer').strip() # 'farmer' or 'admin'
    contact = data.get('contact_number', '')
    location = data.get('farm_location', 'Punjab Agro Valley')

    if not username or not email or not password or not full_name:
        return jsonify({'error': 'Please fill all required fields.'}), 400

    conn = get_db_connection()
    existing = conn.execute("SELECT id FROM users WHERE email = ? OR username = ?", (email, username)).fetchone()
    if existing:
        conn.close()
        return jsonify({'error': 'User with this email or username already exists.'}), 409

    pwd_hash = generate_password_hash(password)
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO users (username, email, password_hash, role, full_name) VALUES (?, ?, ?, ?, ?)",
        (username, email, pwd_hash, role, full_name)
    )
    user_id = cur.lastrowid

    cur.execute(
        "INSERT INTO farmer_profiles (user_id, contact_number, farm_location, farm_size_hectares) VALUES (?, ?, ?, ?)",
        (user_id, contact, location, float(data.get('farm_size_hectares', 5.0)))
    )
    conn.commit()
    conn.close()

    return jsonify({'message': 'Registration successful. You can now log in.'}), 201

# ==========================================
# 2. DASHBOARD STATS
# ==========================================
@app.route('/api/dashboard/stats', methods=['GET'])
def get_dashboard_stats():
    conn = get_db_connection()

    # Total cultivated area and field count
    area_row = conn.execute("SELECT SUM(area_hectares) as total_area, COUNT(id) as field_count FROM fields").fetchone()
    total_area = area_row['total_area'] or 0.0
    field_count = area_row['field_count'] or 0

    # Average current soil moisture
    moist_row = conn.execute("SELECT AVG(current_moisture) as avg_moisture FROM fields").fetchone()
    avg_moisture = round(moist_row['avg_moisture'] or 45.0, 1)

    # Total water consumed & saved
    history_row = conn.execute("SELECT SUM(water_volume_litres) as total_litres, SUM(water_saved_litres) as total_saved FROM irrigation_history").fetchone()
    total_water_litres = history_row['total_litres'] or 0
    total_water_saved = history_row['total_saved'] or 0

    # Active alerts count
    unread_alerts = conn.execute("SELECT COUNT(id) as cnt FROM irrigation_alerts WHERE is_read = 0").fetchone()['cnt']

    # Latest weather (from most recent field or default)
    weather = conn.execute("SELECT * FROM weather_records ORDER BY recorded_at DESC LIMIT 1").fetchone()

    # Fields list with crop details
    fields = conn.execute('''
        SELECT f.*, c.name as crop_name, c.min_moisture_pct, c.max_moisture_pct, c.optimal_moisture_pct
        FROM fields f
        LEFT JOIN crops c ON f.crop_id = c.id
        ORDER BY f.id ASC
    ''').fetchall()

    # Latest recommendations
    recs = conn.execute('''
        SELECT r.*, f.name as field_name, c.name as crop_name
        FROM irrigation_recommendations r
        JOIN fields f ON r.field_id = f.id
        LEFT JOIN crops c ON r.crop_id = c.id
        ORDER BY r.created_at DESC LIMIT 5
    ''').fetchall()

    # Recent irrigation activity
    recent_activity = conn.execute('''
        SELECT h.*, f.name as field_name
        FROM irrigation_history h
        JOIN fields f ON h.field_id = f.id
        ORDER BY h.irrigation_date DESC LIMIT 5
    ''').fetchall()

    conn.close()

    return jsonify({
        'total_cultivated_area_ha': round(total_area, 1),
        'field_count': field_count,
        'avg_soil_moisture': avg_moisture,
        'total_water_consumed_litres': total_water_litres,
        'total_water_saved_litres': total_water_saved,
        'unread_alerts_count': unread_alerts,
        'latest_weather': dict_from_row(weather) if weather else {
            'temperature_c': 24.5, 'humidity_pct': 58, 'rainfall_mm': 0.0,
            'weather_condition': 'Sunny', 'rainfall_prob_pct': 10, 'is_simulated': 1
        },
        'fields': [dict(f) for f in fields],
        'recent_recommendations': [dict(r) for r in recs],
        'recent_activity': [dict(a) for a in recent_activity]
    })

# ==========================================
# 3. FIELDS MANAGEMENT
# ==========================================
@app.route('/api/fields', methods=['GET', 'POST'])
def manage_fields():
    conn = get_db_connection()

    if request.method == 'GET':
        fields = conn.execute('''
            SELECT f.*, c.name as crop_name, c.scientific_name, c.min_moisture_pct, c.max_moisture_pct, c.optimal_moisture_pct
            FROM fields f
            LEFT JOIN crops c ON f.crop_id = c.id
            ORDER BY f.id ASC
        ''').fetchall()
        conn.close()
        return jsonify([dict(f) for f in fields])

    elif request.method == 'POST':
        data = request.get_json() or {}
        name = data.get('name', '').strip()
        area = float(data.get('area_hectares', 1.0))
        soil_type = data.get('soil_type', 'Loam')
        crop_id = data.get('crop_id')
        stage = data.get('crop_growth_stage', 'Vegetative')
        planting_date = data.get('planting_date', datetime.now().strftime('%Y-%m-%d'))
        method = data.get('irrigation_method', 'Drip Irrigation')
        water_source = data.get('water_source', 'Tube Well / Borewell')
        user_id = data.get('user_id', 2) # default farmer

        if not name:
            conn.close()
            return jsonify({'error': 'Field name is required.'}), 400

        cur = conn.cursor()
        cur.execute('''
            INSERT INTO fields (user_id, name, area_hectares, soil_type, current_moisture, soil_ph, crop_id,
                                crop_growth_stage, planting_date, irrigation_method, water_source)
            VALUES (?, ?, ?, ?, 48.0, 6.8, ?, ?, ?, ?, ?)
        ''', (user_id, name, area, soil_type, crop_id, stage, planting_date, method, water_source))
        new_field_id = cur.lastrowid

        # Also register a default sensor device for this new field
        cur.execute('''
            INSERT INTO sensor_devices (device_name, device_uid, device_type, field_id, status, battery_level, is_simulated)
            VALUES (?, ?, 'ESP32_Capacitive', ?, 'online', 98, 1)
        ''', (f"Probe for {name}", f"ESP32-GEN-{new_field_id}", new_field_id))

        conn.commit()
        conn.close()
        return jsonify({'message': 'Field created successfully', 'field_id': new_field_id}), 201

@app.route('/api/fields/<int:field_id>', methods=['GET', 'PUT', 'DELETE'])
def field_detail(field_id):
    conn = get_db_connection()

    if request.method == 'GET':
        field = conn.execute('''
            SELECT f.*, c.name as crop_name, c.min_moisture_pct, c.max_moisture_pct, c.optimal_moisture_pct,
                   c.root_depth_m, c.water_req_mm
            FROM fields f
            LEFT JOIN crops c ON f.crop_id = c.id
            WHERE f.id = ?
        ''', (field_id,)).fetchone()
        conn.close()
        if not field:
            return jsonify({'error': 'Field not found'}), 404
        return jsonify(dict(field))

    elif request.method == 'PUT':
        data = request.get_json() or {}
        conn.execute('''
            UPDATE fields
            SET name = ?, area_hectares = ?, soil_type = ?, crop_id = ?, crop_growth_stage = ?,
                planting_date = ?, irrigation_method = ?, water_source = ?, soil_ph = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        ''', (
            data.get('name'), float(data.get('area_hectares', 1.0)), data.get('soil_type'),
            data.get('crop_id'), data.get('crop_growth_stage'), data.get('planting_date'),
            data.get('irrigation_method'), data.get('water_source'), float(data.get('soil_ph', 6.8)),
            field_id
        ))
        conn.commit()
        conn.close()
        return jsonify({'message': 'Field updated successfully'})

    elif request.method == 'DELETE':
        conn.execute("DELETE FROM fields WHERE id = ?", (field_id,))
        conn.commit()
        conn.close()
        return jsonify({'message': 'Field deleted successfully'})

# ==========================================
# 4. CROPS MANAGEMENT (Admin & Farmer view)
# ==========================================
@app.route('/api/crops', methods=['GET', 'POST'])
def manage_crops():
    conn = get_db_connection()

    if request.method == 'GET':
        crops = conn.execute("SELECT * FROM crops ORDER BY name ASC").fetchall()
        conn.close()
        return jsonify([dict(c) for c in crops])

    elif request.method == 'POST':
        data = request.get_json() or {}
        name = data.get('name', '').strip()
        if not name:
            conn.close()
            return jsonify({'error': 'Crop name is required.'}), 400

        cur = conn.cursor()
        cur.execute('''
            INSERT INTO crops (name, scientific_name, category, min_moisture_pct, max_moisture_pct,
                               optimal_moisture_pct, base_kc, flowering_kc, harvesting_kc, root_depth_m,
                               water_req_mm, growth_duration_days, description, suitable_soils, irrigation_frequency_days)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            name, data.get('scientific_name', ''), data.get('category', 'Cereals'),
            float(data.get('min_moisture_pct', 40.0)), float(data.get('max_moisture_pct', 70.0)),
            float(data.get('optimal_moisture_pct', 55.0)), float(data.get('base_kc', 0.4)),
            float(data.get('flowering_kc', 1.15)), float(data.get('harvesting_kc', 0.5)),
            float(data.get('root_depth_m', 0.8)), float(data.get('water_req_mm', 500.0)),
            int(data.get('growth_duration_days', 120)), data.get('description', ''),
            data.get('suitable_soils', 'Loam'), int(data.get('irrigation_frequency_days', 5))
        ))
        crop_id = cur.lastrowid
        conn.commit()
        conn.close()
        return jsonify({'message': 'Crop created successfully', 'crop_id': crop_id}), 201

@app.route('/api/crops/<int:crop_id>', methods=['PUT', 'DELETE'])
def update_crop(crop_id):
    conn = get_db_connection()
    if request.method == 'PUT':
        data = request.get_json() or {}
        conn.execute('''
            UPDATE crops
            SET name = ?, scientific_name = ?, category = ?, min_moisture_pct = ?, max_moisture_pct = ?,
                optimal_moisture_pct = ?, base_kc = ?, flowering_kc = ?, harvesting_kc = ?, root_depth_m = ?,
                water_req_mm = ?, growth_duration_days = ?, description = ?, suitable_soils = ?, irrigation_frequency_days = ?
            WHERE id = ?
        ''', (
            data.get('name'), data.get('scientific_name'), data.get('category'),
            float(data.get('min_moisture_pct', 40.0)), float(data.get('max_moisture_pct', 70.0)),
            float(data.get('optimal_moisture_pct', 55.0)), float(data.get('base_kc', 0.4)),
            float(data.get('flowering_kc', 1.15)), float(data.get('harvesting_kc', 0.5)),
            float(data.get('root_depth_m', 0.8)), float(data.get('water_req_mm', 500.0)),
            int(data.get('growth_duration_days', 120)), data.get('description'),
            data.get('suitable_soils'), int(data.get('irrigation_frequency_days', 5)), crop_id
        ))
        conn.commit()
        conn.close()
        return jsonify({'message': 'Crop updated successfully'})

    elif request.method == 'DELETE':
        conn.execute("DELETE FROM crops WHERE id = ?", (crop_id,))
        conn.commit()
        conn.close()
        return jsonify({'message': 'Crop deleted successfully'})

# ==========================================
# 5. SOIL MOISTURE MONITORING & SENSORS
# ==========================================
@app.route('/api/sensors/readings', methods=['GET'])
def get_sensor_readings():
    field_id = request.args.get('field_id', type=int)
    conn = get_db_connection()

    if field_id:
        readings = conn.execute('''
            SELECT smr.*, f.name as field_name, sd.device_name, sd.device_uid
            FROM soil_moisture_readings smr
            JOIN fields f ON smr.field_id = f.id
            LEFT JOIN sensor_devices sd ON smr.sensor_device_id = sd.id
            WHERE smr.field_id = ?
            ORDER BY smr.recorded_at ASC
        ''', (field_id,)).fetchall()
    else:
        readings = conn.execute('''
            SELECT smr.*, f.name as field_name, sd.device_name, sd.device_uid
            FROM soil_moisture_readings smr
            JOIN fields f ON smr.field_id = f.id
            LEFT JOIN sensor_devices sd ON smr.sensor_device_id = sd.id
            ORDER BY smr.recorded_at DESC LIMIT 100
        ''').fetchall()

    conn.close()
    return jsonify([dict(r) for r in readings])

@app.route('/api/sensors/devices', methods=['GET', 'POST'])
def manage_sensor_devices():
    conn = get_db_connection()
    if request.method == 'GET':
        devices = conn.execute('''
            SELECT sd.*, f.name as field_name
            FROM sensor_devices sd
            LEFT JOIN fields f ON sd.field_id = f.id
            ORDER BY sd.id ASC
        ''').fetchall()
        conn.close()
        return jsonify([dict(d) for d in devices])

    elif request.method == 'POST':
        data = request.get_json() or {}
        cur = conn.cursor()
        cur.execute('''
            INSERT INTO sensor_devices (device_name, device_uid, device_type, field_id, status, battery_level, is_simulated)
            VALUES (?, ?, ?, ?, 'online', ?, ?)
        ''', (
            data.get('device_name', 'IoT Sensor Probe'),
            data.get('device_uid', f"IOT-{random.randint(1000, 9999)}"),
            data.get('device_type', 'ESP32_Capacitive'),
            data.get('field_id'),
            int(data.get('battery_level', 95)),
            int(data.get('is_simulated', 0)) # hardware or simulated
        ))
        dev_id = cur.lastrowid
        conn.commit()
        conn.close()
        return jsonify({'message': 'Device registered successfully', 'device_id': dev_id}), 201

@app.route('/api/sensors/simulate', methods=['POST'])
def simulate_sensor_reading():
    """
    Simulates a live sensor pulse for a field, clearly tagged with is_simulated = 1.
    Allows user to test what happens when moisture drops or rises.
    """
    data = request.get_json() or {}
    field_id = data.get('field_id', 1)
    force_moisture = data.get('moisture_pct') # optional override

    conn = get_db_connection()
    field = conn.execute("SELECT * FROM fields WHERE id = ?", (field_id,)).fetchone()
    if not field:
        conn.close()
        return jsonify({'error': 'Field not found'}), 404

    crop = conn.execute("SELECT * FROM crops WHERE id = ?", (field['crop_id'],)).fetchone()
    min_moist = crop['min_moisture_pct'] if crop else 35.0
    max_moist = crop['max_moisture_pct'] if crop else 70.0

    if force_moisture is not None:
        new_moisture = round(float(force_moisture), 1)
    else:
        # Subtle realistic drift (-1.5% to +0.5%)
        delta = random.choice([-2.0, -1.5, -1.0, -0.5, 0.2, -0.8])
        new_moisture = max(15.0, min(95.0, round(field['current_moisture'] + delta, 1)))

    soil_temp = round(21.0 + random.uniform(0.5, 3.5), 1)

    # Condition rating
    if new_moisture < min_moist - 5.0:
        cond = 'Critical'
    elif new_moisture < min_moist:
        cond = 'Low'
    elif new_moisture > max_moist:
        cond = 'High'
    else:
        cond = 'Optimal'

    cur = conn.cursor()
    # Update field current moisture
    cur.execute("UPDATE fields SET current_moisture = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", (new_moisture, field_id))

    # Insert into history with is_simulated = 1
    cur.execute('''
        INSERT INTO soil_moisture_readings (field_id, moisture_pct, soil_temp_c, condition, is_simulated, recorded_at)
        VALUES (?, ?, ?, ?, 1, CURRENT_TIMESTAMP)
    ''', (field_id, new_moisture, soil_temp, cond))

    # Generate alert if critical or high
    if cond == 'Critical':
        cur.execute('''
            INSERT INTO irrigation_alerts (field_id, alert_type, priority, title, message)
            VALUES (?, 'moisture_low', 'critical', 'Critical Low Moisture Alert', ?)
        ''', (field_id, f"Field '{field['name']}' has dropped to {new_moisture}%, below critical wilting threshold ({min_moist}%). Immediate irrigation advised."))
    elif cond == 'High':
        cur.execute('''
            INSERT INTO irrigation_alerts (field_id, alert_type, priority, title, message)
            VALUES (?, 'moisture_high', 'warning', 'Excessive Soil Moisture', ?)
        ''', (field_id, f"Field '{field['name']}' reached {new_moisture}%, exceeding {max_moist}%. Risk of root hypoxia."))

    conn.commit()
    conn.close()

    return jsonify({
        'message': 'Simulated sensor reading recorded successfully',
        'field_id': field_id,
        'moisture_pct': new_moisture,
        'soil_temp_c': soil_temp,
        'condition': cond,
        'is_simulated': 1
    })

@app.route('/api/sensors/ingest', methods=['POST'])
def ingest_iot_sensor():
    """
    Hardware API Endpoint for ESP32 / Arduino / DHT IoT probes.
    Payload: { "device_uid": "ESP32-SOIL-001", "moisture_pct": 38.4, "soil_temp_c": 22.1, "battery": 94 }
    Flags data with is_simulated = 0 (Actual Hardware Data).
    """
    data = request.get_json() or {}
    device_uid = data.get('device_uid')
    moisture = data.get('moisture_pct')
    soil_temp = data.get('soil_temp_c', 22.0)
    battery = data.get('battery')

    if not device_uid or moisture is None:
        return jsonify({'error': 'device_uid and moisture_pct are required'}), 400

    conn = get_db_connection()
    device = conn.execute("SELECT * FROM sensor_devices WHERE device_uid = ?", (device_uid,)).fetchone()

    if not device:
        conn.close()
        return jsonify({'error': f'Device {device_uid} is not registered.'}), 404

    field_id = device['field_id']
    moisture_val = round(float(moisture), 1)
    temp_val = round(float(soil_temp), 1)

    cond = 'Optimal'
    if moisture_val < 35.0:
        cond = 'Critical'
    elif moisture_val < 45.0:
        cond = 'Low'
    elif moisture_val > 75.0:
        cond = 'High'

    cur = conn.cursor()
    # Update device heartbeat
    cur.execute('''
        UPDATE sensor_devices
        SET last_reading_time = CURRENT_TIMESTAMP, battery_level = COALESCE(?, battery_level), status = 'online'
        WHERE id = ?
    ''', (battery, device['id']))

    # Update field current moisture if device assigned to field
    if field_id:
        cur.execute("UPDATE fields SET current_moisture = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", (moisture_val, field_id))
        cur.execute('''
            INSERT INTO soil_moisture_readings (field_id, moisture_pct, soil_temp_c, condition, is_simulated, sensor_device_id, recorded_at)
            VALUES (?, ?, ?, ?, 0, ?, CURRENT_TIMESTAMP)
        ''', (field_id, moisture_val, temp_val, cond, device['id']))

    conn.commit()
    conn.close()

    return jsonify({
        'status': 'success',
        'message': 'Hardware sensor telemetric data ingested successfully',
        'is_simulated': 0,
        'device_uid': device_uid,
        'moisture_pct': moisture_val
    })

# ==========================================
# 6. WEATHER MONITORING
# ==========================================
@app.route('/api/weather', methods=['GET'])
def get_weather():
    """
    Returns daily overview, 7-day forecast, rainfall probability, and irrigation impact analysis.
    Labeled as Simulated / API-Ready Architecture.
    """
    conn = get_db_connection()
    current_rec = conn.execute("SELECT * FROM weather_records ORDER BY recorded_at DESC LIMIT 1").fetchone()
    conn.close()

    curr = dict(current_rec) if current_rec else {
        'location': 'Ludhiana Agro Zone, Punjab',
        'temperature_c': 24.5,
        'humidity_pct': 58.0,
        'rainfall_mm': 0.0,
        'wind_speed_kmh': 11.2,
        'weather_condition': 'Partly Cloudy',
        'rainfall_prob_pct': 15.0,
        'forecast_summary': 'Partly cloudy sky with zero precipitation expected next 48 hours.',
        'is_simulated': 1
    }

    # 7-day realistic forecast generator
    days = ['Today', 'Tomorrow', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7']
    conditions = ['Clear', 'Sunny', 'Partly Cloudy', 'Scattered Clouds', 'Light Rain', 'Overcast', 'Sunny']
    forecast = []
    base_temp = curr.get('temperature_c', 25.0)

    for i, d in enumerate(days):
        t = round(base_temp + (i % 3) * 1.2 - (i % 2) * 0.8, 1)
        rain_prob = 15 if i < 3 else (65 if i == 4 else 20)
        rain_amt = 12.5 if i == 4 else 0.0
        cond = 'Light Rain' if i == 4 else conditions[i % len(conditions)]
        forecast.append({
            'day': d,
            'temp_max': t + 3.0,
            'temp_min': max(12.0, t - 6.0),
            'humidity': 55 + (i * 3) % 25,
            'condition': cond,
            'rainfall_prob_pct': rain_prob,
            'expected_rainfall_mm': rain_amt,
            'is_simulated': 1
        })

    # Irrigation impact analysis
    impact = {
        'evapotranspiration_rate': 'Moderate (4.2 mm/day)',
        'soil_drying_speed': 'Normal',
        'recommended_irrigation_timing': 'Early morning (06:00 - 08:30) or Evening (17:30 - 19:30) to reduce evaporative losses by 28%.',
        'upcoming_rain_event': 'Moderate rainfall probable on Day 5 (65% chance). Farmers with non-critical moisture can plan water delay accordingly.'
    }

    return jsonify({
        'current': curr,
        'forecast_7_day': forecast,
        'impact_analysis': impact,
        'data_source': 'AquaCrop Agro-Meteorological Simulator (API-Ready for Open-Meteo / IMD)',
        'is_simulated': 1
    })

# ==========================================
# 7. AI IRRIGATION RECOMMENDATIONS
# ==========================================
@app.route('/api/recommendations', methods=['GET', 'POST'])
def handle_recommendations():
    conn = get_db_connection()

    if request.method == 'GET':
        field_id = request.args.get('field_id', type=int)
        if field_id:
            recs = conn.execute('''
                SELECT r.*, f.name as field_name, f.current_moisture, c.name as crop_name
                FROM irrigation_recommendations r
                JOIN fields f ON r.field_id = f.id
                LEFT JOIN crops c ON r.crop_id = c.id
                WHERE r.field_id = ?
                ORDER BY r.created_at DESC
            ''', (field_id,)).fetchall()
        else:
            recs = conn.execute('''
                SELECT r.*, f.name as field_name, f.current_moisture, c.name as crop_name
                FROM irrigation_recommendations r
                JOIN fields f ON r.field_id = f.id
                LEFT JOIN crops c ON r.crop_id = c.id
                ORDER BY r.created_at DESC LIMIT 20
            ''').fetchall()

        conn.close()
        parsed = []
        for r in recs:
            d = dict(r)
            if d.get('rules_triggered_json'):
                try:
                    d['rules_triggered'] = json.loads(d['rules_triggered_json'])
                except Exception:
                    d['rules_triggered'] = []
            parsed.append(d)
        return jsonify(parsed)

    elif request.method == 'POST':
        # On-demand AI Evaluation for a specific field
        data = request.get_json() or {}
        field_id = data.get('field_id', 1)
        water_availability = data.get('water_availability', 'Adequate')

        field = conn.execute("SELECT * FROM fields WHERE id = ?", (field_id,)).fetchone()
        if not field:
            conn.close()
            return jsonify({'error': 'Field not found'}), 404

        crop = conn.execute("SELECT * FROM crops WHERE id = ?", (field['crop_id'],)).fetchone()
        if not crop:
            crop = conn.execute("SELECT * FROM crops LIMIT 1").fetchone()

        weather = conn.execute("SELECT * FROM weather_records ORDER BY recorded_at DESC LIMIT 1").fetchone()
        weather_dict = dict(weather) if weather else {
            'temperature_c': 24.5, 'humidity_pct': 58.0, 'rainfall_mm': 0.0,
            'rainfall_prob_pct': 15.0, 'wind_speed_kmh': 10.0
        }

        # Run Rule-Based AI Engine
        result = advisor.evaluate(dict(field), dict(crop), weather_dict, water_availability)

        # Run ML Moisture Predictor
        ml_pred = predictor.predict_depletion(
            current_moisture=result['current_moisture'],
            temp_c=weather_dict.get('temperature_c', 25.0),
            humidity_pct=weather_dict.get('humidity_pct', 55.0),
            wind_speed=weather_dict.get('wind_speed_kmh', 10.0),
            rainfall_prob=weather_dict.get('rainfall_prob_pct', 15.0),
            kc=crop['flowering_kc'] if 'flowering' in str(field['crop_growth_stage']).lower() else crop['base_kc']
        )
        result['ml_prediction'] = ml_pred

        # Save recommendation to database
        cur = conn.cursor()
        cur.execute('''
            INSERT INTO irrigation_recommendations (
                field_id, crop_id, decision, reason, suggested_action,
                rules_triggered_json, confidence_pct, water_quantity_litres,
                water_quantity_m3, suggested_duration_minutes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            field_id, crop['id'], result['decision'], result['reason'], result['suggested_action'],
            json.dumps(result['rules_triggered']), result['confidence_pct'], result['water_quantity_litres'],
            result['water_quantity_m3'], result['suggested_duration_minutes']
        ))
        conn.commit()
        conn.close()

        result['field_name'] = field['name']
        result['crop_name'] = crop['name']
        return jsonify(result), 200

# ==========================================
# 8. SMART WATER REQUIREMENT CALCULATOR
# ==========================================
@app.route('/api/calculator', methods=['POST'])
def calculate_water_requirement():
    data = request.get_json() or {}
    crop_name = data.get('crop_name', 'Wheat')
    field_area_ha = float(data.get('field_area_ha', 1.0))
    soil_type = data.get('soil_type', 'Loam')
    growth_stage = data.get('growth_stage', 'Vegetative')
    current_moisture = float(data.get('current_moisture', 40.0))
    irrigation_method = data.get('irrigation_method', 'Drip Irrigation')
    flow_rate = float(data.get('flow_rate_lph', 25000.0))
    efficiency = data.get('custom_efficiency')

    result = WaterRequirementCalculator.calculate(
        crop_name=crop_name,
        field_area_ha=field_area_ha,
        soil_type=soil_type,
        growth_stage=growth_stage,
        current_moisture=current_moisture,
        irrigation_method=irrigation_method,
        pump_flow_rate_lph=flow_rate,
        custom_efficiency=efficiency
    )
    return jsonify(result)

# ==========================================
# 9. IRRIGATION METHODS ADVISOR
# ==========================================
@app.route('/api/irrigation-methods', methods=['GET'])
def get_irrigation_methods():
    methods = [
        {
            'id': 'drip',
            'name': 'Drip Irrigation',
            'water_efficiency_pct': 90,
            'water_efficiency_category': 'Very High (90 - 95%)',
            'description': 'Water is delivered slowly and precisely directly to the plant root zone through a network of valves, pipes, tubing, and emitters.',
            'advantages': [
                'Saves 40% to 60% water compared to surface flood irrigation',
                'Minimizes weed growth since inter-row spaces stay dry',
                'Allows simultaneous fertigation (applying fertilizers in water)',
                'Functions well on undulating or uneven terrain'
            ],
            'limitations': [
                'Higher initial capital cost and installation setup',
                'Emitters prone to clogging from mineral deposits or algae without proper filtration',
                'Requires regular maintenance and flushing'
            ],
            'suitable_crops': ['Tomato', 'Potato', 'Cotton', 'Sugarcane', 'Groundnut', 'Orchards', 'Vegetables'],
            'cost_category': 'Moderate to High',
            'roi_payback_years': '1.5 - 2.5 Years'
        },
        {
            'id': 'sprinkler',
            'name': 'Sprinkler Irrigation',
            'water_efficiency_pct': 75,
            'water_efficiency_category': 'High (75 - 80%)',
            'description': 'Water is piped to central locations and distributed by overhead high-pressure sprinklers simulating natural rainfall droplets.',
            'advantages': [
                'Uniform distribution of water across sandy and rolling land',
                'Protects tender crops from light frost and microclimate heat stress',
                'Lower labor requirement than manual flood basins'
            ],
            'limitations': [
                'High wind speeds cause severe spray drift and uneven droplet distribution',
                'Evaporative water losses under hot midday sun',
                'Foliar wetness may increase fungal leaf diseases on susceptible crops'
            ],
            'suitable_crops': ['Wheat', 'Maize', 'Groundnut', 'Chickpea', 'Barley', 'Pastures'],
            'cost_category': 'Moderate',
            'roi_payback_years': '2 - 3 Years'
        },
        {
            'id': 'furrow',
            'name': 'Furrow Irrigation',
            'water_efficiency_pct': 60,
            'water_efficiency_category': 'Moderate (60 - 65%)',
            'description': 'Water flows by gravity down small shallow channels or furrows between crop ridges, wetting the root profile from sides.',
            'advantages': [
                'Lower equipment setup investment than pressurized piping',
                'Reduces plant crown wetting compared to border flooding',
                'Good for row-planted crops on gently sloping ground'
            ],
            'limitations': [
                'Significant tailwater runoff and deep percolation loss',
                'Requires meticulous land leveling and uniform grade slope',
                'Inefficient in highly coarse sandy soils'
            ],
            'suitable_crops': ['Sugarcane', 'Cotton', 'Maize', 'Potato'],
            'cost_category': 'Low to Moderate',
            'roi_payback_years': 'Immediate (Low Capex)'
        },
        {
            'id': 'surface',
            'name': 'Surface / Flood Irrigation',
            'water_efficiency_pct': 50,
            'water_efficiency_category': 'Low (45 - 55%)',
            'description': 'Water is introduced over the entire soil surface by gravity flow across basins, checks, or borders.',
            'advantages': [
                'Minimal initial infrastructure or equipment capital',
                'Simple operation not reliant on electricity pumps where canals exist',
                'Effective for ponding required in wetland paddy rice'
            ],
            'limitations': [
                'Severe water wastage (up to 50% lost to evaporation and deep seepage)',
                'Risk of soil waterlogging, nutrient leaching, and root hypoxia',
                'Encourages vigorous weed proliferation across the entire bed'
            ],
            'suitable_crops': ['Paddy Rice', 'Wetland Cereals'],
            'cost_category': 'Low',
            'roi_payback_years': 'Baseline / Traditional'
        }
    ]
    return jsonify(methods)

# ==========================================
# 10. ALERTS & NOTIFICATIONS
# ==========================================
@app.route('/api/alerts', methods=['GET', 'PUT'])
def handle_alerts():
    conn = get_db_connection()

    if request.method == 'GET':
        alerts = conn.execute('''
            SELECT a.*, f.name as field_name
            FROM irrigation_alerts a
            LEFT JOIN fields f ON a.field_id = f.id
            ORDER BY a.created_at DESC
        ''').fetchall()
        conn.close()
        return jsonify([dict(a) for a in alerts])

    elif request.method == 'PUT':
        data = request.get_json() or {}
        alert_id = data.get('alert_id')
        mark_all = data.get('mark_all', False)

        cur = conn.cursor()
        if mark_all:
            cur.execute("UPDATE irrigation_alerts SET is_read = 1")
        elif alert_id:
            cur.execute("UPDATE irrigation_alerts SET is_read = 1 WHERE id = ?", (alert_id,))
        conn.commit()
        conn.close()
        return jsonify({'message': 'Alerts updated successfully'})

# ==========================================
# 11. WATER USAGE ANALYTICS & LOGGING
# ==========================================
@app.route('/api/analytics', methods=['GET'])
def get_analytics():
    conn = get_db_connection()

    # 1. Total summary stats
    tot = conn.execute('''
        SELECT SUM(water_volume_litres) as total_litres,
               SUM(water_saved_litres) as total_saved_litres,
               COUNT(id) as total_events
        FROM irrigation_history
    ''').fetchone()

    # 2. Daily water usage (last 14 days)
    daily_rows = conn.execute('''
        SELECT DATE(irrigation_date) as date,
               SUM(water_volume_litres) as litres_used,
               SUM(water_saved_litres) as litres_saved
        FROM irrigation_history
        GROUP BY DATE(irrigation_date)
        ORDER BY date ASC
    ''').fetchall()

    # 3. Field-wise consumption breakdown
    field_rows = conn.execute('''
        SELECT f.name as field_name,
               SUM(h.water_volume_litres) as total_litres,
               SUM(h.water_saved_litres) as saved_litres,
               COUNT(h.id) as sessions_count
        FROM irrigation_history h
        JOIN fields f ON h.field_id = f.id
        GROUP BY f.id, f.name
    ''').fetchall()

    # 4. Method-wise breakdown
    method_rows = conn.execute('''
        SELECT method, SUM(water_volume_litres) as total_litres, COUNT(id) as count
        FROM irrigation_history
        GROUP BY method
    ''').fetchall()

    # 5. Full history log
    history_log = conn.execute('''
        SELECT h.*, f.name as field_name
        FROM irrigation_history h
        JOIN fields f ON h.field_id = f.id
        ORDER BY h.irrigation_date DESC
    ''').fetchall()

    conn.close()

    return jsonify({
        'summary': {
            'total_litres': tot['total_litres'] or 0,
            'total_m3': round((tot['total_litres'] or 0) / 1000.0, 2),
            'total_saved_litres': tot['total_saved_litres'] or 0,
            'total_saved_m3': round((tot['total_saved_litres'] or 0) / 1000.0, 2),
            'total_events': tot['total_events'] or 0
        },
        'daily_usage': [dict(r) for r in daily_rows],
        'field_consumption': [dict(r) for r in field_rows],
        'method_distribution': [dict(r) for r in method_rows],
        'history_log': [dict(r) for r in history_log]
    })

@app.route('/api/irrigation/log', methods=['POST'])
def log_irrigation_event():
    """
    Manually log an irrigation cycle performed by farmer, updating field moisture and savings.
    """
    data = request.get_json() or {}
    field_id = data.get('field_id')
    volume_litres = float(data.get('water_volume_litres', 50000.0))
    duration_minutes = int(data.get('duration_minutes', 60))
    method = data.get('method', 'Drip Irrigation')
    notes = data.get('notes', 'Scheduled irrigation applied.')

    if not field_id:
        return jsonify({'error': 'Field ID is required'}), 400

    conn = get_db_connection()
    field = conn.execute("SELECT * FROM fields WHERE id = ?", (field_id,)).fetchone()
    if not field:
        conn.close()
        return jsonify({'error': 'Field not found'}), 404

    volume_m3 = round(volume_litres / 1000.0, 2)
    # Estimate water saved compared to surface flood irrigation (flood uses ~1.8x)
    water_saved = round(volume_litres * 0.40) if method in ['Drip Irrigation', 'Sprinkler Irrigation'] else 0.0

    # Moisture increase estimate: roughly +15% restored
    new_moisture = min(85.0, round(field['current_moisture'] + 15.0, 1))

    cur = conn.cursor()
    cur.execute('''
        INSERT INTO irrigation_history (field_id, irrigation_date, water_volume_litres, water_volume_m3,
                                        duration_minutes, method, water_saved_litres, notes, logged_by)
        VALUES (?, CURRENT_TIMESTAMP, ?, ?, ?, ?, ?, ?, ?)
    ''', (field_id, volume_litres, volume_m3, duration_minutes, method, water_saved, notes, field['user_id']))

    # Update field moisture
    cur.execute("UPDATE fields SET current_moisture = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", (new_moisture, field_id))

    # Add reading log
    cur.execute('''
        INSERT INTO soil_moisture_readings (field_id, moisture_pct, soil_temp_c, condition, is_simulated, recorded_at)
        VALUES (?, ?, 21.0, 'Optimal', 1, CURRENT_TIMESTAMP)
    ''', (field_id, new_moisture))

    conn.commit()
    conn.close()

    return jsonify({
        'message': 'Irrigation cycle logged successfully',
        'field_name': field['name'],
        'new_moisture_pct': new_moisture,
        'water_volume_litres': volume_litres
    }), 201

# ==========================================
# 12. SETTINGS / POLICIES
# ==========================================
@app.route('/api/settings', methods=['GET', 'PUT'])
def handle_settings():
    conn = get_db_connection()
    if request.method == 'GET':
        profile = conn.execute('''
            SELECT u.id, u.username, u.email, u.full_name, u.role,
                   fp.contact_number, fp.farm_location, fp.farm_size_hectares, fp.preferred_language
            FROM users u
            LEFT JOIN farmer_profiles fp ON u.id = fp.user_id
            WHERE u.id = 2 -- Default Farmer Ramesh
        ''').fetchone()
        conn.close()
        return jsonify(dict(profile) if profile else {})

    elif request.method == 'PUT':
        data = request.get_json() or {}
        user_id = data.get('user_id', 2)
        cur = conn.cursor()
        cur.execute("UPDATE users SET full_name = ?, email = ? WHERE id = ?", (data.get('full_name'), data.get('email'), user_id))
        cur.execute('''
            UPDATE farmer_profiles
            SET contact_number = ?, farm_location = ?, farm_size_hectares = ?, preferred_language = ?
            WHERE user_id = ?
        ''', (data.get('contact_number'), data.get('farm_location'), float(data.get('farm_size_hectares', 5.0)), data.get('preferred_language', 'English'), user_id))
        conn.commit()
        conn.close()
        return jsonify({'message': 'Profile settings updated successfully'})


if __name__ == '__main__':
    print("AquaCrop AI Backend starting on http://localhost:5000 ...")
    app.run(host='0.0.0.0', port=5000, debug=True)
