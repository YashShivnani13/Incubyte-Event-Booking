import path from 'node:path';
import { defineConfig } from 'vitest/config';

const rootDir = import.meta.dirname;

export default defineConfig({
  root: rootDir,
  resolve: {
    alias: {
      '@': rootDir,
      '@stagepass/shared': path.resolve(rootDir, 'packages/shared/src/index.ts'),
      '@stagepass/frontend': path.resolve(rootDir, 'packages/frontend/src'),
      '@stagepass/backend': path.resolve(rootDir, 'packages/backend/src/index.ts'),
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'shared',
          environment: 'node',
          include: ['packages/shared/src/__tests__/**/*.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'backend',
          environment: 'node',
          include: ['packages/backend/src/__tests__/**/*.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'frontend',
          environment: 'jsdom',
          globals: true,
          setupFiles: ['packages/frontend/src/__tests__/setup.ts'],
          include: ['packages/frontend/src/__tests__/**/*.test.{ts,tsx}'],
        },
      },
    ],
  },
});
