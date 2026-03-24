import { trace, SpanStatusCode } from '@opentelemetry/api';
import { db } from '../providers/database';
import { logger } from '../logger';
import { dbQueryCounter, dbQueryLatency } from '../telemetry/metrics';

const tracer = trace.getTracer('orderflow-inventory');

interface InventoryItem {
  productId: string;
  name: string;
  stock: number;
  price: number;
}

// Seed some products
const PRODUCTS: InventoryItem[] = [
  { productId: 'WIDGET-001', name: 'Blue Widget', stock: 100, price: 29.99 },
  { productId: 'WIDGET-002', name: 'Red Widget', stock: 50, price: 34.99 },
  { productId: 'GADGET-001', name: 'Super Gadget', stock: 200, price: 99.99 },
  { productId: 'GADGET-002', name: 'Mini Gadget', stock: 150, price: 49.99 },
  { productId: 'GIZMO-001', name: 'Mega Gizmo', stock: 75, price: 149.99 },
];

let seeded = false;
let seedingPromise: Promise<void> | null = null;

async function ensureSeeded() {
  if (seeded) return;
  if (seedingPromise) return seedingPromise;
  seedingPromise = (async () => {
    for (const product of PRODUCTS) {
      await db.query('insert', `product:${product.productId}`, product);
    }
    seeded = true;
  })();
  return seedingPromise;
}

export async function checkStock(productId: string, quantity: number): Promise<boolean> {
  return tracer.startActiveSpan('inventory.checkStock', async (span) => {
    await ensureSeeded();
    span.setAttribute('product.id', productId);
    span.setAttribute('product.quantity_requested', quantity);

    const result = await db.query<InventoryItem>('select', `product:${productId}`);
    dbQueryCounter.add(1, { operation: 'select', table: 'inventory' });
    if (result.rows.length > 0) dbQueryLatency.record(result.latencyMs);

    const item = result.rows[0];
    const inStock = item ? item.stock >= quantity : false;

    span.setAttribute('product.in_stock', inStock);
    span.setStatus({ code: SpanStatusCode.OK });
    span.end();
    return inStock;
  });
}

export async function reserveStock(productId: string, quantity: number): Promise<void> {
  return tracer.startActiveSpan('inventory.reserveStock', async (span) => {
    await ensureSeeded();
    const result = await db.query<InventoryItem>('select', `product:${productId}`);
    dbQueryCounter.add(1, { operation: 'select', table: 'inventory' });

    const item = result.rows[0];
    if (!item || item.stock < quantity) {
      span.setStatus({ code: SpanStatusCode.ERROR, message: 'Insufficient stock' });
      span.end();
      throw new Error(`Insufficient stock for ${productId}`);
    }

    await db.query('update', `product:${productId}`, { stock: item.stock - quantity });
    dbQueryCounter.add(1, { operation: 'update', table: 'inventory' });

    logger.info('Stock reserved', { productId, quantity, remaining: item.stock - quantity });
    span.setStatus({ code: SpanStatusCode.OK });
    span.end();
  });
}

export async function listProducts(): Promise<InventoryItem[]> {
  await ensureSeeded();
  const result = await db.query<InventoryItem>('select_all', 'products');
  dbQueryCounter.add(1, { operation: 'select_all', table: 'inventory' });
  return result.rows;
}
