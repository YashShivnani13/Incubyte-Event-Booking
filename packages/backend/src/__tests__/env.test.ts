import { describe, expect, it } from 'vitest';
import { EnvValidationError, loadBackendEnv } from '../config/env.ts';

describe('Backend Environment Configuration & Validation', () => {
  it('loads defaults when optional environment variables are omitted', () => {
    const config = loadBackendEnv({}, { requireFirebase: false });

    expect(config).toEqual({
      nodeEnv: 'development',
      port: 3000,
      firebaseProjectId: '',
      firebaseWebApiKey: '',
      corsOrigin: null,
    });
  });

  it('parses valid explicit environment values and trims whitespace', () => {
    const config = loadBackendEnv(
      {
        NODE_ENV: 'production',
        PORT: ' 4500 ',
        FIREBASE_PROJECT_ID: ' stagepass-prod ',
        FIREBASE_WEB_API_KEY: ' web-api-key-123 ',
        CORS_ORIGIN: ' https://stagepass.example.com ',
      },
      { requireFirebase: true },
    );

    expect(config).toEqual({
      nodeEnv: 'production',
      port: 4500,
      firebaseProjectId: 'stagepass-prod',
      firebaseWebApiKey: 'web-api-key-123',
      corsOrigin: 'https://stagepass.example.com',
    });
  });

  it('falls back to VITE_FIREBASE_PROJECT_ID and VITE_FIREBASE_API_KEY when backend keys are unset', () => {
    const config = loadBackendEnv(
      {
        VITE_FIREBASE_PROJECT_ID: 'incubyte-ebp',
        VITE_FIREBASE_API_KEY: 'client-key-abc',
      },
      { requireFirebase: true },
    );

    expect(config.firebaseProjectId).toBe('incubyte-ebp');
    expect(config.firebaseWebApiKey).toBe('client-key-abc');
  });

  it('throws EnvValidationError for invalid PORT or NODE_ENV values', () => {
    expect(() => loadBackendEnv({ PORT: 'not-a-number' }, { requireFirebase: false })).toThrow(
      EnvValidationError,
    );
    expect(() => loadBackendEnv({ PORT: '70000' }, { requireFirebase: false })).toThrow(
      EnvValidationError,
    );
    expect(() => loadBackendEnv({ NODE_ENV: 'staging' }, { requireFirebase: false })).toThrow(
      EnvValidationError,
    );
  });

  it('throws EnvValidationError naming missing Firebase config keys when requireFirebase is true', () => {
    expect(() => loadBackendEnv({}, { requireFirebase: true })).toThrow(/FIREBASE_PROJECT_ID/);
    expect(() =>
      loadBackendEnv({ FIREBASE_PROJECT_ID: 'incubyte-ebp' }, { requireFirebase: true }),
    ).toThrow(/FIREBASE_WEB_API_KEY/);
  });
});
