import type { RequestHandler } from 'express';
import { log } from '../lib/logger.js';

/**
 * Logs request metadata only. Request bodies and project text are never logged.
 */
export const requestLogger: RequestHandler = (req, res, next) => {
  const startedAt = Date.now();
  res.on('finish', () => {
    log('info', 'http_request', {
      requestId: res.locals.requestId,
      method: req.method,
      path: req.path,
      status: res.statusCode,
      durationMs: Date.now() - startedAt,
    });
  });
  next();
};
