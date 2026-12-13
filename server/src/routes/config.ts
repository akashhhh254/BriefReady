import { Router } from 'express';
import { env } from '../config/env.js';

export const configRouter = Router();

configRouter.get('/config', (_req, res) => {
  const mode = env.ai.enabled ? 'ai' : 'rules';
  res.status(200).json({
    appName: env.app.name,
    tagline: 'Turn vague ideas into clear project briefs.',
    mode,
    provider: env.ai.provider,
    model: mode === 'ai' ? env.ai.model : 'briefready-rules-v1',
    aiConfigured: env.ai.configured,
    maxInputChars: env.maxInputChars,
    disclosure:
      mode === 'ai'
        ? 'Project requests are sent to the configured AI provider for analysis. If the provider is unavailable, the analysis fails rather than returning a fabricated result.'
        : 'Development mode uses a deterministic rule-based analyzer on the BriefReady server. No external AI request is made. This mode detects explicit facts and common gaps, but it is not a full LLM assessment.',
    features: {
      evidenceValidation: true,
      editableBrief: true,
      persistentStorage: false,
    },
  });
});
