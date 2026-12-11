import express, { type Express } from 'express';
import type { BackendEnvConfig } from './config/env.ts';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.ts';
import { createHealthRouter } from './routes/healthRouter.ts';

export interface CreateAppOptions {
  readonly registerFrontendRoutes?: (app: Express) => void;
}

export function createApp(config: BackendEnvConfig, options: CreateAppOptions = {}): Express {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  if (config.corsOrigin) {
    app.use('/api', (req, res, next) => {
      res.setHeader('Access-Control-Allow-Origin', config.corsOrigin!);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
      next();
    });
  }

  app.use('/api/health', createHealthRouter());
  app.use('/api', notFoundHandler);

  if (options.registerFrontendRoutes) {
    options.registerFrontendRoutes(app);
  }

  app.use(errorHandler);

  return app;
}
