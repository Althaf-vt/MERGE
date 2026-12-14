import { Inject, Injectable } from '@nestjs/common';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import { ParticipantPairVO } from '../../domain/value-objects/participant-pair.vo';
import { IVerifyChatInteractionUseCase } from '../interfaces/chat-report-context.use-cases.interface';

@Injectable()
export class VerifyChatInteractionUseCase implements IVerifyChatInteractionUseCase {
  constructor(@Inject(CHAT_CONVERSATION_REPOSITORY) private readonly _conversationRepo: IChatConversationRepository) {}

  async execute(userAId: string, userBId: string, conversationId?: string): Promise<boolean> {
    const trimmedA = userAId.trim();
    const trimmedB = userBId.trim();
    if (!trimmedA || !trimmedB || trimmedA === trimmedB) {
      return false;
    }

    if (conversationId?.trim()) {
      const conversation = await this._conversationRepo.findById(conversationId.trim());
      return Boolean(conversation && conversation.isParticipant(trimmedA) && conversation.isParticipant(trimmedB));
    }

    const pair = ParticipantPairVO.create({ userAId: trimmedA, userBId: trimmedB });
    const conversation = await this._conversationRepo.findByParticipantPair(pair);
    return conversation !== null;
  }
}
