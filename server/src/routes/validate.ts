import { Router } from 'express';
import { asyncHandler } from '../lib/http.js';
import { validateBody } from '../middleware/validate.js';
import { validateExisting } from '../services/aiService.js';
import { validateRequestSchema, type Analysis } from '../validators/analysis.js';

export const validateRouter = Router();

validateRouter.post(
  '/validate',
  validateBody(validateRequestSchema),
  asyncHandler(async (req, res) => {
    const { input, analysis } = req.body as { input: string; analysis: Analysis };
    const result = validateExisting(input, analysis);
    res.status(200).json(result);
  }),
);
