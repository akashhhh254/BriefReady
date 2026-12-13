import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { AppError } from './lib/errors.js';
import { requestId } from './lib/http.js';
import { log } from './lib/logger.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { globalRateLimiter } from './middleware/rateLimit.js';
import { requestLogger } from './middleware/requestLogger.js';
import { analyzeRouter } from './routes/analyze.js';
import { configRouter } from './routes/config.js';
import { healthRouter } from './routes/health.js';
import { validateRouter } from './routes/validate.js';

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(moduleDir, '../../client/dist');
const clientIndex = path.join(clientDist, 'index.html');

export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', env.trustProxy ? 1 : false);

  app.use(
    helmet({
      // The client is a Vite SPA; CSP is managed at the hosting layer.
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'same-site' },
    }),
  );

  const allowedOrigins = new Set(env.clientOrigins);
  const sameOrigin = new Set([
    `http://localhost:${env.port}`,
    `http://127.0.0.1:${env.port}`,
  ]);
  const allowAllOrigins = env.clientOrigins.includes('*');

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowAllOrigins || allowedOrigins.has(origin) || sameOrigin.has(origin)) {
          callback(null, true);
          return;
        }
        callback(new AppError(403, 'CORS_ORIGIN_DENIED', 'This browser origin is not allowed to call the API.'));
      },
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'X-Request-Id'],
      exposedHeaders: ['X-Request-Id', 'RateLimit', 'RateLimit-Policy'],
      maxAge: 600,
    }),
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(requestId);
  app.use(requestLogger);

  app.use('/api', globalRateLimiter);
  app.use('/api', healthRouter);
  app.use('/api', configRouter);
  app.use('/api', analyzeRouter);
  app.use('/api', validateRouter);
  app.use('/api', notFoundHandler);

  if (fs.existsSync(clientIndex)) {
    app.use(express.static(clientDist, { index: false, maxAge: env.isProduction ? '1h' : 0 }));
    app.use((req, res, next) => {
      if (req.method === 'GET' && req.accepts('html') && !req.path.startsWith('/api')) {
        res.sendFile(clientIndex);
        return;
      }
      next();
    });
    log('info', 'client_static_serving_enabled', { path: clientDist });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
