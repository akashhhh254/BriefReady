import { createServer } from 'node:http';
import { describe, expect, it, vi } from 'vitest';
import { fetchWithTimeout } from '../lib/fetch.js';
import { SAMPLE_INPUT, makeAnalysis } from '../test/fixtures.js';
import { analyzeRequestWithProvider } from './aiService.js';

describe('AI provider safety', () => {
  it('retries once after invalid structured output, then succeeds', async () => {
    let calls = 0;
    const provider = {
      name: 'fake',
      model: 'fake-1',
      async analyze() {
        calls += 1;
        return calls === 1 ? { invalid: true } : makeAnalysis();
      },
    };

    const result = await analyzeRequestWithProvider(SAMPLE_INPUT, provider);
    expect(calls).toBe(2);
    expect(result.meta.mode).toBe('ai');
    expect(result.analysis.requirements.length).toBeGreaterThan(0);
  });

  it('rejects when the provider repeatedly returns invalid structure', async () => {
    let calls = 0;
    const provider = {
      name: 'fake',
      model: 'fake-1',
      async analyze() {
        calls += 1;
        return { invalid: true };
      },
    };

    await expect(analyzeRequestWithProvider(SAMPLE_INPUT, provider)).rejects.toMatchObject({
      code: 'AI_INVALID_RESPONSE',
      statusCode: 502,
    });
    expect(calls).toBe(2);
  });

  it('does not retry provider timeouts as if they were malformed JSON', async () => {
    const provider = {
      name: 'fake',
      model: 'fake-1',
      async analyze() {
        const { AppError } = await import('../lib/errors.js');
        throw new AppError(504, 'AI_TIMEOUT', 'Timed out.');
      },
    };

    await expect(analyzeRequestWithProvider(SAMPLE_INPUT, provider)).rejects.toMatchObject({
      code: 'AI_TIMEOUT',
    });
  });

  it('times out a hanging provider request', async () => {
    const server = createServer(() => {
      // Intentionally never respond.
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;

    try {
      await expect(
        fetchWithTimeout(`http://127.0.0.1:${port}/hang`, { method: 'GET' }, 50),
      ).rejects.toMatchObject({ code: 'AI_TIMEOUT' });
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  it('fails safely when a configured provider has no API key', async () => {
    vi.resetModules();
    vi.stubEnv('AI_PROVIDER', 'openai');
    vi.stubEnv('AI_API_KEY', '');

    try {
      const { getProvider } = await import('../providers/index.js');
      expect(() => getProvider()).toThrowError(/missing an API key/i);
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
    }
  });
});
