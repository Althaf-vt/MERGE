import { Inject, Injectable, Logger } from '@nestjs/common';
import { IUserRepository, USER_REPOSITORY } from '../../domain/interfaces/user-repository.interface';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import {
  DOMAIN_EVENT_PUBLISHER,
  IDomainEventPublisher,
} from '../../../../shared/domain/events/domain-event-publisher.interface';
import {
  CastingDirectorCompletedDomainEvent,
  LUMEN_PREREQ_EVENTS,
} from '../../../../shared/domain/events/lumen-prereq-events.contract';
import { USER_ERROR_MESSAGES } from '../../domain/constants/user-error-messages.constant';
import { IMarkCastingCompleteUseCase } from '../interfaces/mark-casting-complete.use-case.interface';

@Injectable()
export class MarkCastingCompleteUseCase implements IMarkCastingCompleteUseCase {
  private readonly _logger = new Logger(MarkCastingCompleteUseCase.name);

  constructor(
    @Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository,
    @Inject(DOMAIN_EVENT_PUBLISHER) private readonly _eventPublisher: IDomainEventPublisher,
  ) {}

  async execute(userId: string, personalityVector: number[]): Promise<void> {
    const user = await this._userRepository.findById(userId);
    if (!user) throw new DomainException(ErrorCode.USER_NOT_FOUND, USER_ERROR_MESSAGES.USER_NOT_FOUND);

    const wasAlreadyCompleted = user.castingDirectorCompleted;
    user.completeCastingDirector(personalityVector);
    await this._userRepository.update(user);

    if (wasAlreadyCompleted) {
      return;
    }

    const resolvedUserId = user.id ?? userId;
    const event: CastingDirectorCompletedDomainEvent = {
      eventName: LUMEN_PREREQ_EVENTS.CASTING_DIRECTOR_COMPLETED,
      occuredOn: new Date(),
      userId: resolvedUserId,
    };

    try {
      await this._eventPublisher.publish(event);
    } catch (error: unknown) {
      this._logger.warn(
        USER_ERROR_MESSAGES.CASTING_DIRECTOR_EVENT_PUBLISH_FAILED(resolvedUserId),
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
