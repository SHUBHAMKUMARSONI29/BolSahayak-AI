import React, { useState } from 'react';
import { 
  ReceiptIndianRupee, 
  Search, 
  Plus, 
  Mic, 
  Calendar, 
  Tag, 
  Check, 
  X, 
  RefreshCw, 
  TrendingUp,
  Filter
} from 'lucide-react';
import { createSale } from '../services/api';

export default function SalesHistory({ sales, onRefresh, onGoToVoice }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Form fields for manual sale
  const [productName, setProductName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState('kg');
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');

  const filteredSales = sales.filter((s) => {
    const q = searchQuery.toLowerCase();
    return (
      s.product_name.toLowerCase().includes(q) ||
      (s.source && s.source.toLowerCase().includes(q)) ||
      (s.notes && s.notes.toLowerCase().includes(q))
    );
  });

  const totalSalesAmount = filteredSales.reduce((acc, s) => acc + (s.amount || 0), 0);

  const handleManualSaleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!productName.trim()) {
      setFormError('Please enter a product name');
      return;
    }
    if (quantity <= 0) {
      setFormError('Quantity must be greater than zero');
      return;
    }
    if (!amount || parseFloat(amount) <= 0) {
      setFormError('Please enter a valid sale amount in ₹');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await createSale({
        product_name: productName.trim(),
        quantity: parseFloat(quantity),
        unit,
        amount: parseFloat(amount),
        source: 'manual',
        notes: notes.trim()
      });

      if (res && res.success) {
        setShowAddModal(false);
        setProductName('');
        setQuantity(1);
        setAmount('');
        setNotes('');
        onRefresh();
      } else {
        setFormError(res.error || 'Failed to record sale');
      }
    } catch (err) {
      setFormError('Network error while saving sale');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search sales by product name, source..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={onGoToVoice}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-lg text-xs font-semibold border border-emerald-200 transition-colors"
          >
            <Mic className="w-3.5 h-3.5 text-emerald-600" />
            <span>Voice Entry</span>
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center space-x-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Sale Manually</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Filtered Sales Volume</span>
          <p className="text-xl font-bold text-slate-900 mt-1">₹{totalSalesAmount.toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Total Transactions</span>
          <p className="text-xl font-bold text-slate-900 mt-1">{filteredSales.length}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200">
          <span className="text-[11px] font-semibold text-slate-500 uppercase">Avg Bill Value</span>
          <p className="text-xl font-bold text-emerald-700 mt-1">
            ₹{filteredSales.length > 0 ? Math.round(totalSalesAmount / filteredSales.length) : 0}
          </p>
        </div>
      </div>

      {/* Sales Transactions Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {filteredSales.length === 0 ? (
          <div className="py-16 text-center">
            <ReceiptIndianRupee className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-700">No sales transactions found</p>
            <p className="text-xs text-slate-400 mt-1">Record your first sale using the Voice Assistant or the Add Sale button.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Bill ID</th>
                  <th className="py-3 px-4">Product Name</th>
                  <th className="py-3 px-4">Quantity</th>
                  <th className="py-3 px-4">Amount (₹)</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Date & Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono text-slate-400">
                      #{String(sale.id).padStart(4, '0')}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-slate-900">{sale.product_name}</span>
                      {sale.notes && (
                        <span className="block text-[11px] text-slate-400 truncate max-w-xs">{sale.notes}</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-700">
                      {sale.quantity} {sale.unit}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-emerald-700">
                      ₹{sale.amount}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        sale.source === 'voice' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {sale.source === 'voice' && <Mic className="w-3 h-3 text-emerald-600" />}
                        <span>{sale.source === 'voice' ? 'Voice' : 'Manual'}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {new Date(sale.created_at).toLocaleString('en-IN', {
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

      {/* Manual Add Sale Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-100 animate-scaleUp">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Record Sale Manually</h3>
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

            <form onSubmit={handleManualSaleSubmit} className="space-y-4 pt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Chawal, Atta, Biscuit"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Unit
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="kg">kg (किलो)</option>
                    <option value="g">gram (ग्राम)</option>
                    <option value="L">L (लीटर)</option>
                    <option value="packet">packet (पैकेट)</option>
                    <option value="piece">piece (पीस)</option>
                    <option value="dozen">dozen (दर्जन)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Sale Amount (₹) *
                </label>
                <input
                  type="number"
                  step="any"
                  placeholder="e.g. 850"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold text-slate-900"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Cash sale, Counter sale"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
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
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm flex items-center space-x-1.5"
                >
                  {isSubmitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Sale</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
