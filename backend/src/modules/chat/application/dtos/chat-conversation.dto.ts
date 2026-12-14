import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from 'class-validator';
import { CHAT_POLICY } from '../../domain/constants/chat.constants';
import { ChatInboxTab, ConversationStatus, MessageDeliveryStatus, MessageType } from '../../domain/enums/chat.enums';

export class EnsureDirectConversationDto {
  @IsString()
  @IsNotEmpty()
  targetUserId: string;
}

export class GetConversationsQueryDto {
  @IsOptional()
  @IsEnum(ChatInboxTab)
  tab?: ChatInboxTab = ChatInboxTab.ACTIVE;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(CHAT_POLICY.DEFAULT_PAGE)
  page?: number = CHAT_POLICY.DEFAULT_PAGE;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(CHAT_POLICY.MIN_LIMIT)
  @Max(CHAT_POLICY.MAX_CONVERSATIONS_LIMIT)
  limit?: number = CHAT_POLICY.DEFAULT_CONVERSATIONS_LIMIT;
}

export class BlockChatParticipantDto {
  @IsOptional()
  @IsString()
  reason?: string;
}

export interface ChatPartnerPreviewDto {
  id: string;
  displayName: string;
  profilePhotoUrl: string | null;
  isInteractable: boolean;
  isOnline: boolean;
}

export interface ChatConversationPreviewDto {
  id: string;
  status: ConversationStatus;
  requestInitiatorId: string | null;
  requestRecipientId: string | null;
  isMuted: boolean;
  isHidden: boolean;
  isBlocked: boolean;
  partner: ChatPartnerPreviewDto;
  lastMessageId: string | null;
  lastMessagePreview: string | null;
  lastMessageType: MessageType | null;
  lastMessageSenderId: string | null;
  lastMessageDeliveryStatus: MessageDeliveryStatus | null;
  lastMessageAt: Date | null;
  unreadCount: number;
  updatedAt: Date;
}

export interface PaginatedChatConversationsDto {
  items: ChatConversationPreviewDto[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ChatUnreadCountDto {
  totalUnreadCount: number;
}
