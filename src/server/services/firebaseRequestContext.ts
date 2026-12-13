import { AsyncLocalStorage } from 'node:async_hooks';
import crypto from 'node:crypto';

const firebaseTokenStorage = new AsyncLocalStorage<string | undefined>();

export function runWithFirebaseIdToken<T>(idToken: string | undefined, fn: () => T): T {
  return firebaseTokenStorage.run(idToken, fn);
}

export function getCurrentFirebaseIdToken(): string | undefined {
  return firebaseTokenStorage.getStore();
}

function deriveEncryptionKey(secret: string): Buffer {
  return crypto.createHash('sha256').update(`stagepass-fb-seal:${secret}`).digest();
}

export function sealTokenSecret(plaintext: string, secret: string): string {
  const key = deriveEncryptionKey(secret);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [
    iv.toString('base64url'),
    tag.toString('base64url'),
    encrypted.toString('base64url'),
  ].join('.');
}

export function unsealTokenSecret(sealed: string, secret: string): string | null {
  try {
    const parts = sealed.split('.');
    if (parts.length !== 3) {
      return null;
    }
    const [ivB64, tagB64, dataB64] = parts as [string, string, string];
    const iv = Buffer.from(ivB64, 'base64url');
    const tag = Buffer.from(tagB64, 'base64url');
    const data = Buffer.from(dataB64, 'base64url');
    if (iv.length !== 12 || tag.length !== 16) {
      return null;
    }
    const decipher = crypto.createDecipheriv('aes-256-gcm', deriveEncryptionKey(secret), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}

interface CachedFirebaseSession {
  idToken: string;
  refreshToken?: string;
  expiresAtMs: number;
}

export class FirebaseIdTokenCache {
  private readonly entries = new Map<string, CachedFirebaseSession>();

  set(uid: string, idToken: string, refreshToken?: string, expiresInSec = 3500): void {
    if (!uid || !idToken) return;
    this.entries.set(uid, {
      idToken,
      refreshToken,
      expiresAtMs: Date.now() + Math.max(60, expiresInSec - 120) * 1000,
    });
  }

  getFresh(uid: string): string | undefined {
    const entry = this.entries.get(uid);
    if (!entry) return undefined;
    if (Date.now() < entry.expiresAtMs) {
      return entry.idToken;
    }
    return undefined;
  }

  getRefreshToken(uid: string): string | undefined {
    return this.entries.get(uid)?.refreshToken;
  }

  clear(uid: string): void {
    this.entries.delete(uid);
  }
}
