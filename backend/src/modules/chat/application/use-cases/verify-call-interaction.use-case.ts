import { Inject, Injectable } from '@nestjs/common';
import {
  CALL_INTERACTION_QUERY_REPOSITORY,
  ICallInteractionQueryRepository,
} from '../../domain/interfaces/call-session-repository.interface';
import { IVerifyCallInteractionUseCase } from '../interfaces/chat-report-context.use-cases.interface';

@Injectable()
export class VerifyCallInteractionUseCase implements IVerifyCallInteractionUseCase {
  constructor(
    @Inject(CALL_INTERACTION_QUERY_REPOSITORY)
    private readonly _callInteractionRepo: ICallInteractionQueryRepository,
  ) {}

  async execute(userAId: string, userBId: string, callId: string): Promise<boolean> {
    const trimmedA = userAId.trim();
    const trimmedB = userBId.trim();
    const trimmedCallId = callId.trim();
    if (!trimmedA || !trimmedB || !trimmedCallId || trimmedA === trimmedB) {
      return false;
    }

    return this._callInteractionRepo.hasInteractionBetweenUsers(trimmedA, trimmedB, trimmedCallId);
  }
}
