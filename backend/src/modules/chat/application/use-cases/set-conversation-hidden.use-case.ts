import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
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
import { ChatConversationPreviewDto } from '../dtos/chat-conversation.dto';
import { ISetConversationHiddenUseCase } from '../interfaces/chat-conversation.use-cases.interface';
import { CHAT_REALTIME_NOTIFIER, IChatRealtimeNotifier } from '../interfaces/chat-realtime-notifier.interface';
import { ChatConversationDtoMapper } from '../mappers/chat-conversation-dto.mapper';

@Injectable()
export class SetConversationHiddenUseCase implements ISetConversationHiddenUseCase {
  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY) private readonly _conversationRepo: IChatConversationRepository,
    @Inject(PUBLIC_PROFILE_FACADE) private readonly _publicProfileFacade: IPublicProfileFacade,
    @Inject(MEDIA_FACADE) private readonly _mediaFacade: IMediaFacade,
    @Inject(CHAT_REALTIME_NOTIFIER) private readonly _realtimeNotifier: IChatRealtimeNotifier,
  ) {}

  async execute(userId: string, conversationId: string, isHidden: boolean): Promise<ChatConversationPreviewDto> {
    const conversation = await this._conversationRepo.findById(conversationId);
    if (!conversation) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, CHAT_ERROR_MESSAGES.CONVERSATION_NOT_FOUND);
    }

    const now = new Date();
    if (isHidden) {
      conversation.hideForUser(userId, now);
    } else {
      conversation.unhideForUser(userId, now);
    }

    const updated = await this._conversationRepo.setParticipantHidden(conversationId, userId, isHidden, now);
    if (!updated) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, CHAT_ERROR_MESSAGES.CONVERSATION_NOT_FOUND);
    }

    this._realtimeNotifier.notifyConversationUpdated(userId, {
      conversationId: updated.id ?? conversationId,
      status: updated.status,
      updatedAt: updated.updatedAt,
    });

    return ChatConversationDtoMapper.toHydratedPreviewDto(
      updated,
      userId,
      this._publicProfileFacade,
      this._mediaFacade,
    );
  }
}
