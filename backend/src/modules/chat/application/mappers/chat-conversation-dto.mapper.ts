import { IMediaFacade } from '../../../users/application/interfaces/media-facade.interface';
import {
  IPublicProfileFacade,
  PublicProfileSummaryDto,
} from '../../../users/application/interfaces/public-profile-facade.interface';
import { CHAT_POLICY } from '../../domain/constants/chat.constants';
import { ChatConversation } from '../../domain/entities/chat-conversation.entity';
import { ChatConversationPage } from '../../domain/interfaces/chat-conversation.types';
import {
  ChatConversationPreviewDto,
  ChatUnreadCountDto,
  PaginatedChatConversationsDto,
} from '../dtos/chat-conversation.dto';

export class ChatConversationDtoMapper {
  public static toPreviewDto(
    conversation: ChatConversation,
    currentUserId: string,
    partnerProfile: PublicProfileSummaryDto | null,
    presignedPhotoUrl: string | null,
  ): ChatConversationPreviewDto {
    const partnerId = conversation.getPartnerId(currentUserId);

    return {
      id: conversation.id ?? '',
      status: conversation.status,
      partner: {
        id: partnerId,
        displayName: partnerProfile?.displayName ?? CHAT_POLICY.UNKNOWN_PARTNER_DISPLAY_NAME,
        profilePhotoUrl: presignedPhotoUrl,
        isInteractable: partnerProfile?.isInteractable ?? false,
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
  ): Promise<ChatConversationPreviewDto> {
    const items = await ChatConversationDtoMapper.toHydratedPreviewDtoList(
      [conversation],
      currentUserId,
      publicProfileFacade,
      mediaFacade,
    );
    return items[0];
  }

  public static async toHydratedPreviewDtoList(
    conversations: ChatConversation[],
    currentUserId: string,
    publicProfileFacade: IPublicProfileFacade,
    mediaFacade: IMediaFacade,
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
      );
    });
  }

  public static async toPaginatedDto(
    result: ChatConversationPage<ChatConversation>,
    currentUserId: string,
    publicProfileFacade: IPublicProfileFacade,
    mediaFacade: IMediaFacade,
  ): Promise<PaginatedChatConversationsDto> {
    const items = await ChatConversationDtoMapper.toHydratedPreviewDtoList(
      result.items,
      currentUserId,
      publicProfileFacade,
      mediaFacade,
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
}
