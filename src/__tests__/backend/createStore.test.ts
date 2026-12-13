// @vitest-environment node
import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { errorHandler } from '../../server/middleware/errorHandler.ts';
import { ensureInitialSeedData } from '../../server/repositories/createStore.ts';
import type { IAppStore } from '../../server/repositories/interfaces.ts';
import type { ServerConfig } from '../../server/config/env.ts';

describe('Resilient Server Startup & Firestore Permission Handling (TDD)', () => {
  const baseConfig: ServerConfig = {
    port: 3000,
    nodeEnv: 'development',
    sessionSecret: 'test-secret',
    firebaseConfig: null,
    initialAdminEmail: '',
    initialAdminPassword: '',
    initialAdminName: 'Stagepass Admin',
    disableDemoLogin: false,
  };

  it('does not crash startup seeding when Firestore returns Missing or insufficient permissions', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const mockStore = {
      countUsers: vi.fn().mockRejectedValue(
        Object.assign(new Error('Missing or insufficient permissions.'), {
          code: 'permission-denied',
        }),
      ),
    } as unknown as IAppStore;

    await expect(ensureInitialSeedData(mockStore, baseConfig)).resolves.toBeUndefined();
    expect(warnSpy).toHaveBeenCalledTimes(1);
    warnSpy.mockRestore();
  });

  it('maps Firestore permission-denied errors in errorHandler to HTTP 503 with clear guidance', () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const status = vi.fn().mockReturnThis();
    const json = vi.fn();
    const res = { status, json } as unknown as Response;

    const fbError = Object.assign(new Error('Missing or insufficient permissions.'), {
      name: 'FirebaseError',
      code: 'permission-denied',
    });

    errorHandler(fbError, {} as Request, res, vi.fn() as NextFunction);

    expect(status).toHaveBeenCalledWith(503);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'FIRESTORE_PERMISSION_DENIED',
      }),
    );
    errSpy.mockRestore();
  });
});
