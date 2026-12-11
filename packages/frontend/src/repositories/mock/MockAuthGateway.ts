import { ValidationError } from '@stagepass/shared';
import type { AuthIdentity, IAuthGateway } from '../interfaces/IAuthGateway.ts';

interface StoredCredential extends AuthIdentity {
  password: string;
}

export class MockAuthGateway implements IAuthGateway {
  private readonly credentials = new Map<string, StoredCredential>();
  private current: AuthIdentity | null = null;
  private readonly listeners = new Set<(identity: AuthIdentity | null) => void>();
  private counter = 0;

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

  async registerWithEmail(
    displayName: string,
    email: string,
    password: string,
  ): Promise<AuthIdentity> {
    const normalizedEmail = email.trim().toLowerCase();
    if (this.credentials.has(normalizedEmail)) {
      throw new ValidationError('An account with this email already exists.');
    }
    if (password.length < 6) {
      throw new ValidationError('Password must be at least 6 characters.');
    }
    this.counter += 1;
    const identity: AuthIdentity = {
      uid: `mock-user-${this.counter}`,
      email: normalizedEmail,
      displayName: displayName.trim() || normalizedEmail,
    };
    this.credentials.set(normalizedEmail, { ...identity, password });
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
    for (const listener of this.listeners) {
      listener(identity);
    }
  }
}
