import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.ts';
import type { BackendEnvConfig } from '../config/env.ts';

const testConfig: BackendEnvConfig = {
  nodeEnv: 'test',
  port: 3000,
  firebaseProjectId: 'stagepass-test',
  firebaseWebApiKey: 'test-web-key',
  corsOrigin: null,
};

describe('Backend Health & API Routing', () => {
  it('GET /api/health returns 200 with service liveness payload and no secret leakage', async () => {
    const app = createApp(testConfig);

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toMatchObject({
      status: 'ok',
      service: 'stagepass-api',
    });
    expect(typeof response.body.timestamp).toBe('string');
    expect(Number.isNaN(Date.parse(response.body.timestamp as string))).toBe(false);
    expect(response.body).not.toHaveProperty('firebaseWebApiKey');
    expect(response.body).not.toHaveProperty('env');
  });

  it('returns 404 structured JSON error for unknown /api routes', async () => {
    const app = createApp(testConfig);

    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Route GET /api/does-not-exist was not found.',
      },
    });
  });
});
