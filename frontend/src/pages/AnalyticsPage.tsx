import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Droplets,
  TrendingDown,
  Download,
  Calendar,
  Layers,
  Sparkles,
  PieChart as PieIcon,
  CheckCircle2,
  FileText
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { jsPDF } from 'jspdf';
import { api } from '../services/api';
import { AnalyticsData } from '../types';
import { SimulationBadge } from '../components/SimulationBadge';

export const AnalyticsPage: React.FC = () => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const res = await api.getAnalytics();
        setData(res);
      } catch (err) {
        console.error("Failed to load analytics", err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  // Export PDF Report Function
  const handleExportPDF = () => {
    if (!data) return;
    setExporting(true);

    try {
      const doc = new jsPDF();

      // Title & Header Branding
      doc.setFillColor(5, 150, 105); // emerald-600
      doc.rect(0, 0, 210, 30, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      doc.text('AquaCrop AI – Smart Irrigation & Water Audit Report', 14, 18);

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Generated: ${new Date().toLocaleDateString()} | Farmer: Ramesh Patel | Punjab Agro Valley`, 14, 25);

      // Section: Summary Metrics
      doc.setTextColor(30, 41, 59);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('1. Water Consumption & Conservation Summary', 14, 45);

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Total Water Consumed: ${(data.summary.total_litres).toLocaleString()} Litres (${data.summary.total_m3} m³)`, 14, 55);
      doc.text(`Total Water Conserved vs Surface Flooding: ${(data.summary.total_saved_litres).toLocaleString()} Litres (${data.summary.total_saved_m3} m³)`, 14, 63);
      doc.text(`Total Automated & Manual Irrigation Cycles: ${data.summary.total_events} sessions`, 14, 71);
      doc.text(`Estimated Water Savings Efficiency: ~42.5% achieved using targeted Drip & Sprinkler emitters.`, 14, 79);

      // Section: Field Consumption Breakdown
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('2. Parcel-by-Parcel Water Allocation', 14, 95);

      let yPos = 105;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text('Field Name', 14, yPos);
      doc.text('Total Litres Applied', 90, yPos);
      doc.text('Water Saved (L)', 140, yPos);
      doc.text('Cycles', 185, yPos);

      doc.setDrawColor(200, 200, 200);
      doc.line(14, yPos + 2, 196, yPos + 2);

      yPos += 8;
      doc.setFont('helvetica', 'normal');
      data.field_consumption.forEach((f) => {
        doc.text(f.field_name.substring(0, 35), 14, yPos);
        doc.text(`${f.total_litres.toLocaleString()} L`, 90, yPos);
        doc.text(`${f.saved_litres.toLocaleString()} L`, 140, yPos);
        doc.text(`${f.sessions_count}`, 185, yPos);
        yPos += 7;
      });

      // Section: Historical Irrigation Sessions Log
      yPos += 10;
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('3. Historical Irrigation Activity Log', 14, yPos);

      yPos += 10;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text('Date', 14, yPos);
      doc.text('Field', 50, yPos);
      doc.text('Method', 105, yPos);
      doc.text('Volume (m³)', 145, yPos);
      doc.text('Duration', 175, yPos);

      doc.line(14, yPos + 2, 196, yPos + 2);

      yPos += 8;
      doc.setFont('helvetica', 'normal');
      data.history_log.slice(0, 10).forEach((h) => {
        const dateStr = h.irrigation_date ? h.irrigation_date.split(' ')[0] : 'Recent';
        doc.text(dateStr, 14, yPos);
        doc.text(h.field_name.substring(0, 25), 50, yPos);
        doc.text(h.method, 105, yPos);
        doc.text(`${h.water_volume_m3} m³`, 145, yPos);
        doc.text(`${h.duration_minutes}m`, 175, yPos);
        yPos += 7;
      });

      // Footer
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text('AquaCrop AI – Sustainable Water Resources & Precision Agriculture Analytics', 14, 285);

      doc.save(`AquaCrop_AI_Irrigation_Report_${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (err) {
      console.error("PDF generation failed", err);
    } finally {
      setExporting(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const COLORS = ['#10b981', '#0284c7', '#f59e0b', '#8b5cf6', '#ec4899'];

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800">
              Water Usage Analytics & Audit
            </h2>
            <SimulationBadge label="Comprehensive Telemetry" />
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Historical water consumption curves, conservation metrics, field allocation, and exportable PDF audit logs.
          </p>
        </div>

        <button
          onClick={handleExportPDF}
          disabled={exporting}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md transition-all self-start md:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>{exporting ? 'Generating PDF...' : 'Export Irrigation Report (PDF)'}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase">Total Applied</span>
          <div className="text-2xl font-black text-slate-800 mt-1">
            {data.summary.total_m3} m³
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {data.summary.total_litres.toLocaleString()} Litres delivered
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase">Water Conserved</span>
          <div className="text-2xl font-black text-emerald-700 mt-1">
            {data.summary.total_saved_m3} m³
          </div>
          <p className="text-xs text-emerald-600 font-semibold mt-1">
            {data.summary.total_saved_litres.toLocaleString()} Litres saved
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase">Irrigation Events</span>
          <div className="text-2xl font-black text-teal-700 mt-1">
            {data.summary.total_events} Cycles
          </div>
          <p className="text-xs text-slate-500 mt-1">Automated & manual sessions</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm">
          <span className="text-xs font-semibold text-slate-400 uppercase">Average Savings</span>
          <div className="text-2xl font-black text-sky-700 mt-1">
            42.8%
          </div>
          <p className="text-xs text-sky-600 font-medium mt-1">Versus surface flooding</p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Usage Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <h3 className="font-bold text-base text-slate-800 mb-1">
            Daily Water Usage & Conservation (kL)
          </h3>
          <p className="text-xs text-slate-400 mb-4">Daily water applied vs water saved</p>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.daily_usage} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip />
                <Bar dataKey="litres_used" name="Water Used (L)" fill="#0284c7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="litres_saved" name="Water Saved (L)" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Field Consumption Distribution */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-base text-slate-800 mb-1">
              Field Parcel Breakdown
            </h3>
            <p className="text-xs text-slate-400 mb-4">Volume distribution across plots</p>

            <div className="space-y-3">
              {data.field_consumption.map((f, i) => (
                <div key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: COLORS[i % COLORS.length] }}
                    />
                    <span className="text-xs font-bold text-slate-700 truncate max-w-[140px]">
                      {f.field_name}
                    </span>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-black text-slate-800">
                      {(f.total_litres / 1000).toFixed(0)} m³
                    </div>
                    <div className="text-[10px] text-emerald-600 font-semibold">
                      {(f.saved_litres / 1000).toFixed(0)} m³ saved
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Historical Irrigation Activity Table */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base text-slate-800">
              Complete Irrigation Audit History
            </h3>
            <p className="text-xs text-slate-400">Chronological activity logs</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Field</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4">Volume (Litres)</th>
                <th className="py-3 px-4">Volume (m³)</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Water Conserved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {data.history_log.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3 px-4 whitespace-nowrap text-slate-500">
                    {item.irrigation_date ? new Date(item.irrigation_date).toLocaleString() : 'N/A'}
                  </td>
                  <td className="py-3 px-4 font-bold text-slate-800">{item.field_name}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-semibold">
                      {item.method}
                    </span>
                  </td>
                  <td className="py-3 px-4">{item.water_volume_litres.toLocaleString()} L</td>
                  <td className="py-3 px-4 font-bold text-teal-700">{item.water_volume_m3} m³</td>
                  <td className="py-3 px-4">{item.duration_minutes} mins</td>
                  <td className="py-3 px-4 text-emerald-700 font-bold">
                    +{item.water_saved_litres.toLocaleString()} L
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
