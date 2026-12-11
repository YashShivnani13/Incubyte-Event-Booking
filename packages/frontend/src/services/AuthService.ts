import { ValidationError, type UserProfile } from '@stagepass/shared';
import type { AuthIdentity, IAuthGateway } from '../repositories/interfaces/IAuthGateway.ts';
import type { IUserRepository } from '../repositories/interfaces/IUserRepository.ts';

export interface AuthSession {
  identity: AuthIdentity;
  profile: UserProfile;
  isAdmin: boolean;
}

export class AuthService {
  constructor(
    private readonly authGateway: IAuthGateway,
    private readonly userRepository: IUserRepository,
  ) {}

  subscribeAuthSession(listener: (session: AuthSession | null) => void): () => void {
    return this.authGateway.subscribeAuthState(async (identity) => {
      if (!identity) {
        listener(null);
        return;
      }
      const profile = await this.userRepository.ensureUserProfile(
        identity.uid,
        identity.email,
        identity.displayName,
      );
      const isAdmin = await this.userRepository.isAdmin(identity.uid);
      listener({
        identity,
        profile: { ...profile, role: isAdmin ? 'admin' : profile.role },
        isAdmin,
      });
    });
  }

  async registerWithEmail(
    displayName: string,
    email: string,
    password: string,
  ): Promise<AuthSession> {
    const cleanName = displayName.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName) {
      throw new ValidationError('Full name is required.');
    }
    if (cleanName.length > 100) {
      throw new ValidationError('Full name must be 100 characters or fewer.');
    }
    if (!cleanEmail) {
      throw new ValidationError('Email address is required.');
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) {
      throw new ValidationError('Please enter a valid email address.');
    }
    if (!password) {
      throw new ValidationError('Password is required.');
    }
    if (password.length < 6 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
      throw new ValidationError(
        'Password is too weak. Use at least 6 characters with both letters and numbers.',
      );
    }

    const identity = await this.authGateway.registerWithEmail(cleanName, cleanEmail, password);
    const profile = await this.userRepository.ensureUserProfile(
      identity.uid,
      identity.email,
      identity.displayName,
    );
    const isAdmin = await this.userRepository.isAdmin(identity.uid);
    return {
      identity,
      profile: { ...profile, role: isAdmin ? 'admin' : profile.role },
      isAdmin,
    };
  }

  async signInWithEmail(email: string, password: string): Promise<AuthSession> {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail && !password) {
      throw new ValidationError('Email address and password are required.');
    }
    if (!cleanEmail) {
      throw new ValidationError('Email address is required.');
    }
    if (!password) {
      throw new ValidationError('Password is required.');
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) {
      throw new ValidationError('Please enter a valid email address.');
    }
    const identity = await this.authGateway.signInWithEmail(cleanEmail, password);
    const profile = await this.userRepository.ensureUserProfile(
      identity.uid,
      identity.email,
      identity.displayName,
    );
    const isAdmin = await this.userRepository.isAdmin(identity.uid);
    return {
      identity,
      profile: { ...profile, role: isAdmin ? 'admin' : profile.role },
      isAdmin,
    };
  }

  async signInWithGoogle(): Promise<AuthSession> {
    const identity = await this.authGateway.signInWithGoogle();
    const profile = await this.userRepository.ensureUserProfile(
      identity.uid,
      identity.email,
      identity.displayName,
    );
    const isAdmin = await this.userRepository.isAdmin(identity.uid);
    return {
      identity,
      profile: { ...profile, role: isAdmin ? 'admin' : profile.role },
      isAdmin,
    };
  }

  async signOut(): Promise<void> {
    await this.authGateway.signOut();
  }
}
