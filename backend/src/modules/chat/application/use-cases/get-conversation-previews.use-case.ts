import { Inject, Injectable } from '@nestjs/common';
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

    return ChatConversationDtoMapper.toPaginatedDto(
      result,
      userId,
      this._publicProfileFacade,
      this._mediaFacade,
      new Set(blockedUserIds),
    );
  }
}
