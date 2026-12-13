export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'INVALID_JSON'
  | 'PAYLOAD_TOO_LARGE'
  | 'RATE_LIMITED'
  | 'NOT_FOUND'
  | 'AI_NOT_CONFIGURED'
  | 'AI_PROVIDER_ERROR'
  | 'AI_TIMEOUT'
  | 'AI_INVALID_RESPONSE'
  | 'CORS_ORIGIN_DENIED'
  | 'INTERNAL_ERROR';

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: ErrorCode;
  readonly details?: unknown;
  readonly retryable: boolean;
  readonly safeMessage: string;

  constructor(
    statusCode: number,
    code: ErrorCode,
    safeMessage: string,
    options: { details?: unknown; retryable?: boolean; cause?: unknown } = {},
  ) {
    super(safeMessage, { cause: options.cause });
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = options.details;
    this.retryable = options.retryable ?? false;
    this.safeMessage = safeMessage;
  }
}

export function isAppError(error: unknown): error is AppError {
  return error instanceof AppError;
}
