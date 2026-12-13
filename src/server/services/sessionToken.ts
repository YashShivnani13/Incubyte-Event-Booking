import jwt from 'jsonwebtoken';
import type { UserRole } from '../../shared/types.ts';

export interface SessionTokenPayload {
  uid: string;
  role: UserRole;
  fb?: string;
}

export function signSessionToken(payload: SessionTokenPayload, secret: string): string {
  return jwt.sign(payload, secret, {
    algorithm: 'HS256',
    expiresIn: '7d',
  });
}

export function verifySessionToken(token: string, secret: string): SessionTokenPayload | null {
  try {
    const decoded = jwt.verify(token, secret, {
      algorithms: ['HS256'],
    }) as Partial<SessionTokenPayload>;
    if (
      decoded &&
      typeof decoded.uid === 'string' &&
      (decoded.role === 'user' || decoded.role === 'admin')
    ) {
      return {
        uid: decoded.uid,
        role: decoded.role,
        ...(typeof decoded.fb === 'string' && decoded.fb ? { fb: decoded.fb } : {}),
      };
    }
    return null;
  } catch {
    return null;
  }
}
