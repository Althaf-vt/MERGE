import { Type } from 'class-transformer';
import { IsArray, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { CHAT_POLICY } from '../../domain/constants/chat.constants';
import { MessageDeliveryStatus, MessageType } from '../../domain/enums/chat.enums';

export class GetConversationMessagesQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(CHAT_POLICY.DEFAULT_PAGE)
  page?: number = CHAT_POLICY.DEFAULT_PAGE;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(CHAT_POLICY.MIN_LIMIT)
  @Max(CHAT_POLICY.MAX_MESSAGES_LIMIT)
  limit?: number = CHAT_POLICY.DEFAULT_MESSAGES_LIMIT;
}

export class SendChatMessageDto {
  @IsString()
  @IsNotEmpty()
  conversationId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(CHAT_POLICY.MAX_MESSAGE_LENGTH)
  body: string;

  @IsOptional()
  @IsString()
  @MaxLength(CHAT_POLICY.CLIENT_MESSAGE_ID_MAX_LENGTH)
  clientMessageId?: string;
}

export class AckMessagesDeliveredDto {
  @IsArray()
  @IsString({ each: true })
  messageIds: string[];
}

export class MarkConversationReadDto {
  @IsString()
  @IsNotEmpty()
  conversationId: string;
}

export interface ChatMessageResponseDto {
  id: string;
  conversationId: string;
  senderId: string;
  recipientId: string;
  type: MessageType;
  body: string;
  deliveryStatus: MessageDeliveryStatus;
  clientMessageId: string | null;
  deliveredAt: Date | null;
  readAt: Date | null;
  createdAt: Date;
}

export interface PaginatedChatMessagesDto {
  items: ChatMessageResponseDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
