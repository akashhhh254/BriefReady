import { env } from '../config/env.js';
import { AppError } from '../lib/errors.js';
import { fetchWithTimeout } from '../lib/fetch.js';
import { log } from '../lib/logger.js';
import { extractJsonObject, isRecord } from './json.js';
import { buildUserPrompt, SYSTEM_PROMPT } from './prompt.js';
import type { AiProvider, ProviderAnalyzeRequest } from './types.js';

function extractContent(data: unknown): string {
  if (!isRecord(data) || !Array.isArray(data.choices) || data.choices.length === 0) {
    throw new AppError(502, 'AI_INVALID_RESPONSE', 'The AI provider returned an unexpected response.', {
      retryable: true,
    });
  }
  const choice = data.choices[0];
  if (!isRecord(choice) || !isRecord(choice.message)) {
    throw new AppError(502, 'AI_INVALID_RESPONSE', 'The AI provider returned an unexpected response.', {
      retryable: true,
    });
  }
  const content = choice.message.content;
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (isRecord(part) && typeof part.text === 'string' ? part.text : ''))
      .join('');
  }
  throw new AppError(502, 'AI_INVALID_RESPONSE', 'The AI provider returned an empty response.', {
    retryable: true,
  });
}

export class OpenAiProvider implements AiProvider {
  readonly name = 'openai';
  readonly model: string;

  constructor() {
    this.model = env.ai.model;
  }

  async analyze(request: ProviderAnalyzeRequest): Promise<unknown> {
    const url = `${env.ai.baseUrl}/chat/completions`;
    const body: Record<string, unknown> = {
      model: this.model,
      temperature: Number.isFinite(env.ai.temperature) ? env.ai.temperature : 0.2,
      max_tokens: env.ai.maxOutputTokens,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: buildUserPrompt(request.input, request.correction) },
      ],
    };
    if (env.ai.jsonMode) {
      body.response_format = { type: 'json_object' };
    }

    const response = await fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.ai.apiKey}`,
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

    const content = extractContent(data);
    try {
      return extractJsonObject(content);
    } catch (error) {
      throw new AppError(502, 'AI_INVALID_RESPONSE', 'The AI provider returned invalid JSON.', {
        retryable: true,
        cause: error,
      });
    }
  }
}
