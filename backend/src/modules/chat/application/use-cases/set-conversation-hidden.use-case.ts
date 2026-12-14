import { Inject, Injectable } from '@nestjs/common';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import { ChatConversationPreviewDto } from '../dtos/chat-conversation.dto';
import { ISetConversationHiddenUseCase } from '../interfaces/chat-conversation.use-cases.interface';
import {
  CONVERSATION_PREFERENCE_SERVICE,
  IConversationPreferenceService,
} from '../interfaces/conversation-preference.service.interface';

@Injectable()
export class SetConversationHiddenUseCase implements ISetConversationHiddenUseCase {
  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY) private readonly _conversationRepo: IChatConversationRepository,
    @Inject(CONVERSATION_PREFERENCE_SERVICE) private readonly _preferenceService: IConversationPreferenceService,
  ) {}

  async execute(userId: string, conversationId: string, isHidden: boolean): Promise<ChatConversationPreviewDto> {
    return this._preferenceService.updatePreference(
      userId,
      conversationId,
      (conversation, now) => {
        if (isHidden) {
          conversation.hideForUser(userId, now);
        } else {
          conversation.unhideForUser(userId, now);
        }
      },
      (now) => this._conversationRepo.setParticipantHidden(conversationId, userId, isHidden, now),
    );
  }
}
