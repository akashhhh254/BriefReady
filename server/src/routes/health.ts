import { Router } from 'express';
import { env } from '../config/env.js';

export const healthRouter = Router();

healthRouter.get('/health', (_req, res) => {
  res.status(200).json({
    status: env.ai.configured ? 'ok' : 'degraded',
    app: {
      name: env.app.name,
      version: env.app.version,
      environment: env.nodeEnv,
    },
    ai: {
      mode: env.ai.enabled ? 'ai' : 'rules',
      provider: env.ai.provider,
      model: env.ai.model,
      configured: env.ai.configured,
    },
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});
