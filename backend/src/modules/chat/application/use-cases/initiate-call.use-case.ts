import { Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  IPublicProfileFacade,
  PUBLIC_PROFILE_FACADE,
} from '../../../users/application/interfaces/public-profile-facade.interface';
import { CALL_POLICY } from '../../domain/constants/chat.constants';
import { CHAT_ERROR_MESSAGES } from '../../domain/constants/chat-error-messages.constant';
import { CallSession } from '../../domain/entities/call-session.entity';
import {
  CALL_SESSION_REPOSITORY,
  ICallSessionRepository,
} from '../../domain/interfaces/call-session-repository.interface';
import {
  CHAT_CONVERSATION_REPOSITORY,
  IChatConversationRepository,
} from '../../domain/interfaces/chat-conversation-repository.interface';
import { CallSessionResponseDto, InitiateCallDto } from '../dtos/chat-call.dto';
import { CALL_LIFECYCLE_NOTIFIER, ICallLifecycleNotifier } from '../interfaces/call-realtime-notifier.interface';
import { CALL_RING_TIMER_SERVICE, ICallRingTimerService } from '../interfaces/call-ring-timer.service.interface';
import { CALL_WEBRTC_CONFIG, CallWebRtcConfig } from '../interfaces/call-webrtc-config.interface';
import {
  EXPIRE_RINGING_CALL_USE_CASE,
  GET_ICE_SERVERS_USE_CASE,
  IExpireRingingCallUseCase,
  IGetIceServersUseCase,
  IInitiateCallUseCase,
} from '../interfaces/chat-call.use-cases.interface';
import {
  CHAT_PARTICIPANT_ELIGIBILITY_SERVICE,
  IChatParticipantEligibilityService,
} from '../interfaces/chat-participant-eligibility.service.interface';
import { CallCallerSummaryMapper } from '../mappers/call-caller-summary.mapper';
import { CallSessionDtoMapper } from '../mappers/call-session-dto.mapper';

@Injectable()
export class InitiateCallUseCase implements IInitiateCallUseCase {
  constructor(
    @Inject(CHAT_CONVERSATION_REPOSITORY) private readonly _conversationRepo: IChatConversationRepository,
    @Inject(CALL_SESSION_REPOSITORY) private readonly _callSessionRepo: ICallSessionRepository,
    @Inject(CHAT_PARTICIPANT_ELIGIBILITY_SERVICE)
    private readonly _eligibilityService: IChatParticipantEligibilityService,
    @Inject(PUBLIC_PROFILE_FACADE) private readonly _publicProfileFacade: IPublicProfileFacade,
    @Inject(GET_ICE_SERVERS_USE_CASE) private readonly _getIceServersUseCase: IGetIceServersUseCase,
    @Inject(CALL_WEBRTC_CONFIG) private readonly _webRtcConfig: CallWebRtcConfig,
    @Inject(CALL_RING_TIMER_SERVICE) private readonly _ringTimerService: ICallRingTimerService,
    @Inject(EXPIRE_RINGING_CALL_USE_CASE) private readonly _expireRingingCallUseCase: IExpireRingingCallUseCase,
    @Inject(CALL_LIFECYCLE_NOTIFIER) private readonly _callNotifier: ICallLifecycleNotifier,
  ) {}

  async execute(callerId: string, dto: InitiateCallDto): Promise<CallSessionResponseDto> {
    const conversation = await this._conversationRepo.findById(dto.conversationId);
    if (!conversation) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, CHAT_ERROR_MESSAGES.CONVERSATION_NOT_FOUND);
    }
    if (!conversation.isParticipant(callerId)) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.NOT_A_PARTICIPANT);
    }
    if (!conversation.isActive()) {
      throw new DomainException(ErrorCode.FORBIDDEN, CHAT_ERROR_MESSAGES.CONVERSATION_NOT_ACTIVE);
    }

    const calleeId = conversation.getPartnerId(callerId);
    await this._eligibilityService.ensureUsersCanChat(callerId, calleeId);

    const existingActiveCall = await this._callSessionRepo.findActiveByConversationOrUsers(
      dto.conversationId,
      callerId,
      calleeId,
    );
    if (existingActiveCall) {
      throw new DomainException(ErrorCode.CONFLICT, CHAT_ERROR_MESSAGES.CALL_ALREADY_ACTIVE);
    }

    const profiles = await this._publicProfileFacade.getPublicProfiles([callerId]);
    const callerSummary = CallCallerSummaryMapper.toDto(callerId, profiles.get(callerId));
    const iceServers = this._getIceServersUseCase.execute();

    const session = CallSession.create({
      callId: `${CALL_POLICY.CALL_ID_PREFIX}${randomUUID()}`,
      conversationId: dto.conversationId,
      callerId,
      calleeId,
      callType: dto.callType,
    });

    const saved = await this._callSessionRepo.create(session);

    this._ringTimerService.schedule(
      saved.callId,
      this._webRtcConfig.ringTimeoutSeconds * CALL_POLICY.MS_PER_SECOND,
      () => this._expireRingingCallUseCase.execute(saved.callId),
    );

    this._callNotifier.notifyCallRinging(callerId, CallSessionDtoMapper.toRingingPayload(saved, iceServers));
    this._callNotifier.notifyCallIncoming(calleeId, CallSessionDtoMapper.toIncomingPayload(saved, callerSummary));

    return CallSessionDtoMapper.toResponseDto(saved);
  }
}
