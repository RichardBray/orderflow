import { Router, Request, Response } from 'express';
import { scenarioEvents } from '../scenarios/engine';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });
  res.flushHeaders();

  const onProgress = (data: any) => {
    res.write(`event: scenario_progress\ndata: ${JSON.stringify(data)}\n\n`);
  };

  const onOrder = (data: any) => {
    res.write(`event: order_event\ndata: ${JSON.stringify(data)}\n\n`);
  };

  scenarioEvents.on('scenario_progress', onProgress);
  scenarioEvents.on('order_event', onOrder);

  // Heartbeat every 15s to keep connection alive
  const heartbeat = setInterval(() => {
    res.write(': heartbeat\n\n');
  }, 15_000);

  req.on('close', () => {
    scenarioEvents.off('scenario_progress', onProgress);
    scenarioEvents.off('order_event', onOrder);
    clearInterval(heartbeat);
  });
});

export default router;
