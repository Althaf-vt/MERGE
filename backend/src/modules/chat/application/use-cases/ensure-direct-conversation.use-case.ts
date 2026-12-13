import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  CONNECTIONS_FACADE,
  IConnectionsFacade,
} from '../../../connections/application/interfaces/connections-facade.interface';
import { IMediaFacade, MEDIA_FACADE } from '../../../users/application/interfaces/media-facade.interface';
import {
  IPublicProfileFacade,
  PUBLIC_PROFILE_FACADE,
} from '../../../users/application/interfaces/public-profile-facade.interface';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import { ParticipantPairVO } from '../../domain/value-objects/participant-pair.vo';
import { ChatConversationPreviewDto } from '../dtos/chat-conversation.dto';
import { IEnsureDirectConversationUseCase } from '../interfaces/chat-conversation.use-cases.interface';
import { ChatConversationDtoMapper } from '../mappers/chat-conversation-dto.mapper';

@Injectable()
export class EnsureDirectConversationUseCase implements IEnsureDirectConversationUseCase {
  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY)
    private readonly _conversationRepo: IChatConversationRepository,
    @Inject(CONNECTIONS_FACADE)
    private readonly _connectionsFacade: IConnectionsFacade,
    @Inject(PUBLIC_PROFILE_FACADE)
    private readonly _publicProfileFacade: IPublicProfileFacade,
    @Inject(MEDIA_FACADE)
    private readonly _mediaFacade: IMediaFacade,
  ) {}

  async execute(userId: string, targetUserId: string): Promise<ChatConversationPreviewDto> {
    const pair = ParticipantPairVO.create({ userAId: userId, userBId: targetUserId });
    const normalizedTargetId = pair.getPartnerId(userId);

    const [isMatched, isBlocked, isInteractable] = await Promise.all([
      this._connectionsFacade.areUsersMatched(userId, normalizedTargetId),
      this._publicProfileFacade.isBlockedBetween(userId, normalizedTargetId),
      this._publicProfileFacade.isProfileInteractable(normalizedTargetId),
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

    const conversation = await this._conversationRepo.findOrCreateDirect(pair);
    return ChatConversationDtoMapper.toHydratedPreviewDto(
      conversation,
      userId,
      this._publicProfileFacade,
      this._mediaFacade,
    );
  }
}
