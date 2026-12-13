import { AppError, ConflictError, ForbiddenError, UnauthorizedError } from '../../shared/errors.ts';
import type { PublicUser, StoredUserRecord, UserRole } from '../../shared/types.ts';
import {
  validateDisplayName,
  validateEmail,
  validateRegistrationPassword,
} from '../../shared/validators.ts';
import type { IUserStore } from '../repositories/interfaces.ts';
import type { IFirebaseAuthProvider } from './firebaseAuthProvider.ts';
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

export class AuthService {
  private readonly firebaseAuth: IFirebaseAuthProvider | null;
  private readonly initialAdminEmail: string;
  private readonly disableDemoLogin: boolean;

  constructor(
    private readonly userStore: IUserStore,
    private readonly sessionSecret: string,
    options: AuthServiceOptions = {},
  ) {
    this.firebaseAuth = options.firebaseAuth ?? null;
    this.initialAdminEmail = options.initialAdminEmail?.trim().toLowerCase() ?? '';
    this.disableDemoLogin = Boolean(options.disableDemoLogin);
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
      const existing = await this.userStore.getUserByEmail(email);
      if (existing) {
        throw new ConflictError('An account with this email already exists.', 'EMAIL_IN_USE');
      }

      const identity = await this.firebaseAuth.signUp({
        email,
        password,
        displayName,
      });

      // Public registration always assigns standard attendee role ('user').
      const created = await this.userStore.createUser({
        uid: identity.uid,
        email,
        displayName,
        role: 'user',
        passwordHash: '',
        skipDuplicateCheck: true,
      });

      const user = toPublicUser(created);
      const token = signSessionToken({ uid: user.uid, role: user.role }, this.sessionSecret);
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
    const token = signSessionToken({ uid: user.uid, role: user.role }, this.sessionSecret);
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
        let profile =
          (await this.userStore.getUserByEmail(email)) ??
          (await this.userStore.getUserById(identity.uid));

        if (!profile) {
          const role: UserRole =
            this.initialAdminEmail && email === this.initialAdminEmail ? 'admin' : 'user';
          profile = await this.userStore.createUser({
            uid: identity.uid,
            email,
            displayName: identity.displayName || email.split('@')[0] || 'Member',
            role,
            passwordHash: '',
          });
        } else if (this.initialAdminEmail && email === this.initialAdminEmail && profile.role !== 'admin') {
          profile = await this.userStore.promoteUserToAdmin(profile.uid);
        }

        const user = toPublicUser(profile);
        const token = signSessionToken({ uid: user.uid, role: user.role }, this.sessionSecret);
        return { user, token };
      } catch (err) {
        if (!(err instanceof AppError) || err.code !== 'INVALID_CREDENTIALS') {
          throw err;
        }

        // Seamless migration for seeded/legacy Firestore accounts whose scrypt hash is valid
        // but which have not yet been provisioned in Firebase Auth.
        const existing = await this.userStore.getUserByEmail(email);
        if (existing && existing.passwordHash && verifyPassword(password, existing.passwordHash)) {
          try {
            await this.firebaseAuth.signUp({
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

          const resolved =
            this.initialAdminEmail && email === this.initialAdminEmail && existing.role !== 'admin'
              ? await this.userStore.promoteUserToAdmin(existing.uid)
              : existing;
          const user = toPublicUser(resolved);
          const token = signSessionToken({ uid: user.uid, role: user.role }, this.sessionSecret);
          return { user, token };
        }

        throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
      }
    }

    const existing = await this.userStore.getUserByEmail(email);
    if (!existing || !existing.passwordHash || !verifyPassword(password, existing.passwordHash)) {
      throw new UnauthorizedError('Invalid email or password.', 'INVALID_CREDENTIALS');
    }

    const user = toPublicUser(existing);
    const token = signSessionToken({ uid: user.uid, role: user.role }, this.sessionSecret);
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
    const token = signSessionToken({ uid: user.uid, role: user.role }, this.sessionSecret);
    return { user, token };
  }
}
