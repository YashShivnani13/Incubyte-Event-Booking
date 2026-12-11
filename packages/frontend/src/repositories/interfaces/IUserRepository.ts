import type { UserProfile } from '@stagepass/shared';

export interface IUserRepository {
  getById(uid: string): Promise<UserProfile | null>;
  ensureUserProfile(uid: string, email: string, displayName: string): Promise<UserProfile>;
  isAdmin(uid: string): Promise<boolean>;
  grantAdmin(granterUid: string, targetUid: string): Promise<void>;
  listUsers(limitCount?: number): Promise<UserProfile[]>;
}
