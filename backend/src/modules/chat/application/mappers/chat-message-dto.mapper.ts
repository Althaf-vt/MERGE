import { ChatMessage } from '../../domain/entities/chat-message.entity';
import { ChatMessagePage } from '../../domain/interfaces/chat-message.types';
import { ChatMessageResponseDto, PaginatedChatMessagesDto } from '../dtos/chat-message.dto';

export class ChatMessageDtoMapper {
  public static toResponseDto(message: ChatMessage): ChatMessageResponseDto {
    return {
      id: message.id ?? '',
      conversationId: message.conversationId,
      senderId: message.senderId,
      recipientId: message.recipientId,
      type: message.type,
      body: message.body,
      deliveryStatus: message.deliveryStatus,
      clientMessageId: message.clientMessageId,
      deliveredAt: message.deliveredAt,
      readAt: message.readAt,
      createdAt: message.createdAt,
    };
  }

  public static toResponseDtoList(messages: readonly ChatMessage[]): ChatMessageResponseDto[] {
    return messages.map((message) => ChatMessageDtoMapper.toResponseDto(message));
  }

  public static toPaginatedDto(result: ChatMessagePage<ChatMessage>): PaginatedChatMessagesDto {
    return {
      items: ChatMessageDtoMapper.toResponseDtoList(result.items),
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }
}
