import React from 'react';
import { 
  TrendingUp, 
  ReceiptIndianRupee, 
  ArrowDownRight, 
  DollarSign, 
  AlertTriangle, 
  Mic, 
  ArrowRight,
  ShoppingBag,
  Clock,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Legend 
} from 'recharts';

export default function Dashboard({ dashboardData, onGoToVoice, onGoToSales, onGoToInventory }) {
  const metrics = dashboardData?.metrics || {
    today_sales: 0,
    total_transactions: 0,
    today_expenses: 0,
    estimated_profit: 0,
    total_products: 12
  };

  const chartData = dashboardData?.weekly_chart || [];
  const recentTransactions = dashboardData?.recent_transactions || [];
  const lowStockAlerts = dashboardData?.low_stock_alerts || [];

  return (
    <div className="space-y-6">
      {/* Voice Assistant Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 p-6 text-white shadow-lg shadow-emerald-900/10">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="max-w-xl">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/30 text-emerald-100 text-xs font-semibold backdrop-blur-sm mb-3">
              <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
              <span>Voice-First AI Architecture • Hindi & Hinglish</span>
            </div>
            <h2 className="text-2xl font-bold tracking-tight">
              Manage your Kirana Store in your own voice!
            </h2>
            <p className="mt-1.5 text-sm text-emerald-100/90 leading-relaxed">
              No typing needed. Just speak naturally like <span className="font-semibold text-white bg-emerald-900/40 px-2 py-0.5 rounded">"Aaj 5 kilo chawal 850 rupaye mein becha."</span> and BolSahayak handles the rest.
            </p>
          </div>
          <button
            onClick={onGoToVoice}
            className="flex items-center space-x-3 bg-white hover:bg-emerald-50 text-emerald-800 px-6 py-3.5 rounded-xl font-bold text-sm shadow-md transition-all hover:scale-[1.02] active:scale-[0.98] shrink-0"
          >
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700">
              <Mic className="w-4 h-4 animate-bounce" />
            </div>
            <span>Open Voice Assistant</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 w-64 h-64 rounded-full bg-emerald-600/20 blur-3xl pointer-events-none"></div>
      </div>

      {/* KPI Metrics Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Today's Sales */}
        <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Today's Sales</span>
            <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-slate-900">₹{metrics.today_sales.toLocaleString('en-IN')}</span>
            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
              {metrics.today_sales_count || 0} bills
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">Total gross revenue recorded today</p>
        </div>

        {/* Total Transactions */}
        <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Transactions</span>
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <ReceiptIndianRupee className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-slate-900">{metrics.total_transactions}</span>
            <span className="text-xs text-slate-500">entries</span>
          </div>
          <p className="mt-1 text-xs text-slate-400">Sales + recorded overheads</p>
        </div>

        {/* Today's Expenses */}
        <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Today's Expenses</span>
            <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
              <ArrowDownRight className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-slate-900">₹{metrics.today_expenses.toLocaleString('en-IN')}</span>
            <span className="text-xs font-medium text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
              {metrics.today_expense_count || 0} items
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">Shop bills, chai, freight, rent</p>
        </div>

        {/* Estimated Profit */}
        <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Estimated Profit</span>
            <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline space-x-2">
            <span className="text-2xl font-bold text-emerald-700">₹{metrics.estimated_profit.toLocaleString('en-IN')}</span>
            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Net</span>
          </div>
          <p className="mt-1 text-xs text-slate-400">Revenue minus product cost & expenses</p>
        </div>
      </div>

      {/* Analytics Chart & Low Stock Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Chart */}
        <div className="lg:col-span-2 bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Weekly Business Performance</h3>
              <p className="text-xs text-slate-500">Sales vs Expenses (Last 7 Days)</p>
            </div>
            <div className="flex items-center space-x-3 text-xs">
              <span className="inline-flex items-center text-slate-600">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 mr-1.5"></span>
                Sales (₹)
              </span>
              <span className="inline-flex items-center text-slate-600">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-400 mr-1.5"></span>
                Expenses (₹)
              </span>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} />
                <Tooltip 
                  formatter={(value) => [`₹${value}`, '']}
                  contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Bar dataKey="sales" fill="#10b981" radius={[4, 4, 0, 0]} name="Sales" />
                <Bar dataKey="expenses" fill="#f43f5e" radius={[4, 4, 0, 0]} name="Expenses" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Low Stock Warnings */}
        <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <h3 className="font-bold text-slate-900 text-sm">Low Stock Alerts</h3>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                {lowStockAlerts.length} items
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-4">Items needing urgent distributor reordering</p>

            <div className="space-y-2.5">
              {lowStockAlerts.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-lg">
                  All inventory items are currently well-stocked.
                </div>
              ) : (
                lowStockAlerts.slice(0, 4).map((item) => (
                  <div key={item.id} className="p-3 bg-amber-50/50 rounded-lg border border-amber-100 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800">{item.name}</p>
                      <p className="text-[11px] text-slate-500">{item.category}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-extrabold text-amber-700">
                        {item.stock} {item.unit}
                      </span>
                      <p className="text-[10px] text-slate-400">Threshold: {item.low_stock_threshold}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <button
            onClick={onGoToInventory}
            className="w-full mt-4 flex items-center justify-center space-x-1.5 py-2.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors"
          >
            <span>Manage All Inventory</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Recent Transactions List */}
      <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Recent Store Activity</h3>
            <p className="text-xs text-slate-500">Live feed of transactions recorded via Voice & Manual entry</p>
          </div>
          <button
            onClick={onGoToSales}
            className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center space-x-1"
          >
            <span>View Full History</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="py-12 text-center">
            <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-600">No transactions recorded yet today</p>
            <p className="text-xs text-slate-400 mt-1">Try speaking a transaction using the Voice Assistant!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-y border-slate-100">
                <tr>
                  <th className="py-2.5 px-3">Type</th>
                  <th className="py-2.5 px-3">Description / Item</th>
                  <th className="py-2.5 px-3">Qty</th>
                  <th className="py-2.5 px-3">Amount</th>
                  <th className="py-2.5 px-3">Source</th>
                  <th className="py-2.5 px-3">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentTransactions.map((tx) => (
                  <tr key={`${tx.type}-${tx.id}`} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        tx.type === 'sale' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {tx.type === 'sale' ? 'SALE' : 'EXPENSE'}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-800">
                      {tx.title}
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      {tx.type === 'sale' ? `${tx.quantity} ${tx.unit}` : '-'}
                    </td>
                    <td className="py-3 px-3 font-bold text-slate-900">
                      <span className={tx.type === 'sale' ? 'text-emerald-700' : 'text-slate-800'}>
                        {tx.type === 'sale' ? '+' : '-'}₹{tx.amount}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex items-center space-x-1 text-[11px] text-slate-500">
                        {tx.source === 'voice' ? (
                          <>
                            <Mic className="w-3 h-3 text-emerald-600" />
                            <span className="text-emerald-700 font-medium">Voice</span>
                          </>
                        ) : (
                          <span>Manual</span>
                        )}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-400">
                      {new Date(tx.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
