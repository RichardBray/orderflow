import { Request, Response, NextFunction } from 'express';
import { logger } from '../logger';
import * as Sentry from '@sentry/node';

export function errorHandler(err: Error, req: Request, res: Response, _next: NextFunction) {
  logger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });

  Sentry.captureException(err);

  res.status(500).json({
    error: 'Internal server error',
    message: err.message,
  });
}
