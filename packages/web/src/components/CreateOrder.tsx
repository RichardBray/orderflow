import React, { useState } from 'react';
import { api } from '../api';

const PRODUCTS = [
  { productId: 'WIDGET-001', name: 'Blue Widget', price: 29.99 },
  { productId: 'WIDGET-002', name: 'Red Widget', price: 34.99 },
  { productId: 'GADGET-001', name: 'Super Gadget', price: 99.99 },
  { productId: 'GADGET-002', name: 'Mini Gadget', price: 49.99 },
  { productId: 'GIZMO-001', name: 'Mega Gizmo', price: 149.99 },
];

export function CreateOrder() {
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    setLoading(true);
    setResult(null);

    const product = PRODUCTS[Math.floor(Math.random() * PRODUCTS.length)];
    const quantity = Math.floor(Math.random() * 3) + 1;
    const customerId = `cust-${Math.floor(Math.random() * 100) + 1}`;

    try {
      const order = await api.createOrder(customerId, [
        { ...product, quantity },
      ]);
      setResult({
        ok: order.status !== 'failed',
        message: order.status === 'failed'
          ? `Order failed (${order.status})`
          : `Order ${order.id.slice(0, 8)}... $${order.total.toFixed(2)} — ${order.status}`,
      });
    } catch (err: any) {
      setResult({ ok: false, message: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.card}>
      <div style={styles.row}>
        <button style={styles.btn} onClick={handleCreate} disabled={loading}>
          {loading ? 'Creating...' : 'Create Order'}
        </button>
        {result && (
          <span style={{ ...styles.result, color: result.ok ? '#10b981' : '#ef4444' }}>
            {result.message}
          </span>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  card: {
    background: '#141a2a',
    borderRadius: 12,
    padding: 16,
    border: '1px solid #1e293b',
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap' as const,
  },
  btn: {
    background: '#3b82f6',
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    padding: '8px 20px',
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
    whiteSpace: 'nowrap' as const,
  },
  result: {
    fontSize: 13,
    fontFamily: 'monospace',
  },
};
