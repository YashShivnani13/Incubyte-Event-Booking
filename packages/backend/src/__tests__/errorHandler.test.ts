import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../../../shared/src/domain/errors.ts';
import { errorHandler, notFoundHandler } from '../middleware/errorHandler.ts';

function buildErrorTestApp() {
  const app = express();
  app.use(express.json());

  app.post('/api/test/json', (req, res) => {
    res.status(200).json({ received: req.body as unknown });
  });

  app.get('/api/test/validation', () => {
    throw new ValidationError('Invalid ticket quantity.');
  });

  app.get('/api/test/unauthorized', () => {
    throw new UnauthorizedError('Missing bearer token.');
  });

  app.get('/api/test/forbidden', () => {
    throw new ForbiddenError('Admin access required.');
  });

  app.get('/api/test/not-found', () => {
    throw new NotFoundError('Event not found.');
  });

  app.get('/api/test/conflict', () => {
    throw new ConflictError('Event code already exists.');
  });

  app.get('/api/test/crash', () => {
    throw new Error('Sensitive internal failure details');
  });

  app.use('/api', notFoundHandler);
  app.use(errorHandler);
  return app;
}

describe('Centralized Error-Handling Middleware', () => {
  it('maps DomainError subclasses to their HTTP status codes and structured JSON payload', async () => {
    const app = buildErrorTestApp();

    const validationRes = await request(app).get('/api/test/validation');
    expect(validationRes.status).toBe(400);
    expect(validationRes.body).toEqual({
      error: { code: 'VALIDATION_ERROR', message: 'Invalid ticket quantity.' },
    });

    const unauthRes = await request(app).get('/api/test/unauthorized');
    expect(unauthRes.status).toBe(401);
    expect(unauthRes.body).toEqual({
      error: { code: 'UNAUTHORIZED', message: 'Missing bearer token.' },
    });

    const forbiddenRes = await request(app).get('/api/test/forbidden');
    expect(forbiddenRes.status).toBe(403);
    expect(forbiddenRes.body).toEqual({
      error: { code: 'FORBIDDEN', message: 'Admin access required.' },
    });

    const notFoundRes = await request(app).get('/api/test/not-found');
    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.body).toEqual({
      error: { code: 'NOT_FOUND', message: 'Event not found.' },
    });

    const conflictRes = await request(app).get('/api/test/conflict');
    expect(conflictRes.status).toBe(409);
    expect(conflictRes.body).toEqual({
      error: { code: 'CONFLICT', message: 'Event code already exists.' },
    });
  });

  it('returns 400 INVALID_JSON when request body contains malformed JSON', async () => {
    const app = buildErrorTestApp();

    const res = await request(app)
      .post('/api/test/json')
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: {
        code: 'INVALID_JSON',
        message: 'Malformed JSON request body.',
      },
    });
  });

  it('masks unexpected errors as 500 INTERNAL_SERVER_ERROR without leaking internal details', async () => {
    const app = buildErrorTestApp();

    const res = await request(app).get('/api/test/crash');

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected server error occurred.',
      },
    });
    expect(JSON.stringify(res.body)).not.toContain('Sensitive internal failure details');
  });
});
