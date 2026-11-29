import React from 'react';
import { 
  LayoutDashboard, 
  Mic, 
  ReceiptIndianRupee, 
  Package, 
  PieChart, 
  Store,
  Sparkles
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, lowStockCount = 0 }) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: null },
    { id: 'voice', label: 'Voice Assistant', icon: Mic, badge: 'AI', isPrimary: true },
    { id: 'sales', label: 'Sales History', icon: ReceiptIndianRupee, badge: null },
    { id: 'inventory', label: 'Inventory', icon: Package, badge: lowStockCount > 0 ? `${lowStockCount} low` : null, badgeColor: 'bg-amber-100 text-amber-800' },
    { id: 'expenses', label: 'Expenses & Reports', icon: PieChart, badge: null },
  ];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col justify-between shrink-0 shadow-sm z-20">
      <div>
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-100 flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="font-bold text-lg tracking-tight text-slate-900">BolSahayak</span>
              <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">AI</span>
            </div>
            <p className="text-xs text-slate-500 font-medium">बोल सहायक • किराना ERP</p>
          </div>
        </div>

        {/* Store Profile Card */}
        <div className="mx-4 my-4 p-3 bg-slate-50 rounded-xl border border-slate-100">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Store</span>
            <span className="inline-flex items-center text-[10px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1 animate-pulse"></span>
              Live Sync
            </span>
          </div>
          <p className="text-sm font-semibold text-slate-800 mt-1 truncate">Sharma General Store</p>
          <p className="text-xs text-slate-500">Retail & Groceries</p>
        </div>

        {/* Navigation Menu */}
        <nav className="px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/30'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : item.isPrimary ? 'text-emerald-600' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : item.badgeColor || 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Info */}
      <div className="p-4 border-t border-slate-100">
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 rounded-xl p-3 text-xs text-emerald-900">
          <div className="flex items-center space-x-1.5 font-semibold text-emerald-800 mb-1">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>Wispr × Scaler</span>
          </div>
          <p className="text-slate-600 leading-relaxed text-[11px]">
            Hackathon Round 2 Prototype. Offline-first voice extraction with Hindi & Hinglish support.
          </p>
        </div>
      </div>
    </aside>
  );
}
