import { env } from '../config/env.js';
import { AppError } from '../lib/errors.js';
import { analyzeWithRules } from '../services/rulesAnalyzer.js';
import { AnthropicProvider } from './anthropic.js';
import { OpenAiProvider } from './openai.js';
import type { AiProvider, ProviderAnalyzeRequest } from './types.js';

export class RulesProvider implements AiProvider {
  readonly name = 'rules';
  readonly model = 'briefready-rules-v1';

  async analyze(request: ProviderAnalyzeRequest): Promise<unknown> {
    return analyzeWithRules(request.input).analysis;
  }
}

let cachedProvider: AiProvider | null = null;

export function getProvider(): AiProvider {
  if (cachedProvider) return cachedProvider;

  if (!env.ai.enabled) {
    cachedProvider = new RulesProvider();
    return cachedProvider;
  }

  if (!env.ai.apiKey) {
    throw new AppError(
      503,
      'AI_NOT_CONFIGURED',
      'The configured AI provider is missing an API key. Add AI_API_KEY on the server or set AI_PROVIDER=rules.',
    );
  }

  if (env.ai.provider === 'anthropic') {
    cachedProvider = new AnthropicProvider();
    return cachedProvider;
  }

  if (env.ai.provider === 'openai') {
    cachedProvider = new OpenAiProvider();
    return cachedProvider;
  }

  throw new AppError(
    503,
    'AI_NOT_CONFIGURED',
    'Unsupported AI provider configuration. Use AI_PROVIDER=rules, openai, or anthropic.',
  );
}

/** Test hook: clears the memoized provider after environment changes. */
export function resetProviderForTests(): void {
  cachedProvider = null;
}
