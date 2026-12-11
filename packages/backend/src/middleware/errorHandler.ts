import type { NextFunction, Request, Response } from 'express';
import { DomainError, NotFoundError } from '../../../shared/src/domain/errors.ts';

interface JsonSyntaxError extends SyntaxError {
  status?: number;
  type?: string;
}

function isMalformedJsonError(err: unknown): err is JsonSyntaxError {
  if (!(err instanceof SyntaxError)) {
    return false;
  }
  const candidate = err as JsonSyntaxError;
  return candidate.status === 400 || candidate.type === 'entity.parse.failed';
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} was not found.`));
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (isMalformedJsonError(err)) {
    res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON request body.',
      },
    });
    return;
  }

  if (err instanceof DomainError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
    return;
  }

  if (process.env.NODE_ENV !== 'test' && !process.env.VITEST) {
    console.error('[stagepass-api] Unhandled error:', err);
  }

  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected server error occurred.',
    },
  });
}
