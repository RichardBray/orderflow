import { logger } from '../logger';
import { createOrder } from '../services/order-service';
import { scenarioEvents } from '../scenarios/engine';
import type { OrderItem } from '@orderflow/shared';

let trafficTimer: ReturnType<typeof setTimeout> | null = null;
let running = false;

const PRODUCTS = [
  { productId: 'WIDGET-001', name: 'Blue Widget', price: 29.99 },
  { productId: 'WIDGET-002', name: 'Red Widget', price: 34.99 },
  { productId: 'GADGET-001', name: 'Super Gadget', price: 99.99 },
  { productId: 'GADGET-002', name: 'Mini Gadget', price: 49.99 },
  { productId: 'GIZMO-001', name: 'Mega Gizmo', price: 149.99 },
];

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function generateRandomOrder(): { customerId: string; items: OrderItem[] } {
  const customerId = `cust-${randomInt(1, 100)}`;
  const itemCount = randomInt(1, 3);
  const items: OrderItem[] = [];

  for (let i = 0; i < itemCount; i++) {
    const product = PRODUCTS[randomInt(0, PRODUCTS.length - 1)];
    items.push({
      ...product,
      quantity: randomInt(1, 5),
    });
  }

  return { customerId, items };
}

async function tick() {
  if (!running) return;

  const { customerId, items } = generateRandomOrder();
  try {
    const order = await createOrder(customerId, items);
    scenarioEvents.emit('order_event', {
      event: 'order_success',
      orderId: order.id,
      customerId,
      total: order.total,
      status: order.status,
    });
  } catch (err: any) {
    scenarioEvents.emit('order_event', {
      event: 'order_error',
      customerId,
      error: err.message,
      errorType: err.name,
    });
  }

  // Schedule next order in 2-5 seconds
  const delay = randomInt(2000, 5000);
  trafficTimer = setTimeout(tick, delay);
}

export function startTraffic(): void {
  if (running) return;
  running = true;
  logger.info('Background traffic generator started');
  tick();
}

export function stopTraffic(): void {
  running = false;
  if (trafficTimer) {
    clearTimeout(trafficTimer);
    trafficTimer = null;
  }
  logger.info('Background traffic generator stopped');
}

export function isTrafficRunning(): boolean {
  return running;
}
