import { trace, SpanStatusCode } from '@opentelemetry/api';
import { v4 as uuid } from 'uuid';
import { db } from '../simulators/database';
import { checkStock, reserveStock } from './inventory-service';
import { processOrderPayment } from './payment-service';
import { logger } from '../logger';
import { orderCounter, orderFailureCounter, orderLatency, dbQueryCounter } from '../telemetry/metrics';
import type { Order, OrderItem } from '@orderflow/shared';

const tracer = trace.getTracer('orderflow-orders');

export async function createOrder(customerId: string, items: OrderItem[]): Promise<Order> {
  return tracer.startActiveSpan('order.create', async (span) => {
    const start = Date.now();
    const orderId = uuid();
    span.setAttribute('order.id', orderId);
    span.setAttribute('order.customer_id', customerId);
    span.setAttribute('order.item_count', items.length);

    const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

    const order: Order = {
      id: orderId,
      customerId,
      items,
      status: 'pending',
      total,
      createdAt: new Date().toISOString(),
    };

    try {
      // 1. Check & reserve stock for each item
      for (const item of items) {
        const available = await checkStock(item.productId, item.quantity);
        if (!available) {
          order.status = 'failed';
          await db.query('insert', `order:${orderId}`, order);
          dbQueryCounter.add(1, { operation: 'insert', table: 'orders' });
          orderFailureCounter.add(1, { reason: 'out_of_stock' });
          span.setStatus({ code: SpanStatusCode.ERROR, message: 'Out of stock' });
          span.end();
          orderLatency.record(Date.now() - start);
          return order;
        }
        await reserveStock(item.productId, item.quantity);
      }

      // 2. Process payment
      order.status = 'processing';
      const paymentResult = await processOrderPayment(orderId, total);

      if (!paymentResult.success) {
        order.status = 'failed';
        await db.query('insert', `order:${orderId}`, order);
        dbQueryCounter.add(1, { operation: 'insert', table: 'orders' });
        orderFailureCounter.add(1, { reason: 'payment_failed' });
        span.setStatus({ code: SpanStatusCode.ERROR, message: 'Payment failed' });
        span.end();
        orderLatency.record(Date.now() - start);
        return order;
      }

      // 3. Save order
      order.status = 'paid';
      await db.query('insert', `order:${orderId}`, order);
      dbQueryCounter.add(1, { operation: 'insert', table: 'orders' });

      orderCounter.add(1);
      orderLatency.record(Date.now() - start);

      logger.info('Order created', {
        orderId,
        customerId,
        total,
        itemCount: items.length,
        status: order.status,
      });

      span.setStatus({ code: SpanStatusCode.OK });
      span.end();
      return order;
    } catch (err: any) {
      order.status = 'failed';
      orderFailureCounter.add(1, { reason: err.name || 'unknown' });
      orderLatency.record(Date.now() - start);
      span.setStatus({ code: SpanStatusCode.ERROR, message: err.message });
      span.recordException(err);
      span.end();
      logger.error('Order creation failed', { orderId, error: err.message });
      throw err;
    }
  });
}

export async function getOrder(orderId: string): Promise<Order | null> {
  const result = await db.query<Order>('select', `order:${orderId}`);
  dbQueryCounter.add(1, { operation: 'select', table: 'orders' });
  return result.rows[0] || null;
}

export async function listOrders(): Promise<Order[]> {
  const result = await db.query<Order>('select_all', 'orders');
  dbQueryCounter.add(1, { operation: 'select_all', table: 'orders' });
  return result.rows;
}
