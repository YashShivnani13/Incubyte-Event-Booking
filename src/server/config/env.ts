import crypto from 'node:crypto';

export interface FirebaseServerConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
  databaseId?: string;
}

export interface ServerConfig {
  port: number;
  nodeEnv: string;
  sessionSecret: string;
  firebaseConfig: FirebaseServerConfig | null;
  initialAdminEmail: string;
  initialAdminPassword: string;
  initialAdminName: string;
  disableDemoLogin: boolean;
}

interface FirebaseWebappConfigPayload {
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  measurementId?: string;
  firestoreDatabaseId?: string;
}

function parseWebappConfig(raw?: string): FirebaseWebappConfigPayload {
  const trimmed = raw?.trim();
  if (!trimmed) {
    return {};
  }
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as FirebaseWebappConfigPayload) : {};
  } catch {
    return {};
  }
}

export function loadServerConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const nodeEnv = env.NODE_ENV?.trim() || 'development';
  const portRaw = Number(env.PORT || 3000);
  const port = Number.isInteger(portRaw) && portRaw > 0 ? portRaw : 3000;

  const webappConfig = parseWebappConfig(env.FIREBASE_WEBAPP_CONFIG);

  const apiKey = env.FIREBASE_API_KEY?.trim() || webappConfig.apiKey?.trim() || '';
  const authDomain = env.FIREBASE_AUTH_DOMAIN?.trim() || webappConfig.authDomain?.trim() || '';
  const projectId = env.FIREBASE_PROJECT_ID?.trim() || webappConfig.projectId?.trim() || '';
  const storageBucket =
    env.FIREBASE_STORAGE_BUCKET?.trim() || webappConfig.storageBucket?.trim() || '';
  const messagingSenderId =
    env.FIREBASE_MESSAGING_SENDER_ID?.trim() || webappConfig.messagingSenderId?.trim() || '';
  const appId = env.FIREBASE_APP_ID?.trim() || webappConfig.appId?.trim() || '';
  const measurementId =
    env.FIREBASE_MEASUREMENT_ID?.trim() || webappConfig.measurementId?.trim() || '';
  const databaseIdRaw =
    env.FIREBASE_DATABASE_ID?.trim() || webappConfig.firestoreDatabaseId?.trim() || '';
  const databaseId = databaseIdRaw && databaseIdRaw !== '(default)' ? databaseIdRaw : '';

  const initialAdminEmail = env.ADMIN_EMAIL?.trim().toLowerCase() || '';
  const initialAdminPassword = env.ADMIN_PASSWORD?.trim() || '';
  const initialAdminName = env.ADMIN_NAME?.trim() || 'Stagepass Admin';
  const disableDemoLogin = env.DISABLE_DEMO_LOGIN?.trim().toLowerCase() === 'true';

  const firebaseConfig: FirebaseServerConfig | null =
    apiKey && projectId && appId
      ? {
          apiKey,
          authDomain: authDomain || `${projectId}.firebaseapp.com`,
          projectId,
          storageBucket: storageBucket || `${projectId}.firebasestorage.app`,
          messagingSenderId,
          appId,
          ...(measurementId ? { measurementId } : {}),
          ...(databaseId ? { databaseId } : {}),
        }
      : null;

  // Derive signing key on the server without asking the user for an extra SESSION_SECRET env var
  const keyMaterial = firebaseConfig
    ? `${firebaseConfig.projectId}:${firebaseConfig.appId}:${firebaseConfig.apiKey}`
    : `${process.cwd()}:stagepass-local-signing-key`;

  const sessionSecret = crypto
    .createHmac('sha256', 'stagepass-server-session')
    .update(keyMaterial)
    .digest('hex');

  return {
    port,
    nodeEnv,
    sessionSecret,
    firebaseConfig,
    initialAdminEmail,
    initialAdminPassword,
    initialAdminName,
    disableDemoLogin,
  };
}
