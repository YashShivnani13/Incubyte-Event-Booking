import { NotFoundError, type UserProfile } from '@stagepass/shared';
import type { IUserRepository } from '../interfaces/IUserRepository.ts';

export class MockUserRepository implements IUserRepository {
  private readonly users = new Map<string, UserProfile>();
  private readonly admins = new Set<string>();

  seedAdmin(uid: string, email: string, displayName: string): void {
    const now = new Date();
    this.users.set(uid, {
      uid,
      email: email.toLowerCase(),
      displayName,
      role: 'admin',
      createdAt: now,
      updatedAt: now,
    });
    this.admins.add(uid);
  }

  async getById(uid: string): Promise<UserProfile | null> {
    return this.users.get(uid) ?? null;
  }

  async ensureUserProfile(uid: string, email: string, displayName: string): Promise<UserProfile> {
    const existing = this.users.get(uid);
    if (existing) {
      return existing;
    }
    const now = new Date();
    const profile: UserProfile = {
      uid,
      email: email.trim().toLowerCase(),
      displayName: displayName.trim() || email.trim(),
      role: 'user',
      createdAt: now,
      updatedAt: now,
    };
    this.users.set(uid, profile);
    return profile;
  }

  async isAdmin(uid: string): Promise<boolean> {
    return this.admins.has(uid);
  }

  async grantAdmin(_granterUid: string, targetUid: string): Promise<void> {
    const target = this.users.get(targetUid);
    if (!target) {
      throw new NotFoundError('Target user profile was not found.');
    }
    this.admins.add(targetUid);
    this.users.set(targetUid, {
      ...target,
      role: 'admin',
      updatedAt: new Date(),
    });
  }

  async listUsers(limitCount = 50): Promise<UserProfile[]> {
    return Array.from(this.users.values()).slice(0, limitCount);
  }
}
