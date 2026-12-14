import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import {
  CALL_SESSION_REPOSITORY,
  ICallSessionRepository,
} from '../../domain/interfaces/call-session-repository.interface';
import { CallActionDto, CallSessionResponseDto } from '../dtos/chat-call.dto';
import { CALL_LIFECYCLE_NOTIFIER, ICallLifecycleNotifier } from '../interfaces/call-realtime-notifier.interface';
import { CALL_RING_TIMER_SERVICE, ICallRingTimerService } from '../interfaces/call-ring-timer.service.interface';
import { IEndCallUseCase } from '../interfaces/chat-call.use-cases.interface';
import { CallSessionDtoMapper } from '../mappers/call-session-dto.mapper';

@Injectable()
export class EndCallUseCase implements IEndCallUseCase {
  constructor(
    @Inject(CALL_SESSION_REPOSITORY) private readonly _callSessionRepo: ICallSessionRepository,
    @Inject(CALL_RING_TIMER_SERVICE) private readonly _ringTimerService: ICallRingTimerService,
    @Inject(CALL_LIFECYCLE_NOTIFIER) private readonly _callNotifier: ICallLifecycleNotifier,
  ) {}

  async execute(actorUserId: string, dto: CallActionDto): Promise<CallSessionResponseDto> {
    const session = await this._callSessionRepo.findByCallId(dto.callId);
    if (!session) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, CHAT_ERROR_MESSAGES.CALL_NOT_FOUND);
    }

    const previousStatus = session.status;
    session.terminate(actorUserId, new Date());

    const updated = await this._callSessionRepo.saveWithExpectedStatus(session, [previousStatus]);
    if (!updated) {
      throw new DomainException(ErrorCode.CONFLICT, CHAT_ERROR_MESSAGES.CALL_STATE_CONFLICT);
    }

    this._ringTimerService.cancel(updated.callId);

    const payload = CallSessionDtoMapper.toEndedPayload(updated);
    this._callNotifier.notifyCallEnded(updated.callerId, payload);
    this._callNotifier.notifyCallEnded(updated.calleeId, payload);

    return CallSessionDtoMapper.toResponseDto(updated);
  }
}
