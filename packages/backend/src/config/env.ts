export type NodeEnvironment = 'development' | 'test' | 'production';

export interface BackendEnvConfig {
  readonly nodeEnv: NodeEnvironment;
  readonly port: number;
  readonly firebaseProjectId: string;
  readonly firebaseWebApiKey: string;
  readonly corsOrigin: string | null;
}

export interface LoadBackendEnvOptions {
  readonly requireFirebase?: boolean;
}

export class EnvValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EnvValidationError';
  }
}

const VALID_NODE_ENVS: readonly NodeEnvironment[] = ['development', 'test', 'production'];

function readTrimmed(env: Record<string, string | undefined>, key: string): string {
  const value = env[key];
  return typeof value === 'string' ? value.trim() : '';
}

function parseNodeEnv(raw: string): NodeEnvironment {
  if (!raw) {
    return 'development';
  }
  if ((VALID_NODE_ENVS as readonly string[]).includes(raw)) {
    return raw as NodeEnvironment;
  }
  throw new EnvValidationError(
    `Invalid NODE_ENV "${raw}". Expected one of: ${VALID_NODE_ENVS.join(', ')}.`,
  );
}

function parsePort(raw: string): number {
  if (!raw) {
    return 3000;
  }
  if (!/^\d+$/.test(raw)) {
    throw new EnvValidationError(`Invalid PORT "${raw}". Expected an integer between 1 and 65535.`);
  }
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new EnvValidationError(`Invalid PORT "${raw}". Expected an integer between 1 and 65535.`);
  }
  return parsed;
}

export function loadBackendEnv(
  rawEnv: Record<string, string | undefined> = process.env,
  options: LoadBackendEnvOptions = {},
): BackendEnvConfig {
  const nodeEnv = parseNodeEnv(readTrimmed(rawEnv, 'NODE_ENV'));
  const port = parsePort(readTrimmed(rawEnv, 'PORT'));

  const firebaseProjectId =
    readTrimmed(rawEnv, 'FIREBASE_PROJECT_ID') || readTrimmed(rawEnv, 'VITE_FIREBASE_PROJECT_ID');
  const firebaseWebApiKey =
    readTrimmed(rawEnv, 'FIREBASE_WEB_API_KEY') || readTrimmed(rawEnv, 'VITE_FIREBASE_API_KEY');
  const corsOriginRaw = readTrimmed(rawEnv, 'CORS_ORIGIN');

  const requireFirebase = options.requireFirebase ?? false;
  if (requireFirebase) {
    const missing: string[] = [];
    if (!firebaseProjectId) {
      missing.push('FIREBASE_PROJECT_ID');
    }
    if (!firebaseWebApiKey) {
      missing.push('FIREBASE_WEB_API_KEY');
    }
    if (missing.length > 0) {
      throw new EnvValidationError(
        `Missing required Firebase environment configuration: ${missing.join(', ')}.`,
      );
    }
  }

  return Object.freeze({
    nodeEnv,
    port,
    firebaseProjectId,
    firebaseWebApiKey,
    corsOrigin: corsOriginRaw || null,
  });
}
