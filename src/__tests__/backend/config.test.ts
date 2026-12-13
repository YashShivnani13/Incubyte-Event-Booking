// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadServerConfig } from '../../server/config/env.ts';

describe('Server Config & Frontend Secret Isolation', () => {
  it('loads firebaseConfig cleanly from server FIREBASE_* variables without requiring extra secrets', () => {
    const config = loadServerConfig({
      PORT: '3000',
      FIREBASE_API_KEY: 'test-key-123',
      FIREBASE_AUTH_DOMAIN: 'demo-app.firebaseapp.com',
      FIREBASE_PROJECT_ID: 'demo-app',
      FIREBASE_STORAGE_BUCKET: 'demo-app.firebasestorage.app',
      FIREBASE_MESSAGING_SENDER_ID: '123456',
      FIREBASE_APP_ID: '1:123456:web:abc',
      FIREBASE_MEASUREMENT_ID: 'G-TEST123',
    });

    expect(config.port).toBe(3000);
    expect(config.firebaseConfig).toEqual({
      apiKey: 'test-key-123',
      authDomain: 'demo-app.firebaseapp.com',
      projectId: 'demo-app',
      storageBucket: 'demo-app.firebasestorage.app',
      messagingSenderId: '123456',
      appId: '1:123456:web:abc',
      measurementId: 'G-TEST123',
    });
    expect(config.sessionSecret).toHaveLength(64);
  });

  it('falls back cleanly without hardcoding admin passwords when env variables are omitted', () => {
    const config = loadServerConfig({});
    expect(config.firebaseConfig).toBeNull();
    expect(config.sessionSecret).toHaveLength(64);
    expect(config.initialAdminEmail).toBe('');
    expect(config.initialAdminPassword).toBe('');
    expect(config.disableDemoLogin).toBe(false);
  });

  it('loads admin bootstrap credentials and disableDemoLogin cleanly from env', () => {
    const config = loadServerConfig({
      ADMIN_EMAIL: ' Owner@Example.com ',
      ADMIN_PASSWORD: 'StrongEnvPassword!99',
      ADMIN_NAME: 'Platform Owner',
      DISABLE_DEMO_LOGIN: 'true',
    });
    expect(config.initialAdminEmail).toBe('owner@example.com');
    expect(config.initialAdminPassword).toBe('StrongEnvPassword!99');
    expect(config.initialAdminName).toBe('Platform Owner');
    expect(config.disableDemoLogin).toBe(true);

    const enabledDemoConfig = loadServerConfig({
      DISABLE_DEMO_LOGIN: 'false',
    });
    expect(enabledDemoConfig.disableDemoLogin).toBe(false);
  });

  it('parses FIREBASE_WEBAPP_CONFIG and optional FIREBASE_DATABASE_ID cleanly', () => {
    const config = loadServerConfig({
      FIREBASE_WEBAPP_CONFIG: JSON.stringify({
        apiKey: 'app-hosting-key',
        authDomain: 'hosted-app.firebaseapp.com',
        projectId: 'hosted-app',
        storageBucket: 'hosted-app.firebasestorage.app',
        messagingSenderId: '987654',
        appId: '1:987654:web:xyz',
        firestoreDatabaseId: 'custom-db',
      }),
    });

    expect(config.firebaseConfig).toEqual({
      apiKey: 'app-hosting-key',
      authDomain: 'hosted-app.firebaseapp.com',
      projectId: 'hosted-app',
      storageBucket: 'hosted-app.firebasestorage.app',
      messagingSenderId: '987654',
      appId: '1:987654:web:xyz',
      databaseId: 'custom-db',
    });

    const defaultDbConfig = loadServerConfig({
      FIREBASE_WEBAPP_CONFIG: JSON.stringify({
        apiKey: 'app-hosting-key',
        projectId: 'hosted-app',
        appId: '1:987654:web:xyz',
        firestoreDatabaseId: '(default)',
      }),
    });
    expect(defaultDbConfig.firebaseConfig?.databaseId).toBeUndefined();
  });

  it('never references Firebase or API keys inside src/client', () => {
    const clientRoot = path.resolve(process.cwd(), 'src', 'client');
    const stack = [clientRoot];
    const files: string[] = [];

    while (stack.length > 0) {
      const dir = stack.pop()!;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          stack.push(full);
        } else if (/\.(ts|tsx)$/.test(entry.name)) {
          files.push(full);
        }
      }
    }

    for (const filePath of files) {
      const content = fs.readFileSync(filePath, 'utf8');
      expect(content).not.toMatch(/firebase/i);
      expect(content).not.toMatch(/VITE_FIREBASE/i);
      expect(content).not.toMatch(/AIzaSy/);
    }
  });
});
