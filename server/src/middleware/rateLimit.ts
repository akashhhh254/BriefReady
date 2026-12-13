import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';
import { AppError } from '../lib/errors.js';

function limiter(max: number) {
  return rateLimit({
    windowMs: env.rateLimit.windowMs,
    max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(
        new AppError(
          429,
          'RATE_LIMITED',
          'Too many requests. Please wait a moment before trying again.',
          { retryable: true },
        ),
      );
    },
  });
}

export const globalRateLimiter = limiter(env.rateLimit.globalMax);
export const analyzeRateLimiter = limiter(env.rateLimit.analyzeMax);
