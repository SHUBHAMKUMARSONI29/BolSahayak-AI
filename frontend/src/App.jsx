import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import VoiceAssistant from './pages/VoiceAssistant';
import SalesHistory from './pages/SalesHistory';
import Inventory from './pages/Inventory';
import ExpensesReports from './pages/ExpensesReports';

import { 
  fetchDashboard, 
  fetchSales, 
  fetchInventory, 
  fetchExpenses,
  checkHealth
} from './services/api';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  // Core state from backend
  const [dashboardData, setDashboardData] = useState(null);
  const [sales, setSales] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [expenses, setExpenses] = useState([]);

  const loadAllData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [dashRes, salesRes, invRes, expRes] = await Promise.allSettled([
        fetchDashboard(),
        fetchSales(),
        fetchInventory(),
        fetchExpenses()
      ]);

      if (dashRes.status === 'fulfilled' && dashRes.value?.success) {
        setDashboardData(dashRes.value);
        setIsOnline(true);
      }
      if (salesRes.status === 'fulfilled' && salesRes.value?.success) {
        setSales(salesRes.value.sales || []);
      }
      if (invRes.status === 'fulfilled' && invRes.value?.success) {
        setInventory(invRes.value.products || []);
      }
      if (expRes.status === 'fulfilled' && expRes.value?.success) {
        setExpenses(expRes.value.expenses || []);
      }
    } catch (err) {
      console.error('Data loading error:', err);
      setIsOnline(false);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const lowStockCount = inventory.filter(p => p.stock <= p.low_stock_threshold).length;

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden font-sans">
      {/* Sidebar Navigation */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        lowStockCount={lowStockCount}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <Header 
          activeTab={activeTab} 
          onOpenVoice={() => setActiveTab('voice')}
          onRefresh={loadAllData}
          isRefreshing={isRefreshing}
        />

        {/* Dynamic Page Views */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'dashboard' && (
              <Dashboard 
                dashboardData={dashboardData}
                onGoToVoice={() => setActiveTab('voice')}
                onGoToSales={() => setActiveTab('sales')}
                onGoToInventory={() => setActiveTab('inventory')}
              />
            )}

            {activeTab === 'voice' && (
              <VoiceAssistant 
                onTransactionSaved={loadAllData}
              />
            )}

            {activeTab === 'sales' && (
              <SalesHistory 
                sales={sales}
                onRefresh={loadAllData}
                onGoToVoice={() => setActiveTab('voice')}
              />
            )}

            {activeTab === 'inventory' && (
              <Inventory 
                products={inventory}
                onRefresh={loadAllData}
              />
            )}

            {activeTab === 'expenses' && (
              <ExpensesReports 
                expenses={expenses}
                dashboardData={dashboardData}
                onRefresh={loadAllData}
                onGoToVoice={() => setActiveTab('voice')}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
