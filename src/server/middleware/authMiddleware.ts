import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../../shared/errors.ts';
import type { PublicUser } from '../../shared/types.ts';
import type { AuthService } from '../services/AuthService.ts';
import { runWithFirebaseIdToken } from '../services/firebaseRequestContext.ts';
import { verifySessionToken } from '../services/sessionToken.ts';

export const SESSION_COOKIE_NAME = 'stagepass_session';

export interface AuthenticatedRequest extends Request {
  authUser?: {
    uid: string;
    role: 'user' | 'admin';
    user: PublicUser;
  };
}

export function extractTokenFromRequest(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) {
      return token;
    }
  }

  const cookieHeader = req.headers.cookie;
  if (typeof cookieHeader === 'string' && cookieHeader.length > 0) {
    const pairs = cookieHeader.split(';');
    for (const pair of pairs) {
      const idx = pair.indexOf('=');
      if (idx === -1) continue;
      const name = pair.slice(0, idx).trim();
      if (name === SESSION_COOKIE_NAME) {
        const value = decodeURIComponent(pair.slice(idx + 1).trim());
        if (value) {
          return value;
        }
      }
    }
  }

  return null;
}

export function asyncHandler(
  fn: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>,
): RequestHandler {
  return (req, res, next) => {
    void fn(req as AuthenticatedRequest, res, next).catch(next);
  };
}

const PUBLIC_AUTH_MUTATION_PATHS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/demo',
  '/auth/logout',
]);

export function createAuthMiddlewares(sessionSecret: string, authService: AuthService) {
  const attachAuth: RequestHandler = async (req, _res, next) => {
    try {
      const normalizedPath = req.path.replace(/^\/api/, '');
      if (PUBLIC_AUTH_MUTATION_PATHS.has(normalizedPath)) {
        next();
        return;
      }

      const token = extractTokenFromRequest(req);
      if (!token) {
        next();
        return;
      }
      const payload = verifySessionToken(token, sessionSecret);
      if (!payload) {
        next();
        return;
      }

      const fbIdToken = await authService.resolveFirebaseIdToken(payload.uid, payload.fb);
      if (authService.hasFirebaseAuth() && !fbIdToken) {
        next();
        return;
      }

      await runWithFirebaseIdToken(fbIdToken, async () => {
        try {
          const liveUser = await authService.getPublicUser(payload.uid);
          if (liveUser) {
            (req as AuthenticatedRequest).authUser = {
              uid: liveUser.uid,
              role: liveUser.role,
              user: liveUser,
            };
          }
        } catch (err) {
          console.warn('[stagepass-api] Failed to restore session user; continuing unauthenticated:', err);
        }
        next();
      });
    } catch (err) {
      console.warn('[stagepass-api] Failed to restore session user; continuing unauthenticated:', err);
      next();
    }
  };

  const requireAuth: RequestHandler = (req, _res, next) => {
    if (!(req as AuthenticatedRequest).authUser) {
      next(new UnauthorizedError('Authentication required.', 'UNAUTHORIZED'));
      return;
    }
    next();
  };

  const requireAdmin: RequestHandler = (req, _res, next) => {
    const authUser = (req as AuthenticatedRequest).authUser;
    if (!authUser) {
      next(new UnauthorizedError('Authentication required.', 'UNAUTHORIZED'));
      return;
    }
    if (authUser.role !== 'admin') {
      next(new ForbiddenError('Administrator access is required.', 'FORBIDDEN'));
      return;
    }
    next();
  };

  return { attachAuth, requireAuth, requireAdmin };
}
