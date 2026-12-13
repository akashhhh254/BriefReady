import { AppError } from './errors.js';

/**
 * Fetch with a hard timeout. Network failures and aborts are converted into
 * safe AppErrors so provider details never leak to the client.
 */
export async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted) {
      throw new AppError(504, 'AI_TIMEOUT', 'The AI provider did not respond in time. Please try again.', {
        retryable: true,
        cause: error,
      });
    }
    throw new AppError(502, 'AI_PROVIDER_ERROR', 'Could not reach the AI provider. Please try again later.', {
      retryable: true,
      cause: error,
    });
  } finally {
    clearTimeout(timer);
  }
}
