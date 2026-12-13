import crypto from 'node:crypto';

export interface FirebaseServerConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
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

export function loadServerConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const nodeEnv = env.NODE_ENV?.trim() || 'development';
  const portRaw = Number(env.PORT || 3000);
  const port = Number.isInteger(portRaw) && portRaw > 0 ? portRaw : 3000;

  const apiKey = env.FIREBASE_API_KEY?.trim() || '';
  const authDomain = env.FIREBASE_AUTH_DOMAIN?.trim() || '';
  const projectId = env.FIREBASE_PROJECT_ID?.trim() || '';
  const storageBucket = env.FIREBASE_STORAGE_BUCKET?.trim() || '';
  const messagingSenderId = env.FIREBASE_MESSAGING_SENDER_ID?.trim() || '';
  const appId = env.FIREBASE_APP_ID?.trim() || '';
  const measurementId = env.FIREBASE_MEASUREMENT_ID?.trim() || '';
  const initialAdminEmail = env.ADMIN_EMAIL?.trim().toLowerCase() || '';
  const initialAdminPassword = env.ADMIN_PASSWORD?.trim() || '';
  const initialAdminName = env.ADMIN_NAME?.trim() || 'Stagepass Admin';
  const disableDemoLogin = env.DISABLE_DEMO_LOGIN?.trim().toLowerCase() === 'false';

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
