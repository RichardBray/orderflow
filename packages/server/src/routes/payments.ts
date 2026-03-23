import { Router } from 'express';
import { processOrderPayment } from '../services/payment-service';

const router = Router();

router.post('/', async (req, res, next) => {
  try {
    const { orderId, amount } = req.body;

    if (!orderId || amount == null) {
      res.status(400).json({ error: 'orderId and amount are required' });
      return;
    }

    const result = await processOrderPayment(orderId, amount);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
