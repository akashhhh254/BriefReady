import { Router } from 'express';
import { asyncHandler } from '../lib/http.js';
import { analyzeRateLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { analyzeRequest } from '../services/aiService.js';
import { analyzeRequestSchema } from '../validators/analysis.js';

export const analyzeRouter = Router();

analyzeRouter.post(
  '/analyze',
  analyzeRateLimiter,
  validateBody(analyzeRequestSchema),
  asyncHandler(async (req, res) => {
    const { input } = req.body as { input: string };
    const result = await analyzeRequest(input);
    res.status(200).json(result);
  }),
);
