import { Router, type CookieOptions, type Request, type RequestHandler } from 'express';
import type { AuthService } from '../services/AuthService.ts';
import {
  SESSION_COOKIE_NAME,
  asyncHandler,
  type AuthenticatedRequest,
} from '../middleware/authMiddleware.ts';

function buildCookieOptions(req: Request): CookieOptions {
  const forwardedProtoRaw = req.headers['x-forwarded-proto'];
  const forwardedProto = Array.isArray(forwardedProtoRaw)
    ? forwardedProtoRaw[0]
    : forwardedProtoRaw;
  const firstProto = forwardedProto?.split(',')[0]?.trim().toLowerCase();
  const isHttps = req.secure || firstProto === 'https';
  return {
    httpOnly: true,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    sameSite: isHttps ? 'none' : 'lax',
    secure: isHttps,
  };
}

export function createAuthRouter(authService: AuthService, requireAuth: RequestHandler): Router {
  const router = Router();

  router.post(
    '/register',
    asyncHandler(async (req, res) => {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const result = await authService.register({
        displayName: typeof body.displayName === 'string' ? body.displayName : '',
        email: typeof body.email === 'string' ? body.email : '',
        password: typeof body.password === 'string' ? body.password : '',
      });
      res.cookie(SESSION_COOKIE_NAME, result.token, buildCookieOptions(req));
      res.status(201).json(result);
    }),
  );

  router.post(
    '/login',
    asyncHandler(async (req, res) => {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const email = typeof body.email === 'string' ? body.email : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const result = await authService.login(email, password);
      res.cookie(SESSION_COOKIE_NAME, result.token, buildCookieOptions(req));
      res.status(200).json(result);
    }),
  );

  router.post(
    '/demo',
    asyncHandler(async (req, res) => {
      const result = await authService.demoUserLogin();
      res.cookie(SESSION_COOKIE_NAME, result.token, buildCookieOptions(req));
      res.status(200).json(result);
    }),
  );

  router.post('/logout', (req, res) => {
    const opts = buildCookieOptions(req);
    res.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: true,
      path: '/',
      sameSite: opts.sameSite,
      secure: opts.secure,
    });
    res.status(200).json({ ok: true });
  });

  router.get('/me', (req: AuthenticatedRequest, res) => {
    if (!req.authUser) {
      res.status(200).json({ user: null });
      return;
    }
    res.status(200).json({ user: req.authUser.user });
  });

  router.patch(
    '/profile',
    requireAuth,
    asyncHandler(async (req: AuthenticatedRequest, res) => {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const user = await authService.updateProfile(req.authUser!.uid, {
        displayName: typeof body.displayName === 'string' ? body.displayName : '',
      });
      res.status(200).json({ user });
    }),
  );

  return router;
}
