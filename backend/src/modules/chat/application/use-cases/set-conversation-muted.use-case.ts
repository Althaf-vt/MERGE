import { Inject, Injectable } from '@nestjs/common';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import { ChatConversationPreviewDto } from '../dtos/chat-conversation.dto';
import { ISetConversationMutedUseCase } from '../interfaces/chat-conversation.use-cases.interface';
import {
  CONVERSATION_PREFERENCE_SERVICE,
  IConversationPreferenceService,
} from '../interfaces/conversation-preference.service.interface';

@Injectable()
export class SetConversationMutedUseCase implements ISetConversationMutedUseCase {
  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY) private readonly _conversationRepo: IChatConversationRepository,
    @Inject(CONVERSATION_PREFERENCE_SERVICE) private readonly _preferenceService: IConversationPreferenceService,
  ) {}

  async execute(userId: string, conversationId: string, isMuted: boolean): Promise<ChatConversationPreviewDto> {
    return this._preferenceService.updatePreference(
      userId,
      conversationId,
      (conversation, now) => {
        if (isMuted) {
          conversation.muteForUser(userId, now);
        } else {
          conversation.unmuteForUser(userId, now);
        }
      },
      (now) => this._conversationRepo.setParticipantMuted(conversationId, userId, isMuted, now),
    );
  }
}
