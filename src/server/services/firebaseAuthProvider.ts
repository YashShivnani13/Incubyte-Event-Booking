import {
  AppError,
  ConflictError,
  ForbiddenError,
  UnauthorizedError,
  ValidationError,
} from '../../shared/errors.ts';

export interface FirebaseAuthIdentity {
  uid: string;
  email: string;
  displayName: string;
  idToken: string;
}

export interface IFirebaseAuthProvider {
  signUp(params: {
    email: string;
    password: string;
    displayName: string;
  }): Promise<FirebaseAuthIdentity>;
  signInWithPassword(params: {
    email: string;
    password: string;
  }): Promise<FirebaseAuthIdentity>;
  updateProfile(params: {
    idToken: string;
    displayName: string;
  }): Promise<void>;
}

interface IdentityToolkitErrorBody {
  error?: {
    code?: number;
    message?: string;
  };
}

interface IdentityToolkitSignUpResponse {
  idToken: string;
  email: string;
  localId: string;
}

interface IdentityToolkitSignInResponse {
  idToken: string;
  email: string;
  localId: string;
  displayName?: string;
}

const IDENTITY_TOOLKIT_BASE = 'https://identitytoolkit.googleapis.com/v1';

export class FirebaseIdentityToolkitProvider implements IFirebaseAuthProvider {
  constructor(
    private readonly apiKey: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {
    if (!apiKey.trim()) {
      throw new Error('Firebase API key is required for FirebaseIdentityToolkitProvider.');
    }
  }

  async signUp(params: {
    email: string;
    password: string;
    displayName: string;
  }): Promise<FirebaseAuthIdentity> {
    const cleanEmail = params.email.trim().toLowerCase();
    const data = await this.postJson<IdentityToolkitSignUpResponse>('accounts:signUp', {
      email: cleanEmail,
      password: params.password,
      returnSecureToken: true,
    });

    const cleanName = params.displayName.trim();
    if (cleanName) {
      await this.updateProfile({ idToken: data.idToken, displayName: cleanName }).catch(() => {
        // Non-fatal if display name update fails right after account creation
      });
    }

    return {
      uid: data.localId,
      email: (data.email || cleanEmail).trim().toLowerCase(),
      displayName: cleanName || cleanEmail.split('@')[0] || 'Member',
      idToken: data.idToken,
    };
  }

  async signInWithPassword(params: {
    email: string;
    password: string;
  }): Promise<FirebaseAuthIdentity> {
    const cleanEmail = params.email.trim().toLowerCase();
    const data = await this.postJson<IdentityToolkitSignInResponse>('accounts:signInWithPassword', {
      email: cleanEmail,
      password: params.password,
      returnSecureToken: true,
    });

    return {
      uid: data.localId,
      email: (data.email || cleanEmail).trim().toLowerCase(),
      displayName: data.displayName?.trim() || cleanEmail.split('@')[0] || 'Member',
      idToken: data.idToken,
    };
  }

  async updateProfile(params: { idToken: string; displayName: string }): Promise<void> {
    await this.postJson<Record<string, unknown>>('accounts:update', {
      idToken: params.idToken,
      displayName: params.displayName.trim(),
      returnSecureToken: false,
    });
  }

  private async postJson<T>(endpoint: string, payload: Record<string, unknown>): Promise<T> {
    const url = `${IDENTITY_TOOLKIT_BASE}/${endpoint}?key=${encodeURIComponent(this.apiKey)}`;
    let response: Response;
    try {
      response = await this.fetchImpl(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch {
      throw new AppError(
        502,
        'AUTH_SERVICE_UNREACHABLE',
        'Unable to reach the authentication service. Please try again.',
      );
    }

    const body = (await response.json().catch(() => ({}))) as T & IdentityToolkitErrorBody;
    if (!response.ok) {
      throw this.mapFirebaseAuthError(body.error?.message);
    }
    return body;
  }

  private mapFirebaseAuthError(rawMessage?: string): AppError {
    const code = (rawMessage ?? '').split(':')[0]?.trim() || '';
    if (code === 'EMAIL_EXISTS') {
      return new ConflictError('An account with this email already exists.', 'EMAIL_IN_USE');
    }
    if (
      code === 'INVALID_LOGIN_CREDENTIALS' ||
      code === 'EMAIL_NOT_FOUND' ||
      code === 'INVALID_PASSWORD'
    ) {
      return new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
    }
    if (code === 'USER_DISABLED') {
      return new ForbiddenError('This account has been disabled.', 'USER_DISABLED');
    }
    if (code === 'OPERATION_NOT_ALLOWED') {
      return new AppError(
        500,
        'AUTH_PROVIDER_DISABLED',
        'Email/Password sign-in is disabled in Firebase Authentication settings.',
      );
    }
    if (code === 'INVALID_EMAIL') {
      return new ValidationError('Please enter a valid email address.', 'INVALID_EMAIL');
    }
    if (code === 'WEAK_PASSWORD' || rawMessage?.includes('WEAK_PASSWORD')) {
      return new ValidationError(
        'Password must be at least 6 characters with letters and numbers.',
        'WEAK_PASSWORD',
      );
    }
    if (code.startsWith('TOO_MANY_ATTEMPTS_TRY_LATER')) {
      return new AppError(
        429,
        'TOO_MANY_ATTEMPTS',
        'Too many failed sign-in attempts. Please wait a moment and try again.',
      );
    }
    return new AppError(502, 'AUTH_PROVIDER_ERROR', 'Authentication request failed. Please try again.');
  }
}
