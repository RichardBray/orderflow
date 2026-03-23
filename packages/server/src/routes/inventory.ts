import { Router } from 'express';
import { listProducts, checkStock } from '../services/inventory-service';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const products = await listProducts();
    res.json(products);
  } catch (err) {
    next(err);
  }
});

router.get('/:productId/stock', async (req, res, next) => {
  try {
    const { productId } = req.params;
    const quantity = parseInt(req.query.quantity as string) || 1;
    const available = await checkStock(productId, quantity);
    res.json({ productId, quantity, available });
  } catch (err) {
    next(err);
  }
});

export default router;
