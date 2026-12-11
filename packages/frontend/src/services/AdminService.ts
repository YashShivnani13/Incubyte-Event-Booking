import { ForbiddenError, type UserProfile } from '@stagepass/shared';
import type { IUserRepository } from '../repositories/interfaces/IUserRepository.ts';

export class AdminService {
  constructor(private readonly userRepo: IUserRepository) {}

  async listUsers(callerUid: string): Promise<UserProfile[]> {
    const isAdmin = await this.userRepo.isAdmin(callerUid);
    if (!isAdmin) {
      throw new ForbiddenError('Administrator privileges are required to list users.');
    }
    return this.userRepo.listUsers();
  }

  async grantAdminAccess(callerUid: string, targetUid: string): Promise<void> {
    const isAdmin = await this.userRepo.isAdmin(callerUid);
    if (!isAdmin) {
      throw new ForbiddenError('Only existing administrators can grant admin access.');
    }
    await this.userRepo.grantAdmin(callerUid, targetUid);
  }
}
