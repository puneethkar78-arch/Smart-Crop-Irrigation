import React, { useState, useEffect } from 'react';
import {
  Bell,
  AlertTriangle,
  Info,
  CheckCircle,
  Clock,
  Filter,
  CheckCheck,
  ShieldAlert,
  Droplets,
  CloudRain
} from 'lucide-react';
import { api } from '../services/api';
import { AlertItem } from '../types';
import { SimulationBadge } from '../components/SimulationBadge';

export const AlertsPage: React.FC<{ onRefreshAlertCount?: () => void }> = ({ onRefreshAlertCount }) => {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterPriority, setFilterPriority] = useState<string>('all');

  const loadAlerts = async () => {
    try {
      setLoading(true);
      const data = await api.getAlerts();
      setAlerts(data);
    } catch (err) {
      console.error("Failed to load alerts", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await api.markAlertRead(undefined, true);
      await loadAlerts();
      if (onRefreshAlertCount) onRefreshAlertCount();
    } catch (err) {
      console.error("Failed to mark all read", err);
    }
  };

  const handleMarkSingleRead = async (id: number) => {
    try {
      await api.markAlertRead(id, false);
      await loadAlerts();
      if (onRefreshAlertCount) onRefreshAlertCount();
    } catch (err) {
      console.error("Failed to mark read", err);
    }
  };

  const filteredAlerts = alerts.filter(a => {
    if (filterPriority === 'all') return true;
    if (filterPriority === 'unread') return a.is_read === 0;
    return a.priority === filterPriority;
  });

  const getPriorityBadge = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'critical':
        return {
          icon: AlertTriangle,
          bg: 'bg-red-50 text-red-700 border-red-200',
          badge: 'bg-red-600 text-white',
          label: 'Critical'
        };
      case 'warning':
        return {
          icon: AlertTriangle,
          bg: 'bg-orange-50 text-orange-700 border-orange-200',
          badge: 'bg-orange-600 text-white',
          label: 'Warning'
        };
      case 'info':
      default:
        return {
          icon: Info,
          bg: 'bg-sky-50 text-sky-700 border-sky-200',
          badge: 'bg-sky-600 text-white',
          label: 'Notice'
        };
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800">
              Irrigation Alerts & Notifications
            </h2>
            <SimulationBadge label="Telemetry Alert Feeds" />
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Real-time agro-meteorological threshold warnings, low soil moisture alerts, and upcoming weather notifications.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Filter Dropdown */}
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="p-2 text-xs font-bold rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-emerald-500"
          >
            <option value="all">All Alerts ({alerts.length})</option>
            <option value="unread">Unread Only ({alerts.filter(a => !a.is_read).length})</option>
            <option value="critical">Critical Severity</option>
            <option value="warning">Warning Level</option>
            <option value="info">Informational</option>
          </select>

          <button
            onClick={handleMarkAllRead}
            className="px-4 py-2 text-xs font-bold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1.5 transition-colors"
          >
            <CheckCheck className="w-4 h-4 text-emerald-600" />
            <span>Mark All as Read</span>
          </button>
        </div>
      </div>

      {/* Alerts List */}
      {loading ? (
        <div className="text-center py-12 text-slate-400">Loading notifications...</div>
      ) : filteredAlerts.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-slate-100 shadow-sm">
          <CheckCircle className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
          <h3 className="font-bold text-slate-800">No active alerts found</h3>
          <p className="text-xs text-slate-400 mt-1">All moisture telemetries and weather thresholds are within normal operating ranges.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAlerts.map((alert) => {
            const style = getPriorityBadge(alert.priority);
            const Icon = style.icon;
            return (
              <div
                key={alert.id}
                className={`p-5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  alert.is_read ? 'bg-white border-slate-100 opacity-80' : `${style.bg} border shadow-xs`
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    alert.is_read ? 'bg-slate-100 text-slate-500' : 'bg-white text-slate-800 shadow-xs'
                  }`}>
                    <Icon className="w-5 h-5" />
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${style.badge}`}>
                        {style.label}
                      </span>
                      {alert.field_name && (
                        <span className="text-xs font-bold text-slate-700">
                          {alert.field_name}
                        </span>
                      )}
                      {!alert.is_read && (
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      )}
                    </div>

                    <h4 className="text-sm font-bold text-slate-800 mt-1">
                      {alert.title}
                    </h4>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      {alert.message}
                    </p>

                    <div className="flex items-center gap-3 mt-2 text-[10px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {alert.created_at ? new Date(alert.created_at).toLocaleString() : 'Recent'}
                      </span>
                      <span>Type: {alert.alert_type}</span>
                    </div>
                  </div>
                </div>

                {!alert.is_read && (
                  <button
                    onClick={() => handleMarkSingleRead(alert.id)}
                    className="self-end sm:self-center px-3 py-1.5 text-xs font-bold rounded-lg bg-white/80 hover:bg-white text-slate-700 border border-slate-200 shadow-2xs transition-colors shrink-0"
                  >
                    Mark as Read
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
