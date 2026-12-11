import { ConflictError, ValidationError } from '@stagepass/shared';
import type { AuthIdentity, IAuthGateway } from '../interfaces/IAuthGateway.ts';

export interface StoredMockAccount extends AuthIdentity {
  password: string;
}

export interface MockAuthPersistenceOptions {
  storage?: Storage | null;
  sessionStorageKey?: string;
  credentialsStorageKey?: string;
}

const DEFAULT_SESSION_KEY = 'stagepass_mock_auth_session';
const DEFAULT_CREDENTIALS_KEY = 'stagepass_mock_auth_credentials';

function resolveDefaultStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

export class MockAuthGateway implements IAuthGateway {
  private readonly credentials = new Map<string, StoredMockAccount>();
  private readonly listeners = new Set<(identity: AuthIdentity | null) => void>();
  private readonly storage: Storage | null;
  private readonly sessionStorageKey: string;
  private readonly credentialsStorageKey: string;
  private current: AuthIdentity | null = null;
  private counter = 0;

  constructor(options?: MockAuthPersistenceOptions) {
    this.storage = options?.storage === undefined ? resolveDefaultStorage() : options.storage;
    this.sessionStorageKey = options?.sessionStorageKey ?? DEFAULT_SESSION_KEY;
    this.credentialsStorageKey = options?.credentialsStorageKey ?? DEFAULT_CREDENTIALS_KEY;
    this.hydrateFromStorage();
  }

  getCurrentIdentity(): AuthIdentity | null {
    return this.current;
  }

  subscribeAuthState(listener: (identity: AuthIdentity | null) => void): () => void {
    this.listeners.add(listener);
    listener(this.current);
    return () => {
      this.listeners.delete(listener);
    };
  }

  seedAccount(account: StoredMockAccount): void {
    const normalizedEmail = account.email.trim().toLowerCase();
    if (!this.credentials.has(normalizedEmail)) {
      this.credentials.set(normalizedEmail, {
        uid: account.uid,
        email: normalizedEmail,
        displayName: account.displayName.trim() || normalizedEmail,
        password: account.password,
      });
      this.persistCredentials();
    }
  }

  async registerWithEmail(
    displayName: string,
    email: string,
    password: string,
  ): Promise<AuthIdentity> {
    const normalizedEmail = email.trim().toLowerCase();
    if (this.credentials.has(normalizedEmail)) {
      throw new ConflictError('An account with this email already exists.');
    }
    if (password.length < 6) {
      throw new ValidationError(
        'Password is too weak. Use at least 6 characters with both letters and numbers.',
      );
    }
    this.counter += 1;
    const identity: AuthIdentity = {
      uid: `mock-user-${this.counter}`,
      email: normalizedEmail,
      displayName: displayName.trim() || normalizedEmail,
    };
    this.credentials.set(normalizedEmail, { ...identity, password });
    this.persistCredentials();
    this.setCurrent(identity);
    return identity;
  }

  async signInWithEmail(email: string, password: string): Promise<AuthIdentity> {
    const normalizedEmail = email.trim().toLowerCase();
    const record = this.credentials.get(normalizedEmail);
    if (!record || record.password !== password) {
      throw new ValidationError('Invalid email or password.');
    }
    const identity: AuthIdentity = {
      uid: record.uid,
      email: record.email,
      displayName: record.displayName,
    };
    this.setCurrent(identity);
    return identity;
  }

  async signInWithGoogle(): Promise<AuthIdentity> {
    this.counter += 1;
    const identity: AuthIdentity = {
      uid: `google-user-${this.counter}`,
      email: `google.user.${this.counter}@stagepass.in`,
      displayName: `Google Attendee ${this.counter}`,
    };
    this.setCurrent(identity);
    return identity;
  }

  async signOut(): Promise<void> {
    this.setCurrent(null);
  }

  setMockIdentityForTest(identity: AuthIdentity | null): void {
    this.setCurrent(identity);
  }

  private setCurrent(identity: AuthIdentity | null): void {
    this.current = identity;
    this.persistSession(identity);
    for (const listener of this.listeners) {
      listener(identity);
    }
  }

  private hydrateFromStorage(): void {
    if (!this.storage) {
      return;
    }
    try {
      const rawCredentials = this.storage.getItem(this.credentialsStorageKey);
      if (rawCredentials) {
        const parsed = JSON.parse(rawCredentials) as StoredMockAccount[];
        if (Array.isArray(parsed)) {
          for (const item of parsed) {
            if (item && typeof item.uid === 'string' && typeof item.email === 'string') {
              const email = item.email.trim().toLowerCase();
              this.credentials.set(email, {
                uid: item.uid,
                email,
                displayName: typeof item.displayName === 'string' ? item.displayName : email,
                password: typeof item.password === 'string' ? item.password : '',
              });
              const match = /^mock-user-(\d+)$/.exec(item.uid);
              if (match) {
                const n = Number(match[1]);
                if (Number.isFinite(n) && n > this.counter) {
                  this.counter = n;
                }
              }
            }
          }
        }
      }

      const rawSession = this.storage.getItem(this.sessionStorageKey);
      if (rawSession) {
        const parsedSession = JSON.parse(rawSession) as Partial<AuthIdentity>;
        if (
          parsedSession &&
          typeof parsedSession.uid === 'string' &&
          typeof parsedSession.email === 'string' &&
          typeof parsedSession.displayName === 'string'
        ) {
          this.current = {
            uid: parsedSession.uid,
            email: parsedSession.email,
            displayName: parsedSession.displayName,
          };
        }
      }
    } catch {
      // Ignore malformed persisted mock auth data
    }
  }

  private persistSession(identity: AuthIdentity | null): void {
    if (!this.storage) {
      return;
    }
    try {
      if (identity) {
        this.storage.setItem(this.sessionStorageKey, JSON.stringify(identity));
      } else {
        this.storage.removeItem(this.sessionStorageKey);
      }
    } catch {
      // Ignore storage quota / restricted environment errors
    }
  }

  private persistCredentials(): void {
    if (!this.storage) {
      return;
    }
    try {
      this.storage.setItem(
        this.credentialsStorageKey,
        JSON.stringify(Array.from(this.credentials.values())),
      );
    } catch {
      // Ignore storage quota / restricted environment errors
    }
  }
}
