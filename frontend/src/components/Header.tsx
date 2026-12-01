import React from 'react';
import { Menu, Bell, Cpu, Sun, ShieldCheck } from 'lucide-react';
import { User } from '../types';
import { SimulationBadge } from './SimulationBadge';

interface HeaderProps {
  onOpenSidebar: () => void;
  user: User | null;
  unreadCount: number;
  onAlertClick: () => void;
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenSidebar,
  user,
  unreadCount,
  onAlertClick,
  onOpenSettings
}) => {
  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 py-3">
      <div className="flex items-center justify-between">
        {/* Left Side: Mobile Menu Button & Title */}
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenSidebar}
            className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-800 text-base sm:text-lg">
                AquaCrop AI
              </span>
              <SimulationBadge label="Simulation Mode Active" />
            </div>
            <p className="text-xs text-slate-500 hidden sm:block">
              Intelligent Water Conservation & Real-time Agronomic Telemetry
            </p>
          </div>
        </div>

        {/* Right Side: Date, Alerts, User Profile */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="hidden md:flex items-center gap-1.5 text-xs text-slate-500 bg-slate-100/80 px-3 py-1.5 rounded-full font-medium">
            <Sun className="w-3.5 h-3.5 text-amber-500" />
            <span>{today}</span>
          </div>

          {/* Notification Bell */}
          <button
            onClick={onAlertClick}
            className="relative p-2 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-xl transition-colors"
            title="View Alerts & Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-rose-500 text-white rounded-full text-[10px] font-bold flex items-center justify-center animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {/* User Profile Pill */}
          <button
            onClick={onOpenSettings}
            className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/40 transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shadow-xs">
              {user?.full_name?.charAt(0) || 'F'}
            </div>
            <div className="text-left hidden sm:block">
              <div className="text-xs font-semibold text-slate-800 leading-tight">
                {user?.full_name || 'Farmer Ramesh'}
              </div>
              <div className="text-[10px] text-slate-400 font-medium">
                {user?.role === 'admin' ? 'Administrator' : 'Field Owner'}
              </div>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
};
