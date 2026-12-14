import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { IMediaFacade } from '../../../users/application/interfaces/media-facade.interface';
import {
  IPublicProfileFacade,
  PublicProfileSummaryDto,
} from '../../../users/application/interfaces/public-profile-facade.interface';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import { CHAT_POLICY } from '../../domain/constants/chat.constants';
import { ChatConversation } from '../../domain/entities/chat-conversation.entity';
import { ChatConversationPage } from '../../domain/interfaces/chat-conversation.types';
import {
  ChatConversationPreviewDto,
  ChatUnreadCountDto,
  PaginatedChatConversationsDto,
} from '../dtos/chat-conversation.dto';
import { ReportChatContextConversationDto } from '../dtos/chat-report-context.dto';

export class ChatConversationDtoMapper {
  public static toPreviewDto(
    conversation: ChatConversation,
    currentUserId: string,
    partnerProfile: PublicProfileSummaryDto | null,
    presignedPhotoUrl: string | null,
    isBlocked = false,
    isOnline = false,
  ): ChatConversationPreviewDto {
    const partnerId = conversation.getPartnerId(currentUserId);

    return {
      id: conversation.id ?? '',
      status: conversation.status,
      requestInitiatorId: conversation.requestInitiatorId,
      requestRecipientId: conversation.requestRecipientId,
      isMuted: conversation.isMutedFor(currentUserId),
      isHidden: conversation.isHiddenFor(currentUserId),
      isBlocked,
      partner: {
        id: partnerId,
        displayName: partnerProfile?.displayName ?? CHAT_POLICY.UNKNOWN_PARTNER_DISPLAY_NAME,
        profilePhotoUrl: presignedPhotoUrl,
        isInteractable: partnerProfile?.isInteractable ?? false,
        isOnline,
      },
      lastMessageId: conversation.lastMessageId,
      lastMessagePreview: conversation.lastMessagePreview,
      lastMessageType: conversation.lastMessageType,
      lastMessageSenderId: conversation.lastMessageSenderId,
      lastMessageDeliveryStatus: conversation.lastMessageDeliveryStatus,
      lastMessageAt: conversation.lastMessageAt,
      unreadCount: conversation.getUnreadCountFor(currentUserId),
      updatedAt: conversation.updatedAt,
    };
  }

  public static async toHydratedPreviewDto(
    conversation: ChatConversation,
    currentUserId: string,
    publicProfileFacade: IPublicProfileFacade,
    mediaFacade: IMediaFacade,
    blockedUserIds?: ReadonlySet<string>,
    onlineUserIds?: ReadonlySet<string>,
  ): Promise<ChatConversationPreviewDto> {
    const items = await ChatConversationDtoMapper.toHydratedPreviewDtoList(
      [conversation],
      currentUserId,
      publicProfileFacade,
      mediaFacade,
      blockedUserIds,
      onlineUserIds,
    );
    return items[0];
  }

  public static async toHydratedPreviewDtoList(
    conversations: ChatConversation[],
    currentUserId: string,
    publicProfileFacade: IPublicProfileFacade,
    mediaFacade: IMediaFacade,
    blockedUserIds?: ReadonlySet<string>,
    onlineUserIds?: ReadonlySet<string>,
  ): Promise<ChatConversationPreviewDto[]> {
    if (!conversations.length) return [];

    const partnerIds = Array.from(
      new Set(conversations.map((conversation) => conversation.getPartnerId(currentUserId))),
    );
    const profilesMap = await publicProfileFacade.getPublicProfiles(partnerIds);

    const photoUrlsByPartner = new Map<string, string | null>();
    await Promise.all(
      partnerIds.map(async (partnerId) => {
        const rawPhotoUrl = profilesMap.get(partnerId)?.profilePhotoUrl ?? null;
        if (!rawPhotoUrl) {
          photoUrlsByPartner.set(partnerId, null);
          return;
        }
        const presigned = (await mediaFacade.getPresignedMediaUrl(rawPhotoUrl)) || rawPhotoUrl;
        photoUrlsByPartner.set(partnerId, presigned);
      }),
    );

    return conversations.map((conversation) => {
      const partnerId = conversation.getPartnerId(currentUserId);
      return ChatConversationDtoMapper.toPreviewDto(
        conversation,
        currentUserId,
        profilesMap.get(partnerId) ?? null,
        photoUrlsByPartner.get(partnerId) ?? null,
        blockedUserIds?.has(partnerId) ?? false,
        onlineUserIds?.has(partnerId) ?? false,
      );
    });
  }

  public static async toPaginatedDto(
    result: ChatConversationPage<ChatConversation>,
    currentUserId: string,
    publicProfileFacade: IPublicProfileFacade,
    mediaFacade: IMediaFacade,
    blockedUserIds?: ReadonlySet<string>,
    onlineUserIds?: ReadonlySet<string>,
  ): Promise<PaginatedChatConversationsDto> {
    const items = await ChatConversationDtoMapper.toHydratedPreviewDtoList(
      result.items,
      currentUserId,
      publicProfileFacade,
      mediaFacade,
      blockedUserIds,
      onlineUserIds,
    );

    return {
      items,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  public static toUnreadCountDto(totalUnreadCount: number): ChatUnreadCountDto {
    return { totalUnreadCount };
  }

  public static toReportContextConversationDto(conversation: ChatConversation): ReportChatContextConversationDto {
    const snapshot = conversation.toJSON();
    if (!snapshot.id) {
      throw new DomainException(ErrorCode.INTERNAL_SERVER_ERROR, CHAT_ERROR_MESSAGES.CONVERSATION_ID_REQUIRED);
    }

    return {
      conversationId: snapshot.id,
      participantIds: snapshot.participantIds,
      status: snapshot.status,
      lastMessageAt: snapshot.lastMessageAt,
    };
  }
}
