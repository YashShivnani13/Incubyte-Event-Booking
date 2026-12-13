import type { ErrorRequestHandler } from 'express';
import { AppError } from '../../shared/errors.ts';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
    });
    return;
  }

  const fbCode =
    err && typeof err === 'object' ? (err as { code?: unknown }).code : undefined;
  const fbMessage = err instanceof Error ? err.message : String(err ?? '');
  if (fbCode === 'permission-denied' || fbMessage.includes('Missing or insufficient permissions')) {
    console.error('[stagepass-api] Firestore permission denied:', fbMessage);
    res.status(503).json({
      error:
        'Database permission denied. Update Firestore security rules or server IAM permissions to allow backend access.',
      code: 'FIRESTORE_PERMISSION_DENIED',
    });
    return;
  }

  console.error('[stagepass-api] Unexpected error:', err);
  res.status(500).json({
    error: 'Internal server error.',
    code: 'INTERNAL_ERROR',
  });
};
