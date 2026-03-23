import { Router } from 'express';
import { createOrder, getOrder, listOrders } from '../services/order-service';
import { scenarioEvents } from '../scenarios/engine';
import { logger } from '../logger';

const router = Router();

router.post('/', async (req, res, next) => {
  const { customerId, items } = req.body;

  if (!customerId || !items?.length) {
    res.status(400).json({ error: 'customerId and items are required' });
    return;
  }

  try {
    const order = await createOrder(customerId, items);
    scenarioEvents.emit('order_event', {
      event: order.status === 'failed' ? 'order_error' : 'order_success',
      orderId: order.id,
      customerId,
      total: order.total,
      status: order.status,
      source: 'manual',
    });
    res.status(201).json(order);
  } catch (err: any) {
    scenarioEvents.emit('order_event', {
      event: 'order_error',
      customerId,
      error: err.message,
      errorType: err.name,
      source: 'manual',
    });
    next(err);
  }
});

router.get('/', async (_req, res, next) => {
  try {
    const orders = await listOrders();
    res.json(orders);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const order = await getOrder(req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }
    res.json(order);
  } catch (err) {
    next(err);
  }
});

export default router;
