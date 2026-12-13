import crypto from 'node:crypto';
import { AppError, ConflictError, ForbiddenError, UnauthorizedError } from '../../shared/errors.ts';
import type { PublicUser, StoredUserRecord, UserRole } from '../../shared/types.ts';
import {
  validateDisplayName,
  validateEmail,
  validateRegistrationPassword,
} from '../../shared/validators.ts';
import type { IUserStore } from '../repositories/interfaces.ts';
import type { FirebaseAuthIdentity, IFirebaseAuthProvider } from './firebaseAuthProvider.ts';
import {
  FirebaseIdTokenCache,
  runWithFirebaseIdToken,
  sealTokenSecret,
  unsealTokenSecret,
} from './firebaseRequestContext.ts';
import { hashPassword, verifyPassword } from './passwordHash.ts';
import { signSessionToken } from './sessionToken.ts';

export interface AuthResult {
  user: PublicUser;
  token: string;
}

export interface AuthServiceOptions {
  firebaseAuth?: IFirebaseAuthProvider | null;
  initialAdminEmail?: string;
  disableDemoLogin?: boolean;
}

function toPublicUser(record: StoredUserRecord): PublicUser {
  const { passwordHash: _omit, ...publicUser } = record;
  return publicUser;
}

function isPermissionDeniedError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: unknown }).code;
  const message = String((err as { message?: unknown }).message ?? '');
  return code === 'permission-denied' || message.includes('Missing or insufficient permissions');
}

export class AuthService {
  private readonly userStore: IUserStore;
  private readonly sessionSecret: string;
  private readonly firebaseAuth: IFirebaseAuthProvider | null;
  private readonly initialAdminEmail: string;
  private readonly disableDemoLogin: boolean;
  private readonly tokenCache = new FirebaseIdTokenCache();

  constructor(
    userStore: IUserStore,
    sessionSecret: string,
    options: AuthServiceOptions = {},
  ) {
    this.userStore = userStore;
    this.sessionSecret = sessionSecret;
    this.firebaseAuth = options.firebaseAuth ?? null;
    this.initialAdminEmail = options.initialAdminEmail?.trim().toLowerCase() ?? '';
    this.disableDemoLogin = Boolean(options.disableDemoLogin);
  }

  hasFirebaseAuth(): boolean {
    return Boolean(this.firebaseAuth);
  }

  private buildSessionToken(user: PublicUser, identity?: FirebaseAuthIdentity): string {
    if (identity?.idToken) {
      this.tokenCache.set(user.uid, identity.idToken, identity.refreshToken);
    }
    const sealedRefresh = identity?.refreshToken
      ? sealTokenSecret(identity.refreshToken, this.sessionSecret)
      : undefined;
    return signSessionToken(
      {
        uid: user.uid,
        role: user.role,
        ...(sealedRefresh ? { fb: sealedRefresh } : {}),
      },
      this.sessionSecret,
    );
  }

  async resolveFirebaseIdToken(uid: string, sealedRefreshToken?: string): Promise<string | undefined> {
    if (!this.firebaseAuth) {
      return undefined;
    }
    const fresh = this.tokenCache.getFresh(uid);
    if (fresh) {
      return fresh;
    }
    const refreshToken =
      this.tokenCache.getRefreshToken(uid) ??
      (sealedRefreshToken ? unsealTokenSecret(sealedRefreshToken, this.sessionSecret) ?? undefined : undefined);

    if (!refreshToken || !this.firebaseAuth.refreshIdToken) {
      return undefined;
    }
    try {
      const refreshed = await this.firebaseAuth.refreshIdToken(refreshToken);
      this.tokenCache.set(uid, refreshed.idToken, refreshed.refreshToken, refreshed.expiresInSec);
      return refreshed.idToken;
    } catch {
      this.tokenCache.clear(uid);
      return undefined;
    }
  }

  private async resolveOrCreateFirebaseUserProfile(
    identity: FirebaseAuthIdentity,
    fallbackRole: UserRole,
  ): Promise<StoredUserRecord> {
    return runWithFirebaseIdToken(identity.idToken, async () => {
      let profile = await this.userStore.getUserById(identity.uid);
      if (!profile) {
        try {
          profile = await this.userStore.getUserByEmail(identity.email);
        } catch (err) {
          if (!isPermissionDeniedError(err)) {
            throw err;
          }
        }
      }

      if (!profile) {
        profile = await this.userStore.createUser({
          uid: identity.uid,
          email: identity.email,
          displayName: identity.displayName || identity.email.split('@')[0] || 'Member',
          role: fallbackRole,
          passwordHash: '',
          skipDuplicateCheck: true,
        });
      } else if (fallbackRole === 'admin' && profile.role !== 'admin') {
        profile = await this.userStore.promoteUserToAdmin(profile.uid, profile);
      }

      return profile;
    });
  }

  async register(input: {
    displayName: string;
    email: string;
    password: string;
  }): Promise<AuthResult> {
    const displayName = validateDisplayName(input.displayName);
    const email = validateEmail(input.email);
    const password = validateRegistrationPassword(input.password);

    if (this.firebaseAuth) {
      const identity = await this.firebaseAuth.signUp({
        email,
        password,
        displayName,
      });

      // Public registration always assigns standard attendee role ('user').
      const created = await runWithFirebaseIdToken(identity.idToken, () =>
        this.userStore.createUser({
          uid: identity.uid,
          email,
          displayName,
          role: 'user',
          passwordHash: '',
          skipDuplicateCheck: true,
        }),
      );

      const user = toPublicUser(created);
      const token = this.buildSessionToken(user, identity);
      return { user, token };
    }

    const passwordHash = hashPassword(password);
    // Public registration always assigns standard attendee role ('user').
    const created = await this.userStore.createUser({
      email,
      displayName,
      role: 'user',
      passwordHash,
    });

    const user = toPublicUser(created);
    const token = this.buildSessionToken(user);
    return { user, token };
  }

