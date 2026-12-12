import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Express } from 'express';
import { loadServerConfig } from './src/server/config/env.ts';
import { createConfiguredStore } from './src/server/repositories/createStore.ts';
import { FirebaseIdentityToolkitProvider } from './src/server/services/firebaseAuthProvider.ts';
import { createApiApp } from './src/server/app.ts';

export async function startServer() {
  const config = loadServerConfig(process.env);
  const { store, label } = await createConfiguredStore(config);
  const firebaseAuth = config.firebaseConfig
    ? new FirebaseIdentityToolkitProvider(config.firebaseConfig.apiKey)
    : null;

  let registerFrontendRoutes: ((app: Express) => void) | undefined;

  if (config.nodeEnv === 'production') {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');

    registerFrontendRoutes = (app: Express) => {
      if (fs.existsSync(distDir)) {
        app.use(express.static(distDir));
      }
      app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api')) {
          next();
          return;
        }
        if (!fs.existsSync(indexHtmlPath)) {
          next();
          return;
        }
        res.sendFile(indexHtmlPath);
      });
    };
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    registerFrontendRoutes = (app: Express) => {
      app.use(vite.middlewares);
    };
  }

  const app = createApiApp({
    store,
    sessionSecret: config.sessionSecret,
    storageBackendLabel: label,
    firebaseAuth,
    initialAdminEmail: config.initialAdminEmail,
    registerFrontendRoutes,
  });

  return new Promise<ReturnType<Express['listen']>>((resolve) => {
    const server = app.listen(config.port, '0.0.0.0', () => {
      console.log(
        `Stagepass server listening on http://0.0.0.0:${config.port} (${config.nodeEnv}, storage=${label})`,
      );
      resolve(server);
    });
  });
}

const isEntrypoint =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(import.meta.filename);

if (isEntrypoint) {
  void startServer().catch((err: unknown) => {
    console.error('[stagepass-api] Failed to start server:', err);
    process.exit(1);
  });
}
