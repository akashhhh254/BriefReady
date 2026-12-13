import type {
  Analysis,
  AnalyzeResponse,
  PublicConfig,
  ValidateResponse,
} from '../types/analysis.js';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryable: boolean;
  readonly details: unknown;

  constructor(
    message: string,
    options: { status: number; code: string; retryable?: boolean; details?: unknown },
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = options.status;
    this.code = options.code;
    this.retryable = options.retryable ?? false;
    this.details = options.details;
  }
}

interface ErrorBody {
  error?: {
    code?: string;
    message?: string;
    retryable?: boolean;
    details?: unknown;
  };
}

async function readError(response: Response): Promise<ApiError> {
  let body: ErrorBody | null = null;
  try {
    body = (await response.json()) as ErrorBody;
  } catch {
    body = null;
  }

  return new ApiError(
    body?.error?.message ?? `The server returned an error (${response.status}). Please try again.`,
    {
      status: response.status,
      code: body?.error?.code ?? 'REQUEST_FAILED',
      retryable: body?.error?.retryable ?? response.status >= 500,
      details: body?.error?.details,
    },
  );
}

async function requestJson<T>(input: RequestInfo | URL, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(input, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch (error) {
    throw new ApiError(
      'Could not reach the BriefReady server. Check that the API is running and try again.',
      {
        status: 0,
        code: 'NETWORK_ERROR',
        retryable: true,
        details: error,
      },
    );
  }

  if (!response.ok) throw await readError(response);

  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError('The server returned an unreadable response. Please try again.', {
      status: response.status,
      code: 'INVALID_RESPONSE',
      retryable: true,
    });
  }
}

export const api = {
  getConfig(signal?: AbortSignal): Promise<PublicConfig> {
    return requestJson<PublicConfig>('/api/config', { method: 'GET', signal });
  },

  analyze(input: string, signal?: AbortSignal): Promise<AnalyzeResponse> {
    return requestJson<AnalyzeResponse>('/api/analyze', {
      method: 'POST',
      body: JSON.stringify({ input }),
      signal,
    });
  },

  validate(input: string, analysis: Analysis, signal?: AbortSignal): Promise<ValidateResponse> {
    return requestJson<ValidateResponse>('/api/validate', {
      method: 'POST',
      body: JSON.stringify({ input, analysis }),
      signal,
    });
  },
};

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function errorMessage(error: unknown): string {
  if (isApiError(error)) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}
