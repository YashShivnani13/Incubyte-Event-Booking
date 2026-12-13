import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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
    const serverDir = path.dirname(fileURLToPath(import.meta.url));
    const distDir = path.resolve(serverDir, 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');

    registerFrontendRoutes = (app: Express) => {
      if (fs.existsSync(distDir)) {
        const hashedAssetsDir = path.join(distDir, 'assets');
        if (fs.existsSync(hashedAssetsDir)) {
          app.use(
            '/assets',
            express.static(hashedAssetsDir, { maxAge: '1y', immutable: true }),
          );
        }
        const mediaAssetsDir = path.join(distDir, 'src', 'assets');
        if (fs.existsSync(mediaAssetsDir)) {
          app.use('/src/assets', express.static(mediaAssetsDir, { maxAge: '1d' }));
        }
        app.use(
          express.static(distDir, {
            index: false,
            maxAge: '1h',
          }),
        );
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
        res.set('Cache-Control', 'no-cache');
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
    initialAdminEmail: config.initialAdminEmail || 'yash@admin.com',
    disableDemoLogin: config.disableDemoLogin,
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

const currentFilename = fileURLToPath(import.meta.url);
const isEntrypoint =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === path.resolve(currentFilename);

if (isEntrypoint) {
  void startServer().catch((err: unknown) => {
    console.error('[stagepass-api] Failed to start server:', err);
    process.exit(1);
  });
}
