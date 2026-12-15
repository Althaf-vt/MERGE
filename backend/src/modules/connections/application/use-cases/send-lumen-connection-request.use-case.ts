import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  IPublicProfileFacade,
  PUBLIC_PROFILE_FACADE,
} from '../../../users/application/interfaces/public-profile-facade.interface';
import { CONNECTION_ERROR_MESSAGES } from '../../domain/constants/connection.constants';
import { ConnectionAggregate } from '../../domain/entities/connection.entity';
import { PriorityIntroAggregate } from '../../domain/entities/priority-intro.entity';
import { CONNECTION_REPOSITORY, IConnectionRepository } from '../../domain/interfaces/connection-repository.interface';
import {
  IPriorityIntroRepository,
  PRIORITY_INTRO_REPOSITORY,
} from '../../domain/interfaces/priority-intro-repository.interface';
import { LumenConnectionRequestResultDto } from '../interfaces/connections-facade.interface';
import { ISendLumenConnectionRequestUseCase } from '../interfaces/send-lumen-connection-request.use-case.interface';
import { ConnectionDtoMapper } from '../mappers/connection-dto.mapper';

@Injectable()
export class SendLumenConnectionRequestUseCase implements ISendLumenConnectionRequestUseCase {
  constructor(
    @Inject(CONNECTION_REPOSITORY) private readonly _connectionRepo: IConnectionRepository,
    @Inject(PRIORITY_INTRO_REPOSITORY) private readonly _priorityIntroRepo: IPriorityIntroRepository,
    @Inject(PUBLIC_PROFILE_FACADE) private readonly _publicProfileFacade: IPublicProfileFacade,
  ) {}

  async execute(
    senderId: string,
    recipientId: string,
    introMessage?: string,
  ): Promise<LumenConnectionRequestResultDto> {
    const trimmedSenderId = senderId?.trim() ?? '';
    const trimmedRecipientId = recipientId?.trim() ?? '';

    if (!trimmedSenderId || !trimmedRecipientId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CONNECTION_ERROR_MESSAGES.PARTICIPANTS_REQUIRED);
    }

    if (trimmedSenderId === trimmedRecipientId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, CONNECTION_ERROR_MESSAGES.CANNOT_REQUEST_YOURSELF);
    }

    const trimmedIntro = introMessage?.trim();
    const priorityIntro = trimmedIntro
      ? PriorityIntroAggregate.send({
          senderId: trimmedSenderId,
          recipientId: trimmedRecipientId,
          icebreakerMessage: trimmedIntro,
        })
      : null;

    const [isInteractable, isBlocked] = await Promise.all([
      this._publicProfileFacade.isProfileInteractable(trimmedRecipientId),
      this._publicProfileFacade.isBlockedBetween(trimmedSenderId, trimmedRecipientId),
    ]);

    if (!isInteractable) {
      throw new DomainException(ErrorCode.USER_NOT_FOUND, CONNECTION_ERROR_MESSAGES.TARGET_PROFILE_UNAVAILABLE);
    }

    if (isBlocked) {
      throw new DomainException(ErrorCode.FORBIDDEN, CONNECTION_ERROR_MESSAGES.USERS_BLOCKED);
    }

    const existingInteraction = await this._connectionRepo.findExistingInteraction(trimmedSenderId, trimmedRecipientId);

    if (existingInteraction) {
      // Recipient consent invariant: auto-accept ONLY when recipient already has a PENDING request to sender.
      if (existingInteraction.requesterId === trimmedRecipientId && existingInteraction.isPending()) {
        existingInteraction.accept(trimmedSenderId);
        const updatedConnection = await this._connectionRepo.update(existingInteraction);
        if (priorityIntro) {
          await this._priorityIntroRepo.create(priorityIntro);
        }
        return ConnectionDtoMapper.toLumenConnectionRequestResultDto(updatedConnection, true);
      }

      throw new DomainException(ErrorCode.VALIDATION_FAILED, CONNECTION_ERROR_MESSAGES.INTERACTION_ALREADY_EXISTS);
    }

    const newConnection = ConnectionAggregate.create({
      requesterId: trimmedSenderId,
      recipientId: trimmedRecipientId,
    });
    const createdConnection = await this._connectionRepo.create(newConnection);
    if (priorityIntro) {
      await this._priorityIntroRepo.create(priorityIntro);
    }

    return ConnectionDtoMapper.toLumenConnectionRequestResultDto(createdConnection, false);
  }
}
