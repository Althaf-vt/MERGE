import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { IMediaFacade, MEDIA_FACADE } from '../../../users/application/interfaces/media-facade.interface';
import {
  IPublicProfileFacade,
  PUBLIC_PROFILE_FACADE,
} from '../../../users/application/interfaces/public-profile-facade.interface';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import { ChatConversation } from '../../domain/entities/chat-conversation.entity';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import { ChatConversationPreviewDto } from '../dtos/chat-conversation.dto';
import { CHAT_REALTIME_NOTIFIER, IChatRealtimeNotifier } from '../interfaces/chat-realtime-notifier.interface';
import { IConversationPreferenceService } from '../interfaces/conversation-preference.service.interface';
import { ChatConversationDtoMapper } from '../mappers/chat-conversation-dto.mapper';

@Injectable()
export class ConversationPreferenceService implements IConversationPreferenceService {
  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY) private readonly _conversationRepo: IChatConversationRepository,
    @Inject(PUBLIC_PROFILE_FACADE) private readonly _publicProfileFacade: IPublicProfileFacade,
    @Inject(MEDIA_FACADE) private readonly _mediaFacade: IMediaFacade,
    @Inject(CHAT_REALTIME_NOTIFIER) private readonly _realtimeNotifier: IChatRealtimeNotifier,
  ) {}

  async updatePreference(
    userId: string,
    conversationId: string,
    applyDomainMutation: (conversation: ChatConversation, now: Date) => void,
    persistMutation: (now: Date) => Promise<ChatConversation | null>,
  ): Promise<ChatConversationPreviewDto> {
    const conversation = await this._conversationRepo.findById(conversationId);
    if (!conversation) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, CHAT_ERROR_MESSAGES.CONVERSATION_NOT_FOUND);
    }

    const now = new Date();
    applyDomainMutation(conversation, now);

    const updated = await persistMutation(now);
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