  async login(emailRaw: string, password: string): Promise<AuthResult> {
    const email = validateEmail(emailRaw);
    if (!password) {
      throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    if (this.firebaseAuth) {
      try {
        const identity = await this.firebaseAuth.signInWithPassword({ email, password });
        const desiredRole: UserRole =
          this.initialAdminEmail && email === this.initialAdminEmail ? 'admin' : 'user';
        const profile = await this.resolveOrCreateFirebaseUserProfile(identity, desiredRole);

        const user = toPublicUser(profile);
        const token = this.buildSessionToken(user, identity);
        return { user, token };
      } catch (err) {
        if (!(err instanceof AppError) || err.code !== 'INVALID_CREDENTIALS') {
          throw err;
        }

        // Seamless migration for seeded/legacy Firestore accounts whose scrypt hash is valid
        // but which have not yet been provisioned in Firebase Auth.
        let existing: StoredUserRecord | null = null;
        try {
          existing = await this.userStore.getUserByEmail(email);
        } catch (lookupErr) {
          if (!isPermissionDeniedError(lookupErr)) {
            throw lookupErr;
          }
        }

        if (existing && existing.passwordHash && verifyPassword(password, existing.passwordHash)) {
          let identity: FirebaseAuthIdentity;
          try {
            identity = await this.firebaseAuth.signUp({
              email,
              password,
              displayName: existing.displayName,
            });
          } catch (signUpErr) {
            if (signUpErr instanceof ConflictError && signUpErr.code === 'EMAIL_IN_USE') {
              throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
            }
            throw signUpErr;
          }

          const resolved = await runWithFirebaseIdToken(identity.idToken, async () => {
            if (
              this.initialAdminEmail &&
              email === this.initialAdminEmail &&
              existing!.role !== 'admin'
            ) {
              return await this.userStore.promoteUserToAdmin(existing!.uid, existing!);
            }
            return existing!;
          });
          const user = toPublicUser(resolved);
          const token = this.buildSessionToken(user, identity);
          return { user, token };
        }

        throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
      }
    }

    let existing = await this.userStore.getUserByEmail(email);
    if (!existing || !existing.passwordHash || !verifyPassword(password, existing.passwordHash)) {
      throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
    }
    if (this.initialAdminEmail && email === this.initialAdminEmail && existing.role !== 'admin') {
      existing = await this.userStore.promoteUserToAdmin(existing.uid, existing);
    }

    const user = toPublicUser(existing);
    const token = this.buildSessionToken(user);
    return { user, token };
  }

  async getPublicUser(uid: string): Promise<PublicUser | null> {
    const found = await this.userStore.getUserById(uid);
    return found ? toPublicUser(found) : null;
  }

  async updateProfile(uid: string, input: { displayName: string }): Promise<PublicUser> {
    const displayName = validateDisplayName(input.displayName);
    const updated = await this.userStore.updateUserProfile(uid, { displayName });
    return toPublicUser(updated);
  }

  async demoUserLogin(): Promise<AuthResult> {
    if (this.disableDemoLogin) {
      throw new ForbiddenError('Demo login is disabled in this environment.', 'DEMO_LOGIN_DISABLED');
    }
    const demoEmail = 'user@stagepass.local';

    if (this.firebaseAuth) {
      const derivedDemoPassword =
        crypto
          .createHmac('sha256', this.sessionSecret)
          .update('stagepass-demo-user-v1')
          .digest('base64url')
          .slice(0, 18) + 'Aa1!';

      let identity: FirebaseAuthIdentity;
      try {
        identity = await this.firebaseAuth.signInWithPassword({
          email: demoEmail,
          password: derivedDemoPassword,
        });
      } catch (err) {
        if (!(err instanceof AppError) || err.code !== 'INVALID_CREDENTIALS') {
          throw err;
        }
        try {
          identity = await this.firebaseAuth.signUp({
            email: demoEmail,
            password: derivedDemoPassword,
            displayName: 'Ananya Verma',
          });
        } catch (signUpErr) {
          if (signUpErr instanceof ConflictError && signUpErr.code === 'EMAIL_IN_USE') {
            identity = await this.firebaseAuth.signInWithPassword({
              email: demoEmail,
              password: 'User@123',
            });
          } else {
            throw signUpErr;
          }
        }
      }

      const record = await this.resolveOrCreateFirebaseUserProfile(identity, 'user');
      if (record.role !== 'user') {
        throw new ForbiddenError('Demo login is restricted to standard user accounts.', 'FORBIDDEN');
      }
      const user = toPublicUser(record);
      const token = this.buildSessionToken(user, identity);
      return { user, token };
    }

    let record = await this.userStore.getUserByEmail(demoEmail);
    if (!record) {
      record = await this.userStore.createUser({
        email: demoEmail,
        displayName: 'Ananya Verma',
        role: 'user',
        passwordHash: hashPassword('User@123'),
      });
    }
    if (record.role !== 'user') {
      throw new ForbiddenError('Demo login is restricted to standard user accounts.', 'FORBIDDEN');
    }
    const user = toPublicUser(record);
    const token = this.buildSessionToken(user);
    return { user, token };
  }
}
