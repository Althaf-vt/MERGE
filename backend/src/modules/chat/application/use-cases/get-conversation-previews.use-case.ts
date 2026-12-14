import { Inject, Injectable, Optional } from '@nestjs/common';
import { IMediaFacade, MEDIA_FACADE } from '../../../users/application/interfaces/media-facade.interface';
import {
  IPublicProfileFacade,
  PUBLIC_PROFILE_FACADE,
} from '../../../users/application/interfaces/public-profile-facade.interface';
import { CHAT_POLICY } from '../../domain/constants/chat.constants';
import { ChatInboxTab } from '../../domain/enums/chat.enums';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import { GetConversationsQueryDto, PaginatedChatConversationsDto } from '../dtos/chat-conversation.dto';
import { IGetConversationPreviewsUseCase } from '../interfaces/chat-conversation.use-cases.interface';
import { CHAT_PRESENCE_SERVICE, IChatPresenceService } from '../interfaces/chat-presence.service.interface';
import { ChatConversationDtoMapper } from '../mappers/chat-conversation-dto.mapper';

@Injectable()
export class GetConversationPreviewsUseCase implements IGetConversationPreviewsUseCase {
  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY)
    private readonly _conversationRepo: IChatConversationRepository,
    @Inject(PUBLIC_PROFILE_FACADE)
    private readonly _publicProfileFacade: IPublicProfileFacade,
    @Inject(MEDIA_FACADE)
    private readonly _mediaFacade: IMediaFacade,
    @Optional()
    @Inject(CHAT_PRESENCE_SERVICE)
    private readonly _presenceService?: IChatPresenceService,
  ) {}

  async execute(userId: string, query: GetConversationsQueryDto): Promise<PaginatedChatConversationsDto> {
    const page = query.page ?? CHAT_POLICY.DEFAULT_PAGE;
    const limit = Math.min(query.limit ?? CHAT_POLICY.DEFAULT_CONVERSATIONS_LIMIT, CHAT_POLICY.MAX_CONVERSATIONS_LIMIT);

    const [result, blockedUserIds] = await Promise.all([
      this._conversationRepo.findUserConversationsPaginated({
        userId,
        tab: query.tab ?? ChatInboxTab.ACTIVE,
        page,
        limit,
      }),
      this._publicProfileFacade.getBlockedUserIds(userId),
    ]);

    const onlineUserIds = new Set<string>();
    if (this._presenceService && result.items.length > 0) {
      const partnerIds = Array.from(new Set(result.items.map((conversation) => conversation.getPartnerId(userId))));
      const statuses = await Promise.all(
        partnerIds.map(async (partnerId) => ({
          partnerId,
          isOnline: await this._presenceService!.isUserOnline(partnerId),
        })),
      );
      for (const entry of statuses) {
        if (entry.isOnline) {
          onlineUserIds.add(entry.partnerId);
        }
      }
    }

    return ChatConversationDtoMapper.toPaginatedDto(
      result,
      userId,
      this._publicProfileFacade,
      this._mediaFacade,
      new Set(blockedUserIds),
      onlineUserIds,
    );
  }
}
