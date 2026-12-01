"""
AquaCrop AI - Smart Water Requirement & Irrigation Calculator
Agronomic calculation module based on FAO-56 Irrigation Guidelines.
"""

import math

class WaterRequirementCalculator:
    """
    Computes precise water application depths, volumetric demands (L, m3),
    irrigation duration, and water conservation metrics based on FAO-56 Penman-Monteith principles.
    """

    SOIL_DATA = {
        'Clay': {'fc': 40.0, 'wp': 22.0, 'bulk_density': 1.25, 'description': 'Heavy soil with high water holding capacity and slow infiltration.'},
        'Clay Loam': {'fc': 36.0, 'wp': 18.0, 'bulk_density': 1.30, 'description': 'Medium-heavy soil, versatile with moderate water storage.'},
        'Loam': {'fc': 32.0, 'wp': 14.0, 'bulk_density': 1.35, 'description': 'Ideal agricultural soil with balanced aeration and moisture retention.'},
        'Silt Loam': {'fc': 34.0, 'wp': 15.0, 'bulk_density': 1.32, 'description': 'Smooth textured soil with good moisture holding ability.'},
        'Sandy Loam': {'fc': 24.0, 'wp': 10.0, 'bulk_density': 1.45, 'description': 'Well drained, lower moisture retention, requires frequent light irrigation.'},
        'Sandy': {'fc': 18.0, 'wp': 6.0, 'bulk_density': 1.55, 'description': 'Highly permeable, fast drainage, high risk of deep percolation.'}
    }

    METHOD_EFFICIENCIES = {
        'Drip Irrigation': {'efficiency': 0.90, 'label': 'Drip (90% Efficiency)', 'water_loss': 0.10},
        'Sprinkler Irrigation': {'efficiency': 0.75, 'label': 'Sprinkler (75% Efficiency)', 'water_loss': 0.25},
        'Furrow Irrigation': {'efficiency': 0.60, 'label': 'Furrow (60% Efficiency)', 'water_loss': 0.40},
        'Surface Irrigation': {'efficiency': 0.50, 'label': 'Flood / Surface (50% Efficiency)', 'water_loss': 0.50}
    }

    CROP_DATA = {
        'Wheat': {'base_kc': 0.4, 'flowering_kc': 1.15, 'harvesting_kc': 0.4, 'root_depth_m': 1.2, 'total_season_mm': 450},
        'Rice': {'base_kc': 1.05, 'flowering_kc': 1.20, 'harvesting_kc': 0.9, 'root_depth_m': 0.8, 'total_season_mm': 1200},
        'Cotton': {'base_kc': 0.45, 'flowering_kc': 1.20, 'harvesting_kc': 0.6, 'root_depth_m': 1.5, 'total_season_mm': 750},
        'Maize': {'base_kc': 0.4, 'flowering_kc': 1.20, 'harvesting_kc': 0.6, 'root_depth_m': 1.0, 'total_season_mm': 550},
        'Groundnut': {'base_kc': 0.4, 'flowering_kc': 1.05, 'harvesting_kc': 0.6, 'root_depth_m': 0.8, 'total_season_mm': 450},
        'Sugarcane': {'base_kc': 0.4, 'flowering_kc': 1.25, 'harvesting_kc': 0.75, 'root_depth_m': 1.6, 'total_season_mm': 1800},
        'Tomato': {'base_kc': 0.6, 'flowering_kc': 1.15, 'harvesting_kc': 0.8, 'root_depth_m': 0.7, 'total_season_mm': 500},
        'Potato': {'base_kc': 0.5, 'flowering_kc': 1.15, 'harvesting_kc': 0.75, 'root_depth_m': 0.6, 'total_season_mm': 400},
        'Chickpea': {'base_kc': 0.4, 'flowering_kc': 1.0, 'harvesting_kc': 0.35, 'root_depth_m': 0.9, 'total_season_mm': 300}
    }

    @classmethod
    def calculate(cls, crop_name, field_area_ha, soil_type, growth_stage, current_moisture,
                  irrigation_method='Drip Irrigation', pump_flow_rate_lph=25000.0,
                  custom_efficiency=None):
        """
        Main calculation engine.
        Returns comprehensive breakdown of volumetric demands and savings.
        """
        area_ha = float(field_area_ha)
        area_m2 = area_ha * 10000.0
        cur_moist = float(current_moisture)

        # Retrieve soil properties
        soil = cls.SOIL_DATA.get(soil_type, cls.SOIL_DATA['Loam'])
        fc = soil['fc']
        wp = soil['wp']

        # Retrieve crop parameters
        crop = cls.CROP_DATA.get(crop_name, cls.CROP_DATA['Wheat'])
        root_depth = crop['root_depth_m']

        # Determine stage Kc
        st = growth_stage.lower()
        if 'germination' in st or 'initial' in st:
            kc = crop['base_kc']
        elif 'flower' in st or 'mid' in st or 'tassel' in st or 'heading' in st:
            kc = crop['flowering_kc']
        elif 'ripen' in st or 'harvest' in st or 'late' in st:
            kc = crop['harvesting_kc']
        else:
            # Vegetative
            kc = (crop['base_kc'] + crop['flowering_kc']) / 2.0

        # Reference Evapotranspiration ETo baseline (standard average 5.0 mm/day)
        eto_baseline_mm = 5.2
        etc_daily_mm = round(eto_baseline_mm * kc, 2)

        # Total Available Water (TAW) in mm = 10 * (FC - WP) * Root Depth (m)
        taw_mm = 10.0 * (fc - wp) * root_depth

        # Readily Available Water (RAW) = p * TAW (p typically 0.50 for standard field crops)
        raw_mm = 0.50 * taw_mm

        # Soil Moisture Deficit (SMD)
        # Optimal moisture target is typically Field Capacity (FC) or 85% of FC
        target_moisture = fc * 0.90
        moisture_deficit_pct = max(0.0, target_moisture - cur_moist)

        # Net Irrigation Requirement in mm:
        # Net Depth (mm) = 10 * (target_moisture - current_moisture) * bulk_density * root_depth / 100
        # Simplified volumetric standard:
        net_irrigation_depth_mm = (moisture_deficit_pct / 100.0) * root_depth * 1000.0 * 0.25
        net_irrigation_depth_mm = max(0.0, round(net_irrigation_depth_mm, 2))

        # Efficiency factor
        if custom_efficiency is not None and 0.2 <= float(custom_efficiency) <= 1.0:
            efficiency = float(custom_efficiency)
        else:
            method_info = cls.METHOD_EFFICIENCIES.get(irrigation_method, cls.METHOD_EFFICIENCIES['Drip Irrigation'])
            efficiency = method_info['efficiency']

        # Gross irrigation depth (mm) = Net depth / Efficiency
        gross_irrigation_depth_mm = round(net_irrigation_depth_mm / efficiency, 2) if efficiency > 0 else 0.0

        # Volumetric calculations:
        # 1 mm of depth over 1 m2 = 1 Litre = 0.001 m3
        # Over area_m2: Volume (Litres) = gross_irrigation_depth_mm * area_m2
        water_req_litres = round(gross_irrigation_depth_mm * area_m2)
        water_req_m3 = round(water_req_litres / 1000.0, 2)

        # Duration calculation
        flow_rate = max(100.0, float(pump_flow_rate_lph))
        duration_hours = water_req_litres / flow_rate if water_req_litres > 0 else 0.0
        duration_minutes = int(round(duration_hours * 60))

        # Water Savings Comparison vs Traditional Flood / Surface Irrigation (50% efficiency)
        flood_efficiency = 0.50
        baseline_flood_litres = round((net_irrigation_depth_mm / flood_efficiency) * area_m2)
        water_saved_litres = max(0, baseline_flood_litres - water_req_litres)
        water_saved_m3 = round(water_saved_litres / 1000.0, 2)
        pct_savings = round((water_saved_litres / baseline_flood_litres * 100.0), 1) if baseline_flood_litres > 0 else 0.0

        return {
            "crop_name": crop_name,
            "growth_stage": growth_stage,
            "kc_value": round(kc, 2),
            "etc_daily_mm": etc_daily_mm,
            "field_area_ha": area_ha,
            "soil_type": soil_type,
            "field_capacity_pct": fc,
            "wilting_point_pct": wp,
            "current_moisture_pct": cur_moist,
            "irrigation_method": irrigation_method,
            "efficiency_pct": round(efficiency * 100, 1),
            "net_depth_mm": net_irrigation_depth_mm,
            "gross_depth_mm": gross_irrigation_depth_mm,
            "water_required_litres": int(water_req_litres),
            "water_required_m3": water_req_m3,
            "duration_minutes": duration_minutes,
            "duration_formatted": f"{duration_minutes // 60}h {duration_minutes % 60}m" if duration_minutes >= 60 else f"{duration_minutes} mins",
            "pump_flow_rate_lph": flow_rate,
            "baseline_flood_litres": int(baseline_flood_litres),
            "water_saved_litres": int(water_saved_litres),
            "water_saved_m3": water_saved_m3,
            "water_savings_pct": pct_savings,
            "agronomic_note": "Formula applied: Net Depth = (Target Moisture - Current Moisture) * Root Depth; Gross Volume = Net Depth / Irrigation Efficiency. Calibrate with local soil infiltration & seasonal pan evaporation."
        }
