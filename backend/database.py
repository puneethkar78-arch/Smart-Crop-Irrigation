import sqlite3
import os
import json
from datetime import datetime, timedelta
from werkzeug.security import generate_password_hash

DB_PATH = os.path.join(os.path.dirname(__file__), 'aquacrop.db')

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()

    # 1. Users
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'farmer', -- 'farmer' or 'admin'
        full_name TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )''')

    # 2. Farmer Profiles
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS farmer_profiles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER UNIQUE NOT NULL,
        contact_number TEXT,
        farm_location TEXT,
        farm_size_hectares REAL DEFAULT 0.0,
        preferred_language TEXT DEFAULT 'English',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    )''')

    # 3. Crops
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS crops (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        scientific_name TEXT,
        category TEXT, -- Cereals, Cash Crops, Vegetables, Pulses
        min_moisture_pct REAL NOT NULL,
        max_moisture_pct REAL NOT NULL,
        optimal_moisture_pct REAL NOT NULL,
        base_kc REAL NOT NULL, -- FAO Crop coefficient (Initial)
        flowering_kc REAL NOT NULL, -- Mid-season / Flowering Kc
        harvesting_kc REAL NOT NULL, -- Late season Kc
        root_depth_m REAL NOT NULL,
        water_req_mm REAL NOT NULL,
        growth_duration_days INTEGER NOT NULL,
        description TEXT,
        suitable_soils TEXT,
        irrigation_frequency_days INTEGER DEFAULT 4,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )''')

    # 4. Fields
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS fields (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        area_hectares REAL NOT NULL,
        soil_type TEXT NOT NULL, -- Clay, Loam, Sandy Loam, Sandy, Silt
        current_moisture REAL DEFAULT 45.0,
        soil_ph REAL DEFAULT 6.8,
        crop_id INTEGER,
        crop_growth_stage TEXT NOT NULL DEFAULT 'Vegetative', -- Germination, Vegetative, Flowering, Yield Formation, Ripening
        planting_date DATE,
        irrigation_method TEXT NOT NULL DEFAULT 'Drip Irrigation', -- Drip, Sprinkler, Furrow, Surface
        water_source TEXT NOT NULL DEFAULT 'Tube Well / Borewell', -- Canal, Borewell, Rainwater Pond, River
        latitude REAL,
        longitude REAL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
        FOREIGN KEY (crop_id) REFERENCES crops (id) ON DELETE SET NULL
    )''')

    # 5. Sensor Devices
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS sensor_devices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        device_name TEXT NOT NULL,
        device_uid TEXT UNIQUE NOT NULL,
        device_type TEXT NOT NULL, -- ESP32_Capacitive, Arduino_DHT, LoRa_Probe
        field_id INTEGER,
        status TEXT DEFAULT 'online', -- online, offline, maintenance
        battery_level INTEGER DEFAULT 95,
        last_reading_time TIMESTAMP,
        is_simulated INTEGER DEFAULT 1, -- 1=Simulated, 0=Hardware IoT
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (field_id) REFERENCES fields (id) ON DELETE SET NULL
    )''')

    # 6. Soil Moisture Readings
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS soil_moisture_readings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        field_id INTEGER NOT NULL,
        moisture_pct REAL NOT NULL,
        soil_temp_c REAL NOT NULL,
        condition TEXT NOT NULL, -- Critical, Low, Optimal, High
        is_simulated INTEGER DEFAULT 1, -- 1 for simulated, 0 for physical IoT
        sensor_device_id INTEGER,
        recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (field_id) REFERENCES fields (id) ON DELETE CASCADE,
        FOREIGN KEY (sensor_device_id) REFERENCES sensor_devices (id) ON DELETE SET NULL
    )''')

    # 7. Weather Records
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS weather_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        field_id INTEGER,
        location TEXT NOT NULL,
        temperature_c REAL NOT NULL,
        humidity_pct REAL NOT NULL,
        rainfall_mm REAL NOT NULL DEFAULT 0.0,
        wind_speed_kmh REAL NOT NULL DEFAULT 10.0,
        weather_condition TEXT NOT NULL DEFAULT 'Clear',
        rainfall_prob_pct REAL DEFAULT 10.0,
        forecast_summary TEXT,
        is_simulated INTEGER DEFAULT 1,
        recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (field_id) REFERENCES fields (id) ON DELETE SET NULL
    )''')

    # 8. Irrigation Recommendations
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS irrigation_recommendations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        field_id INTEGER NOT NULL,
        crop_id INTEGER,
        decision TEXT NOT NULL, -- IRRIGATION REQUIRED, IRRIGATION NOT REQUIRED, DELAY IRRIGATION, etc.
        reason TEXT NOT NULL,
        suggested_action TEXT NOT NULL,
        rules_triggered_json TEXT,
        confidence_pct REAL DEFAULT 95.0,
        water_quantity_litres REAL DEFAULT 0.0,
        water_quantity_m3 REAL DEFAULT 0.0,
        suggested_duration_minutes INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (field_id) REFERENCES fields (id) ON DELETE CASCADE,
        FOREIGN KEY (crop_id) REFERENCES crops (id) ON DELETE SET NULL
    )''')

    # 9. Irrigation History
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS irrigation_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        field_id INTEGER NOT NULL,
        irrigation_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        water_volume_litres REAL NOT NULL,
        water_volume_m3 REAL NOT NULL,
        duration_minutes INTEGER NOT NULL,
        method TEXT NOT NULL,
        water_saved_litres REAL DEFAULT 0.0,
        notes TEXT,
        logged_by INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (field_id) REFERENCES fields (id) ON DELETE CASCADE,
        FOREIGN KEY (logged_by) REFERENCES users (id) ON DELETE SET NULL
    )''')

    # 10. Irrigation Alerts
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS irrigation_alerts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        field_id INTEGER,
        alert_type TEXT NOT NULL, -- moisture_low, moisture_high, rainfall_forecast, heatwave, sensor_offline
        priority TEXT NOT NULL DEFAULT 'warning', -- critical, warning, info
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        is_read INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (field_id) REFERENCES fields (id) ON DELETE CASCADE
    )''')

    # 11. Irrigation Policies
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS irrigation_policies (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        crop_id INTEGER NOT NULL,
        stage TEXT NOT NULL,
        min_threshold REAL NOT NULL,
        max_threshold REAL NOT NULL,
        critical_flowering_threshold REAL NOT NULL,
        policy_notes TEXT,
        updated_by INTEGER,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (crop_id) REFERENCES crops (id) ON DELETE CASCADE
    )''')

    conn.commit()
    seed_data(conn)
    conn.close()

def seed_data(conn):
    cursor = conn.cursor()

    # Check if already seeded
    cursor.execute("SELECT COUNT(*) FROM users")
    if cursor.fetchone()[0] > 0:
        return

    # Seed Admin User
    admin_pass = generate_password_hash("admin123")
    cursor.execute('''
        INSERT INTO users (username, email, password_hash, role, full_name)
        VALUES (?, ?, ?, ?, ?)
    ''', ('admin', 'admin@aquacrop.ai', admin_pass, 'admin', 'System Administrator'))
    admin_id = cursor.lastrowid

    # Seed Farmer User
    farmer_pass = generate_password_hash("farmer123")
    cursor.execute('''
        INSERT INTO users (username, email, password_hash, role, full_name)
        VALUES (?, ?, ?, ?, ?)
    ''', ('farmer_ramesh', 'farmer@aquacrop.ai', farmer_pass, 'farmer', 'Ramesh Patel'))
    farmer_id = cursor.lastrowid

    cursor.execute('''
        INSERT INTO farmer_profiles (user_id, contact_number, farm_location, farm_size_hectares, preferred_language)
        VALUES (?, ?, ?, ?, ?)
    ''', (farmer_id, '+91 98765 43210', 'Green Valley Farm, Ludhiana, Punjab', 12.5, 'English'))

    # Seed Crops
    crops_data = [
        ('Wheat', 'Triticum aestivum', 'Cereals', 35.0, 65.0, 50.0, 0.4, 1.15, 0.4, 1.2, 450.0, 140, 'Winter staple cereal crop requiring balanced moisture.', 'Loam, Clay Loam', 7),
        ('Rice', 'Oryza sativa', 'Cereals', 60.0, 90.0, 75.0, 1.05, 1.20, 0.9, 0.8, 1200.0, 120, 'High water demand crop, traditionally flooded or alternate wetting/drying.', 'Clay, Clay Loam', 2),
        ('Cotton', 'Gossypium hirsutum', 'Cash Crops', 40.0, 70.0, 55.0, 0.45, 1.20, 0.6, 1.5, 750.0, 180, 'Sensitive to waterlogging during vegetative and ball development.', 'Deep Sandy Loam, Clay', 10),
        ('Maize', 'Zea mays', 'Cereals', 45.0, 75.0, 60.0, 0.4, 1.20, 0.6, 1.0, 550.0, 110, 'Requires adequate moisture during tasseling and silking.', 'Well-drained Loam, Silt Loam', 5),
        ('Groundnut', 'Arachis hypogaea', 'Pulses', 40.0, 65.0, 52.0, 0.4, 1.05, 0.6, 0.8, 450.0, 120, 'Needs critical moisture during flowering and peg penetration.', 'Sandy Loam, Loam', 6),
        ('Sugarcane', 'Saccharum officinarum', 'Cash Crops', 55.0, 80.0, 68.0, 0.4, 1.25, 0.75, 1.6, 1800.0, 360, 'Long duration crop with high water demand during tillering & elongation.', 'Clay Loam, Alluvial', 8),
        ('Tomato', 'Solanum lycopersicum', 'Vegetables', 45.0, 70.0, 58.0, 0.6, 1.15, 0.8, 0.7, 500.0, 90, 'Crucial to maintain steady moisture to avoid blossom end rot and fruit cracking.', 'Sandy Loam, Loam', 3),
        ('Potato', 'Solanum tuberosum', 'Vegetables', 50.0, 75.0, 65.0, 0.5, 1.15, 0.75, 0.6, 400.0, 90, 'Shallow rooted, sensitive to moisture fluctuations during tuber bulking.', 'Loose Sandy Loam, Silt', 4),
        ('Chickpea', 'Cicer arietinum', 'Pulses', 30.0, 55.0, 42.0, 0.4, 1.0, 0.35, 0.9, 300.0, 100, 'Drought-tolerant pulse; excess moisture encourages wilt and rust disease.', 'Sandy Loam, Clay Loam', 12)
    ]

    for crop in crops_data:
        cursor.execute('''
            INSERT INTO crops (name, scientific_name, category, min_moisture_pct, max_moisture_pct, optimal_moisture_pct,
                               base_kc, flowering_kc, harvesting_kc, root_depth_m, water_req_mm, growth_duration_days,
                               description, suitable_soils, irrigation_frequency_days)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', crop)

    # Seed Sample Fields for farmer Ramesh
    fields_data = [
        (farmer_id, 'North Field - Wheat Plot', 4.5, 'Loam', 32.5, 6.8, 1, 'Flowering', '2026-10-15', 'Drip Irrigation', 'Tube Well / Borewell', 30.9010, 75.8573),
        (farmer_id, 'South Riverfield - Tomato Patch', 2.0, 'Sandy Loam', 42.0, 6.5, 7, 'Flowering', '2026-11-01', 'Drip Irrigation', 'Canal', 30.9025, 75.8590),
        (farmer_id, 'East Sector - Sugarcane Estate', 5.0, 'Clay Loam', 62.0, 7.2, 6, 'Vegetative', '2026-06-20', 'Furrow Irrigation', 'Canal', 30.8995, 75.8615),
        (farmer_id, 'West Parcel - Maize Block', 3.0, 'Silt Loam', 58.0, 6.7, 4, 'Vegetative', '2026-10-25', 'Sprinkler Irrigation', 'Tube Well / Borewell', 30.9040, 75.8540)
    ]

    for field in fields_data:
        cursor.execute('''
            INSERT INTO fields (user_id, name, area_hectares, soil_type, current_moisture, soil_ph, crop_id,
                                crop_growth_stage, planting_date, irrigation_method, water_source, latitude, longitude)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', field)

    # Seed Sensor Devices
    devices_data = [
        ('ESP32 Capacitive Soil Probe A1', 'ESP32-SOIL-001', 'ESP32_Capacitive', 1, 'online', 92, 1),
        ('ESP32 Moisture & DHT22 B2', 'ESP32-DHT-002', 'ESP32_Capacitive', 2, 'online', 88, 1),
        ('LoRaWAN Agriculture Probe C3', 'LORA-SOIL-003', 'LoRa_Probe', 3, 'online', 97, 1),
        ('Arduino Multi-depth Sensor D4', 'ARD-SOIL-004', 'Arduino_DHT', 4, 'online', 85, 1)
    ]

    for dev in devices_data:
        cursor.execute('''
            INSERT INTO sensor_devices (device_name, device_uid, device_type, field_id, status, battery_level, is_simulated)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', dev)

    # Seed 7 days of historical soil moisture readings for fields
    now = datetime.now()
    conditions = ['Critical', 'Low', 'Optimal', 'High']
    for day in range(7, -1, -1):
        record_time = now - timedelta(days=day, hours=2)
        # Field 1: Wheat (currently dropping from 50 to 32.5)
        m1 = max(28.0, 52.0 - (7 - day) * 2.8)
        c1 = 'Critical' if m1 < 35 else ('Low' if m1 < 42 else 'Optimal')
        cursor.execute('''
            INSERT INTO soil_moisture_readings (field_id, moisture_pct, soil_temp_c, condition, is_simulated, sensor_device_id, recorded_at)
            VALUES (?, ?, ?, ?, 1, 1, ?)
        ''', (1, round(m1, 1), 21.5 + (day % 3)*0.5, c1, record_time.strftime('%Y-%m-%d %H:%M:%S')))

        # Field 2: Tomato
        m2 = 42.0 + (day % 4)*1.2
        c2 = 'Low' if m2 < 45 else 'Optimal'
        cursor.execute('''
            INSERT INTO soil_moisture_readings (field_id, moisture_pct, soil_temp_c, condition, is_simulated, sensor_device_id, recorded_at)
            VALUES (?, ?, ?, ?, 1, 2, ?)
        ''', (2, round(m2, 1), 22.8, c2, record_time.strftime('%Y-%m-%d %H:%M:%S')))

        # Field 3: Sugarcane
        m3 = 62.0 - (day % 3)*1.0
        cursor.execute('''
            INSERT INTO soil_moisture_readings (field_id, moisture_pct, soil_temp_c, condition, is_simulated, sensor_device_id, recorded_at)
            VALUES (?, ?, ?, 'Optimal', 1, 3, ?)
        ''', (3, round(m3, 1), 23.4, record_time.strftime('%Y-%m-%d %H:%M:%S')))

        # Field 4: Maize
        m4 = 58.0 + (day % 2)*1.5
        cursor.execute('''
            INSERT INTO soil_moisture_readings (field_id, moisture_pct, soil_temp_c, condition, is_simulated, sensor_device_id, recorded_at)
            VALUES (?, ?, ?, 'Optimal', 1, 4, ?)
        ''', (4, round(m4, 1), 22.0, record_time.strftime('%Y-%m-%d %H:%M:%S')))

    # Seed Weather Records
    weather_data = [
        (1, 'Ludhiana Agro Zone', 24.5, 58.0, 0.0, 11.2, 'Partly Cloudy', 15.0, 'Clear sky with scattered clouds, zero rain expected next 48h.', 1),
        (2, 'Ludhiana Agro Zone', 24.5, 58.0, 0.0, 11.2, 'Partly Cloudy', 15.0, 'Dry atmospheric condition, elevated solar radiation.', 1),
        (3, 'Ludhiana Agro Zone', 24.5, 58.0, 0.0, 11.2, 'Partly Cloudy', 15.0, 'Mild humidity, moderate evapotranspiration rate.', 1),
        (4, 'Ludhiana Agro Zone', 24.5, 58.0, 0.0, 11.2, 'Partly Cloudy', 15.0, 'Favorable growth conditions with minimal wind speed.', 1)
    ]
    for w in weather_data:
        cursor.execute('''
            INSERT INTO weather_records (field_id, location, temperature_c, humidity_pct, rainfall_mm, wind_speed_kmh,
                                         weather_condition, rainfall_prob_pct, forecast_summary, is_simulated)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', w)

    # Seed Irrigation History
    history_records = [
        (1, (now - timedelta(days=6)).strftime('%Y-%m-%d 06:30:00'), 180000, 180, 180, 'Drip Irrigation', 72000, 'Scheduled morning cycle during vegetative development.', farmer_id),
        (2, (now - timedelta(days=4)).strftime('%Y-%m-%d 07:00:00'), 95000, 95, 120, 'Drip Irrigation', 38000, 'Pre-flowering soil conditioning cycle.', farmer_id),
        (3, (now - timedelta(days=3)).strftime('%Y-%m-%d 17:00:00'), 450000, 450, 360, 'Furrow Irrigation', 90000, 'Canal rotation delivery applied evenly to furrows.', farmer_id),
        (4, (now - timedelta(days=2)).strftime('%Y-%m-%d 06:00:00'), 135000, 135, 150, 'Sprinkler Irrigation', 45000, 'Evening sprinkler distribution for uniform coverage.', farmer_id),
        (1, (now - timedelta(days=12)).strftime('%Y-%m-%d 06:00:00'), 175000, 175, 175, 'Drip Irrigation', 70000, 'Early vegetative irrigation.', farmer_id),
        (2, (now - timedelta(days=9)).strftime('%Y-%m-%d 07:30:00'), 90000, 90, 115, 'Drip Irrigation', 36000, 'Standard drip fertigation cycle.', farmer_id)
    ]
    for h in history_records:
        cursor.execute('''
            INSERT INTO irrigation_history (field_id, irrigation_date, water_volume_litres, water_volume_m3,
                                            duration_minutes, method, water_saved_litres, notes, logged_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', h)

    # Seed Active Alerts
    alerts = [
        (1, 'moisture_low', 'critical', 'Critical Soil Moisture Warning', 'Field "North Field - Wheat Plot" soil moisture dropped to 32.5%, below critical 35% threshold during Flowering stage.', 0),
        (2, 'moisture_low', 'warning', 'Soil Moisture Approaching Lower Bound', 'Field "South Riverfield - Tomato Patch" moisture is 42.0%, approaching optimal threshold (45.0%).', 0),
        (3, 'weather_forecast', 'info', 'Zero Precipitation Forecast', 'No rain predicted in Ludhiana Agro Zone for the next 48 hours. Monitor drip emitters.', 1),
        (4, 'sensor_status', 'info', 'IoT Sensor Online', 'Sensor probe ESP32-SOIL-001 operating normally with 92% battery level.', 1)
    ]
    for a in alerts:
        cursor.execute('''
            INSERT INTO irrigation_alerts (field_id, alert_type, priority, title, message, is_read)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', a)

    # Seed Initial Recommendation for Field 1
    rules_triggered = [
        {"rule": "RULE 1", "condition": "Soil moisture (32.5%) is below crop critical threshold (35.0%) and rainfall probability is low (15.0%).", "outcome": "TRIGGERED - Mandatory irrigation required to prevent permanent wilting."},
        {"rule": "RULE 6", "condition": "Crop is at 'Flowering' stage requiring maximum water availability (Kc = 1.15).", "outcome": "TRIGGERED - Elevated water dosage recommendation."}
    ]
    cursor.execute('''
        INSERT INTO irrigation_recommendations (field_id, crop_id, decision, reason, suggested_action,
                                                rules_triggered_json, confidence_pct, water_quantity_litres,
                                                water_quantity_m3, suggested_duration_minutes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ''', (1, 1, 'IRRIGATION REQUIRED',
          'Soil moisture (32.5%) is below the minimum required threshold (35.0%) for Wheat during the critical Flowering stage, and no significant rainfall is forecast (< 20%).',
          'Turn on Drip Irrigation system immediately. Apply 125,000 Litres (125 m³) over approximately 2 hours and 15 minutes at standard emitter flow rate.',
          json.dumps(rules_triggered), 96.5, 125000, 125, 135))

    conn.commit()

if __name__ == '__main__':
    init_db()
    print("Database initialized successfully at:", DB_PATH)
