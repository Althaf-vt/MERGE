import { Inject, Injectable } from '@nestjs/common';
import { CallStatus } from '../../domain/enums/chat.enums';
import {
  CALL_SESSION_REPOSITORY,
  ICallSessionRepository,
} from '../../domain/interfaces/call-session-repository.interface';
import { CALL_LIFECYCLE_NOTIFIER, ICallLifecycleNotifier } from '../interfaces/call-realtime-notifier.interface';
import { IExpireRingingCallUseCase } from '../interfaces/chat-call.use-cases.interface';
import { CallSessionDtoMapper } from '../mappers/call-session-dto.mapper';

@Injectable()
export class ExpireRingingCallUseCase implements IExpireRingingCallUseCase {
  constructor(
    @Inject(CALL_SESSION_REPOSITORY) private readonly _callSessionRepo: ICallSessionRepository,
    @Inject(CALL_LIFECYCLE_NOTIFIER) private readonly _callNotifier: ICallLifecycleNotifier,
  ) {}

  async execute(callId: string): Promise<void> {
    const session = await this._callSessionRepo.findByCallId(callId);
    if (!session || !session.isRinging()) {
      return;
    }

    session.markMissed(new Date());

    const updated = await this._callSessionRepo.saveWithExpectedStatus(session, [CallStatus.RINGING]);
    if (!updated) {
      return;
    }

    const payload = CallSessionDtoMapper.toEndedPayload(updated);
    this._callNotifier.notifyCallEnded(updated.callerId, payload);
    this._callNotifier.notifyCallEnded(updated.calleeId, payload);
  }
}
