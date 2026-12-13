import { Inject, Injectable } from '@nestjs/common';
import { IMediaFacade, MEDIA_FACADE } from '../../../users/application/interfaces/media-facade.interface';
import {
  IPublicProfileFacade,
  PUBLIC_PROFILE_FACADE,
} from '../../../users/application/interfaces/public-profile-facade.interface';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import { ParticipantPairVO } from '../../domain/value-objects/participant-pair.vo';
import { ChatConversationPreviewDto } from '../dtos/chat-conversation.dto';
import { IEnsureDirectConversationUseCase } from '../interfaces/chat-conversation.use-cases.interface';
import {
  CHAT_PARTICIPANT_ELIGIBILITY_SERVICE,
  IChatParticipantEligibilityService,
} from '../interfaces/chat-participant-eligibility.service.interface';
import { ChatConversationDtoMapper } from '../mappers/chat-conversation-dto.mapper';

@Injectable()
export class EnsureDirectConversationUseCase implements IEnsureDirectConversationUseCase {
  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY)
    private readonly _conversationRepo: IChatConversationRepository,
    @Inject(CHAT_PARTICIPANT_ELIGIBILITY_SERVICE)
    private readonly _eligibilityService: IChatParticipantEligibilityService,
    @Inject(PUBLIC_PROFILE_FACADE)
    private readonly _publicProfileFacade: IPublicProfileFacade,
    @Inject(MEDIA_FACADE)
    private readonly _mediaFacade: IMediaFacade,
  ) {}

  async execute(userId: string, targetUserId: string): Promise<ChatConversationPreviewDto> {
    const pair = ParticipantPairVO.create({ userAId: userId, userBId: targetUserId });
    const normalizedTargetId = pair.getPartnerId(userId);

    await this._eligibilityService.ensureUsersCanChat(userId, normalizedTargetId);

    const conversation = await this._conversationRepo.findOrCreateDirect(pair);
    return ChatConversationDtoMapper.toHydratedPreviewDto(
      conversation,
      userId,
      this._publicProfileFacade,
      this._mediaFacade,
    );
  }
}
