import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CONNECTION_ERROR_MESSAGES } from '../../domain/constants/connection.constants';
import { ConnectionAggregate } from '../../domain/entities/connection.entity';
import { CONNECTION_REPOSITORY, IConnectionRepository } from '../../domain/interfaces/connection-repository.interface';
import { IEnsureAcceptedConnectionUseCase } from '../interfaces/message-request-connection.use-cases.interface';

@Injectable()
export class EnsureAcceptedConnectionUseCase implements IEnsureAcceptedConnectionUseCase {
  constructor(@Inject(CONNECTION_REPOSITORY) private readonly _connectionRepo: IConnectionRepository) {}

  async execute(requesterId: string, recipientId: string): Promise<void> {
    if (!requesterId.trim() || !recipientId.trim()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CONNECTION_ERROR_MESSAGES.PARTICIPANTS_REQUIRED);
    }

    const existing = await this._connectionRepo.findExistingInteraction(requesterId, recipientId);
    if (existing) {
      if (existing.isAccepted()) {
        return;
      }
      if (existing.isPending()) {
        existing.accept(existing.recipientId);
        await this._connectionRepo.update(existing);
        return;
      }
    }

    const connection = ConnectionAggregate.create({ requesterId, recipientId });
    connection.accept(connection.recipientId);
    await this._connectionRepo.create(connection);
  }
}
