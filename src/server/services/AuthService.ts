import { UnauthorizedError } from '../../shared/errors.ts';
import type { PublicUser, StoredUserRecord } from '../../shared/types.ts';
import {
  validateDisplayName,
  validateEmail,
  validateRegistrationPassword,
} from '../../shared/validators.ts';
import type { IUserStore } from '../repositories/interfaces.ts';
import { hashPassword, verifyPassword } from './passwordHash.ts';
import { signSessionToken } from './sessionToken.ts';

export interface AuthResult {
  user: PublicUser;
  token: string;
}

function toPublicUser(record: StoredUserRecord): PublicUser {
  const { passwordHash: _omit, ...publicUser } = record;
  return publicUser;
}

export class AuthService {
  constructor(
    private readonly userStore: IUserStore,
    private readonly sessionSecret: string,
  ) {}

  async register(input: {
    displayName: string;
    email: string;
    password: string;
  }): Promise<AuthResult> {
    const displayName = validateDisplayName(input.displayName);
    const email = validateEmail(input.email);
    const password = validateRegistrationPassword(input.password);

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

    const existing = await this.userStore.getUserByEmail(email);
    if (!existing || !verifyPassword(password, existing.passwordHash)) {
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
}
