import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  CONNECTIONS_FACADE,
  IConnectionsFacade,
} from '../../../connections/application/interfaces/connections-facade.interface';
import {
  IPublicProfileFacade,
  PUBLIC_PROFILE_FACADE,
} from '../../../users/application/interfaces/public-profile-facade.interface';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import { IChatParticipantEligibilityService } from '../interfaces/chat-participant-eligibility.service.interface';

@Injectable()
export class ChatParticipantEligibilityService implements IChatParticipantEligibilityService {
  constructor(
    @Inject(CONNECTIONS_FACADE) private readonly _connectionsFacade: IConnectionsFacade,
    @Inject(PUBLIC_PROFILE_FACADE) private readonly _publicProfileFacade: IPublicProfileFacade,
  ) {}

  async ensureUsersCanChat(userId: string, partnerId: string): Promise<void> {
    const [isMatched, isBlocked, isInteractable] = await Promise.all([
      this._connectionsFacade.areUsersMatched(userId, partnerId),
      this._publicProfileFacade.isBlockedBetween(userId, partnerId),
      this._publicProfileFacade.isProfileInteractable(partnerId),
    ]);

    if (!isMatched) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.USERS_NOT_MATCHED);
    }
    if (isBlocked) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.USERS_BLOCKED);
    }
    if (!isInteractable) {
      throw new DomainException(ErrorCode.USER_NOT_FOUND, CHAT_ERROR_MESSAGES.TARGET_USER_UNAVAILABLE);
    }
  }
}
