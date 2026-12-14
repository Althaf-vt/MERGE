import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import {
  CALL_SESSION_REPOSITORY,
  ICallSessionRepository,
} from '../../domain/interfaces/call-session-repository.interface';
import { ICallSignalPeerResolver } from '../interfaces/call-signal-peer-resolver.interface';

@Injectable()
export class CallSignalPeerResolverService implements ICallSignalPeerResolver {
  constructor(@Inject(CALL_SESSION_REPOSITORY) private readonly _callSessionRepo: ICallSessionRepository) {}

  async resolvePeerId(callId: string, senderId: string): Promise<string> {
    const session = await this._callSessionRepo.findByCallId(callId);
    if (!session) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, CHAT_ERROR_MESSAGES.CALL_NOT_FOUND);
    }

    return session.resolveSignalablePeer(senderId);
  }
}
