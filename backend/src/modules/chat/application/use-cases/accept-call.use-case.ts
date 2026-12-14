import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import { CallStatus } from '../../domain/enums/chat.enums';
import {
  CALL_SESSION_REPOSITORY,
  ICallSessionRepository,
} from '../../domain/interfaces/call-session-repository.interface';
import { CallActionDto, CallSessionResponseDto } from '../dtos/chat-call.dto';
import { CALL_LIFECYCLE_NOTIFIER, ICallLifecycleNotifier } from '../interfaces/call-realtime-notifier.interface';
import { CALL_RING_TIMER_SERVICE, ICallRingTimerService } from '../interfaces/call-ring-timer.service.interface';
import {
  GET_ICE_SERVERS_USE_CASE,
  IAcceptCallUseCase,
  IGetIceServersUseCase,
} from '../interfaces/chat-call.use-cases.interface';
import { CallSessionDtoMapper } from '../mappers/call-session-dto.mapper';

@Injectable()
export class AcceptCallUseCase implements IAcceptCallUseCase {
  constructor(
    @Inject(CALL_SESSION_REPOSITORY) private readonly _callSessionRepo: ICallSessionRepository,
    @Inject(GET_ICE_SERVERS_USE_CASE) private readonly _getIceServersUseCase: IGetIceServersUseCase,
    @Inject(CALL_RING_TIMER_SERVICE) private readonly _ringTimerService: ICallRingTimerService,
    @Inject(CALL_LIFECYCLE_NOTIFIER) private readonly _callNotifier: ICallLifecycleNotifier,
  ) {}

  async execute(calleeId: string, dto: CallActionDto): Promise<CallSessionResponseDto> {
    const session = await this._callSessionRepo.findByCallId(dto.callId);
    if (!session) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, CHAT_ERROR_MESSAGES.CALL_NOT_FOUND);
    }

    const previousStatus = session.status;
    const now = new Date();
    session.accept(calleeId, now);

    const updated = await this._callSessionRepo.saveWithExpectedStatus(session, [CallStatus.RINGING]);
    if (!updated) {
      throw new DomainException(
        ErrorCode.CONFLICT,
        CHAT_ERROR_MESSAGES.CALL_INVALID_TRANSITION(previousStatus, CallStatus.ACTIVE),
      );
    }

    this._ringTimerService.cancel(updated.callId);

    this._callNotifier.notifyCallAccepted(
      updated.callerId,
      CallSessionDtoMapper.toAcceptedPayload(updated, this._getIceServersUseCase.execute(), now),
    );

    return CallSessionDtoMapper.toResponseDto(updated);
  }
}
