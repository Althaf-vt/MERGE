import { Inject, Injectable } from '@nestjs/common';
import { CONNECTION_REPOSITORY, IConnectionRepository } from '../../domain/interfaces/connection-repository.interface';
import { IDeclinePendingConnectionUseCase } from '../interfaces/message-request-connection.use-cases.interface';

@Injectable()
export class DeclinePendingConnectionUseCase implements IDeclinePendingConnectionUseCase {
  constructor(@Inject(CONNECTION_REPOSITORY) private readonly _connectionRepo: IConnectionRepository) {}

  async execute(userAId: string, userBId: string): Promise<void> {
    if (!userAId.trim() || !userBId.trim()) {
      return;
    }

    const existing = await this._connectionRepo.findExistingInteraction(userAId, userBId);
    if (existing && existing.isPending()) {
      existing.decline(existing.recipientId);
      await this._connectionRepo.update(existing);
    }
  }
}
