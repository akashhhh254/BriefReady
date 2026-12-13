import { env } from '../config/env.js';
import { AppError } from '../lib/errors.js';
import { fetchWithTimeout } from '../lib/fetch.js';
import { log } from '../lib/logger.js';
import { extractJsonObject, isRecord } from './json.js';
import { buildUserPrompt, SYSTEM_PROMPT } from './prompt.js';
import type { AiProvider, ProviderAnalyzeRequest } from './types.js';

function extractText(data: unknown): string {
  if (!isRecord(data) || !Array.isArray(data.content)) {
    throw new AppError(502, 'AI_INVALID_RESPONSE', 'The AI provider returned an unexpected response.', {
      retryable: true,
    });
  }

  const text = data.content
    .map((part) => (isRecord(part) && typeof part.text === 'string' ? part.text : ''))
    .join('')
    .trim();

  if (!text) {
    throw new AppError(502, 'AI_INVALID_RESPONSE', 'The AI provider returned an empty response.', {
      retryable: true,
    });
  }
  return text;
}

export class AnthropicProvider implements AiProvider {
  readonly name = 'anthropic';
  readonly model: string;

  constructor() {
    this.model = env.ai.model;
  }

  async analyze(request: ProviderAnalyzeRequest): Promise<unknown> {
    const url = `${env.ai.baseUrl}/messages`;
    const body = {
      model: this.model,
      max_tokens: env.ai.maxOutputTokens,
      temperature: Number.isFinite(env.ai.temperature) ? env.ai.temperature : 0.2,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: 'user',
          content: buildUserPrompt(request.input, request.correction),
        },
      ],
    };

    const response = await fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': env.ai.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify(body),
      },
      env.ai.timeoutMs,
    );

    if (!response.ok) {
      log('warn', 'ai_provider_http_error', {
        provider: this.name,
        status: response.status,
      });
      throw new AppError(
        502,
        'AI_PROVIDER_ERROR',
        'The AI provider rejected the request. Check the server AI configuration.',
        { retryable: response.status === 429 || response.status >= 500 },
      );
    }

    let data: unknown;
    try {
      data = (await response.json()) as unknown;
    } catch (error) {
      throw new AppError(502, 'AI_INVALID_RESPONSE', 'The AI provider returned unreadable JSON.', {
        retryable: true,
        cause: error,
      });
    }

    const text = extractText(data);
    try {
      return extractJsonObject(text);
    } catch (error) {
      throw new AppError(502, 'AI_INVALID_RESPONSE', 'The AI provider returned invalid JSON.', {
        retryable: true,
        cause: error,
      });
    }
  }
}
