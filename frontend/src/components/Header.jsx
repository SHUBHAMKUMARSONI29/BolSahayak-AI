import React, { useState, useEffect } from 'react';
import { Mic, Calendar, Clock, RefreshCw, CheckCircle2 } from 'lucide-react';

export default function Header({ activeTab, onOpenVoice, onRefresh, isRefreshing }) {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const titles = {
    dashboard: { title: 'Business Overview', subtitle: 'Real-time sales, inventory alerts and financial summary' },
    voice: { title: 'Voice Assistant (बोल सहायक)', subtitle: 'Speak transactions naturally in Hindi, Hinglish or English' },
    sales: { title: 'Sales Management', subtitle: 'View, search and record retail store transactions' },
    inventory: { title: 'Inventory Management', subtitle: 'Track stock quantities, units and low-stock alerts' },
    expenses: { title: 'Expenses & Business Reports', subtitle: 'Monitor daily overhead costs and estimated net profit' }
  };

  const current = titles[activeTab] || titles.dashboard;

  return (
    <header className="h-20 bg-white border-b border-slate-200 px-8 flex items-center justify-between shrink-0 z-10">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">{current.title}</h1>
        <p className="text-xs text-slate-500 font-medium mt-0.5">{current.subtitle}</p>
      </div>

      <div className="flex items-center space-x-4">
        {/* Date & Time Badge */}
        <div className="hidden md:flex items-center space-x-3 px-3.5 py-1.5 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-600 font-medium">
          <div className="flex items-center space-x-1.5">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>{currentTime.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          </div>
          <span className="text-slate-300">|</span>
          <div className="flex items-center space-x-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>{currentTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
          </div>
        </div>

        {/* Refresh button */}
        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          title="Refresh Data"
          className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-emerald-600' : ''}`} />
        </button>

        {/* Quick Voice Entry CTA */}
        {activeTab !== 'voice' && (
          <button
            onClick={onOpenVoice}
            className="flex items-center space-x-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-sm shadow-emerald-600/30 transition-all hover:shadow-md"
          >
            <Mic className="w-4 h-4 animate-pulse" />
            <span>Bol ke jodo (Voice Entry)</span>
          </button>
        )}
      </div>
    </header>
  );
}
