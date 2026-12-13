import { Inject, Injectable } from '@nestjs/common';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import { ChatUnreadCountDto } from '../dtos/chat-conversation.dto';
import { IGetUnreadCountUseCase } from '../interfaces/chat-conversation.use-cases.interface';
import { ChatConversationDtoMapper } from '../mappers/chat-conversation-dto.mapper';

@Injectable()
export class GetUnreadCountUseCase implements IGetUnreadCountUseCase {
  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY)
    private readonly _conversationRepo: IChatConversationRepository,
  ) {}

  async execute(userId: string): Promise<ChatUnreadCountDto> {
    const total = await this._conversationRepo.sumUnreadCountsForUser(userId);
    return ChatConversationDtoMapper.toUnreadCountDto(total);
  }
}
