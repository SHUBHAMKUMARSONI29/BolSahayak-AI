const BASE_URL = import.meta.env.VITE_API_URL || '/api';

export async function checkHealth() {
  const res = await fetch(`${BASE_URL}/health`);
  return res.json();
}

export async function fetchDashboard() {
  const res = await fetch(`${BASE_URL}/dashboard`);
  return res.json();
}

export async function fetchSales(query = '') {
  const url = query ? `${BASE_URL}/sales?query=${encodeURIComponent(query)}` : `${BASE_URL}/sales`;
  const res = await fetch(url);
  return res.json();
}

export async function createSale(payload) {
  const res = await fetch(`${BASE_URL}/sales`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function fetchExpenses() {
  const res = await fetch(`${BASE_URL}/expenses`);
  return res.json();
}

export async function createExpense(payload) {
  const res = await fetch(`${BASE_URL}/expenses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function fetchInventory() {
  const res = await fetch(`${BASE_URL}/inventory`);
  return res.json();
}

export async function createOrUpdateProduct(payload) {
  const res = await fetch(`${BASE_URL}/inventory`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function processVoiceText(text) {
  const res = await fetch(`${BASE_URL}/voice/process`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text })
  });
  return res.json();
}
