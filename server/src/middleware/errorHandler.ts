import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError, isAppError } from '../lib/errors.js';
import { log } from '../lib/logger.js';

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(new AppError(404, 'NOT_FOUND', 'The requested resource was not found.'));
};

interface BodyParserError extends Error {
  type?: string;
  status?: number;
}

export const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
  const requestId = typeof res.locals.requestId === 'string' ? res.locals.requestId : undefined;

  if (res.headersSent) return;

  if (isAppError(error)) {
    if (error.statusCode >= 500) {
      log('error', 'request_failed', {
        requestId,
        code: error.code,
        status: error.statusCode,
        method: req.method,
        path: req.path,
      });
    }
    res.status(error.statusCode).json({
      error: {
        code: error.code,
        message: error.safeMessage,
        retryable: error.retryable,
        details: error.details,
        requestId,
      },
    });
    return;
  }

  const bodyError = error as BodyParserError;
  if (bodyError?.type === 'entity.too.large') {
    res.status(413).json({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'The request is too large. Please shorten the project request and try again.',
        retryable: false,
        requestId,
      },
    });
    return;
  }

  if (bodyError?.type === 'entity.parse.failed' || (error instanceof SyntaxError && 'body' in error)) {
    res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'The request body is not valid JSON.',
        retryable: false,
        requestId,
      },
    });
    return;
  }

  log('error', 'unhandled_error', {
    requestId,
    method: req.method,
    path: req.path,
    errorName: error instanceof Error ? error.name : 'UnknownError',
  });

  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred. Please try again.',
      retryable: true,
      requestId,
    },
  });
};
