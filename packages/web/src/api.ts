const BASE = '/api';

async function json<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${url}`, init);
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || body.message || res.statusText);
  }
  return res.json();
}

export const api = {
  getHealth: () => json<any>('/health'),
  getScenarios: () => json<any[]>('/scenarios'),
  getState: () => json<any>('/scenarios/state'),
  startScenario: (id: string) => json<any>(`/scenarios/${id}/start`, { method: 'POST' }),
  stopScenario: () => json<any>('/scenarios/stop', { method: 'POST' }),
  startAutoRun: () => json<any>('/scenarios/auto-run/start', { method: 'POST' }),
  stopAutoRun: () => json<any>('/scenarios/auto-run/stop', { method: 'POST' }),
  startTraffic: () => json<any>('/scenarios/traffic/start', { method: 'POST' }),
  stopTraffic: () => json<any>('/scenarios/traffic/stop', { method: 'POST' }),
  createOrder: (customerId: string, items: any[]) =>
    json<any>('/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customerId, items }),
    }),
};
