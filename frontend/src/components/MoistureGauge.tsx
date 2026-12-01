import React from 'react';

interface MoistureGaugeProps {
  value: number; // 0 - 100
  minThreshold?: number;
  maxThreshold?: number;
  optimalThreshold?: number;
  size?: number;
  label?: string;
}

export const MoistureGauge: React.FC<MoistureGaugeProps> = ({
  value,
  minThreshold = 35,
  maxThreshold = 75,
  optimalThreshold = 55,
  size = 180,
  label = "Soil Moisture"
}) => {
  const clampedValue = Math.min(100, Math.max(0, value));

  // Determine status color and condition text
  let statusColor = "#10b981"; // green optimal
  let statusText = "Optimal";
  let statusBg = "bg-emerald-50 text-emerald-700 border-emerald-200";

  if (clampedValue < minThreshold - 5) {
    statusColor = "#ef4444"; // critical red
    statusText = "Critical Low";
    statusBg = "bg-red-50 text-red-700 border-red-200";
  } else if (clampedValue < minThreshold) {
    statusColor = "#f97316"; // warning orange
    statusText = "Low Moisture";
    statusBg = "bg-orange-50 text-orange-700 border-orange-200";
  } else if (clampedValue > maxThreshold) {
    statusColor = "#0284c7"; // blue high
    statusText = "Excess / High";
    statusBg = "bg-sky-50 text-sky-700 border-sky-200";
  }

  // Calculate arc angles (180 degree semi-circle from -180 to 0)
  const strokeWidth = 14;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = Math.PI * radius;
  const strokeDashoffset = circumference - (clampedValue / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center p-3">
      <div className="relative" style={{ width: size, height: size / 2 + 30 }}>
        <svg width={size} height={size / 2 + 20} className="overflow-visible">
          {/* Background Arc */}
          <path
            d={`M ${strokeWidth} ${size / 2 + 10} A ${radius} ${radius} 0 0 1 ${size - strokeWidth} ${size / 2 + 10}`}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />

          {/* Color Zone Indicators in Arc */}
          {/* Critical zone: 0 to 35% */}
          {/* Optimal zone: 35% to 75% */}
          {/* Value Progress Arc */}
          <path
            d={`M ${strokeWidth} ${size / 2 + 10} A ${radius} ${radius} 0 0 1 ${size - strokeWidth} ${size / 2 + 10}`}
            fill="none"
            stroke={statusColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out"
          />
        </svg>

        {/* Center Text */}
        <div className="absolute inset-x-0 bottom-1 flex flex-col items-center">
          <span className="text-3xl font-extrabold tracking-tight text-slate-800">
            {value.toFixed(1)}%
          </span>
          <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
            {label}
          </span>
        </div>
      </div>

      {/* Status Pill */}
      <div className="mt-2 flex items-center gap-2">
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusBg}`}>
          {statusText}
        </span>
        <span className="text-xs text-slate-400">
          Target: {minThreshold}% - {maxThreshold}%
        </span>
      </div>
    </div>
  );
};
