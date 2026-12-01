import React from 'react';
import { Cpu, Info } from 'lucide-react';

interface SimulationBadgeProps {
  label?: string;
  className?: string;
}

export const SimulationBadge: React.FC<SimulationBadgeProps> = ({
  label = "Simulated Sensor Data",
  className = ""
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shadow-xs ${className}`}
      title="Realistic simulation active. Architecture ready for ESP32/Arduino/DHT22 hardware sensor integration."
    >
      <Cpu className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
      <span>{label}</span>
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
    </span>
  );
};

export const HardwareIotBadge: React.FC<{ deviceName?: string }> = ({ deviceName }) => {
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-800 border border-sky-200"
      title={`Live Telemetry from physical hardware: ${deviceName || 'Hardware Sensor'}`}
    >
      <span className="w-2 h-2 rounded-full bg-sky-500 animate-ping"></span>
      <span>Live Hardware IoT</span>
    </span>
  );
};
