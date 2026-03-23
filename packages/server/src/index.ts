import express from 'express';
import cors from 'cors';
import { DEFAULT_PORT } from '@orderflow/shared';
import { logger } from './logger';
import { initSentry, Sentry } from './sentry';
import { tracingMiddleware } from './middleware/tracing';
import { errorHandler } from './middleware/error-handler';
import healthRouter from './routes/health';
import ordersRouter from './routes/orders';
import paymentsRouter from './routes/payments';
import inventoryRouter from './routes/inventory';
import scenariosRouter from './routes/scenarios';
import eventsRouter from './routes/events';
import './telemetry/metrics';

initSentry();

const app = express();
const port = parseInt(process.env.PORT || String(DEFAULT_PORT), 10);

app.use(cors());
app.use(express.json());
app.use(tracingMiddleware);

app.use('/api/health', healthRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/inventory', inventoryRouter);
app.use('/api/scenarios', scenariosRouter);
app.use('/api/events', eventsRouter);

// Sentry error handler must be before our custom one
Sentry.setupExpressErrorHandler(app);
app.use(errorHandler);

app.listen(port, () => {
  logger.info(`OrderFlow API listening on port ${port}`);
});
