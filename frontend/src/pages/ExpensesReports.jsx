import React, { useState } from 'react';
import { 
  ArrowDownRight, 
  Plus, 
  TrendingUp, 
  DollarSign, 
  Calendar, 
  PieChart as PieIcon, 
  Receipt, 
  Sparkles,
  X,
  RefreshCw,
  Mic
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid 
} from 'recharts';
import { createExpense } from '../services/api';

export default function ExpensesReports({ expenses, dashboardData, onRefresh, onGoToVoice }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Form fields
  const [category, setCategory] = useState('Electricity & Utilities');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');

  const metrics = dashboardData?.metrics || {
    today_sales: 0,
    today_expenses: 0,
    estimated_profit: 0,
    total_transactions: 0
  };

  const chartData = dashboardData?.weekly_chart || [];
  const totalExpensesSum = expenses.reduce((acc, e) => acc + (e.amount || 0), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!amount || parseFloat(amount) <= 0) {
      setFormError('Please enter a valid expense amount');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createExpense({
        category,
        amount: parseFloat(amount),
        description: description.trim() || `${category} expense`,
        source: 'manual'
      });

      if (res && res.success) {
        setShowAddModal(false);
        setAmount('');
        setDescription('');
        onRefresh();
      } else {
        setFormError(res.error || 'Failed to record expense');
      }
    } catch (err) {
      setFormError('Network error while saving expense');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Financial Health Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <span className="text-xs font-semibold text-slate-500 uppercase">Today's Gross Sales</span>
          <p className="text-2xl font-bold text-slate-900 mt-2">₹{metrics.today_sales.toLocaleString('en-IN')}</p>
          <span className="text-[11px] text-emerald-600 font-medium">Recorded revenue</span>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <span className="text-xs font-semibold text-slate-500 uppercase">Total Logged Expenses</span>
          <p className="text-2xl font-bold text-rose-600 mt-2">₹{totalExpensesSum.toLocaleString('en-IN')}</p>
          <span className="text-[11px] text-slate-400">{expenses.length} expense receipts</span>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <span className="text-xs font-semibold text-slate-500 uppercase">Estimated Net Profit</span>
          <p className="text-2xl font-bold text-emerald-700 mt-2">₹{metrics.estimated_profit.toLocaleString('en-IN')}</p>
          <span className="text-[11px] text-emerald-600 font-medium">~20% Kirana margin - overheads</span>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200">
          <span className="text-xs font-semibold text-slate-500 uppercase">Total Operations</span>
          <p className="text-2xl font-bold text-slate-900 mt-2">{metrics.total_transactions}</p>
          <span className="text-[11px] text-slate-400">Total activities today</span>
        </div>
      </div>

      {/* Financial Chart */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">7-Day Financial Flow Trend</h3>
            <p className="text-xs text-slate-500">Sales volume compared with operational expenses</p>
          </div>
          <button
            onClick={onGoToVoice}
            className="flex items-center space-x-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 rounded-lg border border-emerald-200"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Speak an Expense</span>
          </button>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} />
              <Tooltip formatter={(value) => [`₹${value}`, '']} />
              <Area type="monotone" dataKey="sales" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorSales)" name="Sales" />
              <Area type="monotone" dataKey="expenses" stroke="#f43f5e" strokeWidth={2} fillOpacity={1} fill="url(#colorExpenses)" name="Expenses" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Expense Management Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">Recorded Expenses Log</h3>
            <p className="text-xs text-slate-500">Shop overhead costs, electricity, rent, chai & logistics</p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center space-x-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Record Expense</span>
          </button>
        </div>

        {expenses.length === 0 ? (
          <div className="py-16 text-center">
            <Receipt className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-700">No expenses recorded yet</p>
            <p className="text-xs text-slate-400 mt-1">Speak e.g. "dukan ka bijli bill 1200 rupaye diya" in Voice Assistant.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Receipt #</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4">Amount (₹)</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Date & Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-slate-400">
                      #{String(exp.id).padStart(4, '0')}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-slate-800">
                      {exp.category}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {exp.description || '-'}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-rose-600">
                      -₹{exp.amount}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {exp.source === 'voice' ? '🎙️ Voice' : 'Manual'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {new Date(exp.created_at).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Expense Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Record Business Expense</h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="my-3 p-3 bg-rose-50 text-rose-700 rounded-lg text-xs font-medium">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 pt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Expense Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="Electricity & Utilities">Electricity & Utilities (बिजली बिल)</option>
                  <option value="Shop Rent">Shop Rent (दुकान किराया)</option>
                  <option value="Refreshments & Tea">Refreshments & Tea (चाय-नाश्ता)</option>
                  <option value="Transport & Logistics">Transport & Logistics (भाड़ा / लोडिंग)</option>
                  <option value="Fuel & Travel">Fuel & Travel (पेट्रोल/डीजल)</option>
                  <option value="Labour & Wages">Labour & Wages (मजदूरी)</option>
                  <option value="Maintenance & Cleaning">Maintenance & Cleaning (सफाई)</option>
                  <option value="General Expenses">General Expenses (अन्य खर्चा)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Amount (₹) *
                </label>
                <input
                  type="number"
                  step="any"
                  placeholder="e.g. 1200"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description / Note
                </label>
                <input
                  type="text"
                  placeholder="e.g. November shop electric bill payment"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg shadow-sm flex items-center space-x-1.5"
                >
                  {isSubmitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Expense</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
