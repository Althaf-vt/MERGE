import { ChatMessage } from '../../domain/entities/chat-message.entity';
import { MessageType } from '../../domain/enums/chat.enums';
import { ChatMessagePage } from '../../domain/interfaces/chat-message.types';
import {
  ChatMediaPresignResponseDto,
  ChatMessageResponseDto,
  PaginatedChatMessagesDto,
} from '../dtos/chat-message.dto';
import { IChatMediaStorageService } from '../interfaces/chat-media-storage.interface';

export class ChatMessageDtoMapper {
  public static toResponseDto(message: ChatMessage, presignedMediaUrl: string | null = null): ChatMessageResponseDto {
    return {
      id: message.id ?? '',
      conversationId: message.conversationId,
      senderId: message.senderId,
      recipientId: message.recipientId,
      type: message.type,
      body: message.body,
      deliveryStatus: message.deliveryStatus,
      clientMessageId: message.clientMessageId,
      mediaUrl: presignedMediaUrl,
      mediaMimeType: message.mediaMimeType,
      mediaSizeBytes: message.mediaSizeBytes,
      isViewOnce: message.isViewOnce,
      viewOnceConsumedAt: message.viewOnceConsumedAt,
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

  public static async toHydratedResponseDto(
    message: ChatMessage,
    mediaStorage: IChatMediaStorageService,
  ): Promise<ChatMessageResponseDto> {
    if (message.type !== MessageType.IMAGE || message.isViewOnce || !message.mediaKey) {
      return ChatMessageDtoMapper.toResponseDto(message, null);
    }
    const mediaUrl = await mediaStorage.presignChatImage(message.mediaKey);
    return ChatMessageDtoMapper.toResponseDto(message, mediaUrl);
  }

  public static async toHydratedResponseDtoList(
    messages: readonly ChatMessage[],
    mediaStorage: IChatMediaStorageService,
  ): Promise<ChatMessageResponseDto[]> {
    return Promise.all(messages.map((message) => ChatMessageDtoMapper.toHydratedResponseDto(message, mediaStorage)));
  }

  public static async toHydratedPaginatedDto(
    result: ChatMessagePage<ChatMessage>,
    mediaStorage: IChatMediaStorageService,
  ): Promise<PaginatedChatMessagesDto> {
    const items = await ChatMessageDtoMapper.toHydratedResponseDtoList(result.items, mediaStorage);
    return {
      items,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  public static toMediaPresignDto(
    messageId: string,
    mediaUrl: string,
    isViewOnce: boolean,
    consumedAt: Date | null,
    expiresInSeconds: number,
  ): ChatMediaPresignResponseDto {
    return {
      messageId,
      mediaUrl,
      isViewOnce,
      consumedAt,
      expiresInSeconds,
    };
  }
}
