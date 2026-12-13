import { Inject, Injectable } from '@nestjs/common';
import { CONNECTION_REPOSITORY, IConnectionRepository } from '../../domain/interfaces/connection-repository.interface';
import { ICheckUsersMatchedUseCase } from '../interfaces/check-users-matched.use-case.interface';

@Injectable()
export class CheckUsersMatchedUseCase implements ICheckUsersMatchedUseCase {
  constructor(@Inject(CONNECTION_REPOSITORY) private readonly _connectionRepo: IConnectionRepository) {}

  async execute(userAId: string, userBId: string): Promise<boolean> {
    const normalizedA = userAId.trim();
    const normalizedB = userBId.trim();
    if (!normalizedA || !normalizedB || normalizedA === normalizedB) {
      return false;
    }
    return this._connectionRepo.hasAcceptedMatch(normalizedA, normalizedB);
  }
}
