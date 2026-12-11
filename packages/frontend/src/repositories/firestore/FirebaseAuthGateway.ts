import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { ValidationError } from '@stagepass/shared';
import { auth, googleProvider, isFirebaseConfigured } from '../../config/firebase.ts';
import type { AuthIdentity, IAuthGateway } from '../interfaces/IAuthGateway.ts';

function assertFirebaseConfigured(): void {
  if (!isFirebaseConfigured) {
    throw new ValidationError(
      'Firebase configuration is missing. Copy .env.example to .env.local and add your VITE_FIREBASE_* values.',
    );
  }
}

function toAuthIdentity(user: User, fallbackName?: string): AuthIdentity {
  return {
    uid: user.uid,
    email: (user.email ?? '').toLowerCase(),
    displayName: user.displayName?.trim() || fallbackName?.trim() || user.email || 'Attendee',
  };
}

function mapFirebaseAuthError(error: unknown): Error {
  if (error instanceof Error && 'code' in error) {
    const code = String((error as { code: unknown }).code);
    if (code === 'auth/email-already-in-use') {
      return new ValidationError('An account with this email already exists.');
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return new ValidationError('Invalid email or password.');
    }
    if (code === 'auth/weak-password') {
      return new ValidationError('Password must be at least 6 characters.');
    }
    if (code === 'auth/popup-closed-by-user') {
      return new ValidationError('Google sign-in popup was closed before completion.');
    }
    if (code === 'auth/operation-not-allowed') {
      return new ValidationError(
        'This sign-in provider is not enabled in Firebase Authentication Console yet.',
      );
    }
  }
  return error instanceof Error ? error : new Error('Authentication failed.');
}

export class FirebaseAuthGateway implements IAuthGateway {
  getCurrentIdentity(): AuthIdentity | null {
    if (!isFirebaseConfigured) return null;
    const current = auth.currentUser;
    return current ? toAuthIdentity(current) : null;
  }

  subscribeAuthState(listener: (identity: AuthIdentity | null) => void): () => void {
    if (!isFirebaseConfigured) {
      listener(null);
      return () => {};
    }
    return onAuthStateChanged(auth, (user) => {
      listener(user ? toAuthIdentity(user) : null);
    });
  }

  async registerWithEmail(
    displayName: string,
    email: string,
    password: string,
  ): Promise<AuthIdentity> {
    assertFirebaseConfigured();
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName });
      return toAuthIdentity(cred.user, displayName);
    } catch (error) {
      throw mapFirebaseAuthError(error);
    }
  }

  async signInWithEmail(email: string, password: string): Promise<AuthIdentity> {
    assertFirebaseConfigured();
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      return toAuthIdentity(cred.user);
    } catch (error) {
      throw mapFirebaseAuthError(error);
    }
  }

  async signInWithGoogle(): Promise<AuthIdentity> {
    assertFirebaseConfigured();
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      return toAuthIdentity(cred.user);
    } catch (error) {
      throw mapFirebaseAuthError(error);
    }
  }

  async signOut(): Promise<void> {
    if (!isFirebaseConfigured) return;
    await signOut(auth);
  }
}
