import { CallSession } from '../../../domain/entities/call-session.entity';
import { ChatConversation } from '../../../domain/entities/chat-conversation.entity';
import { CallStatus, CallType, ConversationStatus } from '../../../domain/enums/chat.enums';
import {
  ICallInteractionQueryRepository,
  ICallSessionRepository,
} from '../../../domain/interfaces/call-session-repository.interface';
import { IChatConversationRepository } from '../../../domain/interfaces/chat-conversation-repository.interface';
import { ParticipantPairVO } from '../../../domain/value-objects/participant-pair.vo';
import { ChatConversationPreviewDto } from '../../dtos/chat-conversation.dto';
import { IEnsureDirectConversationUseCase } from '../../interfaces/chat-conversation.use-cases.interface';
import { GetChatReportContextUseCase } from '../../use-cases/get-chat-report-context.use-case';
import { VerifyCallInteractionUseCase } from '../../use-cases/verify-call-interaction.use-case';
import { VerifyChatInteractionUseCase } from '../../use-cases/verify-chat-interaction.use-case';
import { ChatFacade } from '../chat.facade';

describe('ChatFacade & Report Verification Use Cases', () => {
  const now = new Date('2026-12-14T13:00:00.000Z');
  const conversation = ChatConversation.createDirect({
    id: 'conv-1',
    userAId: 'user-a',
    userBId: 'user-b',
    now,
  });
  const callSession = CallSession.reconstitute({
    id: 'mongo-call-1',
    callId: 'MRG-CALL-1',
    conversationId: 'conv-1',
    callerId: 'user-a',
    calleeId: 'user-b',
    callType: CallType.AUDIO,
    status: CallStatus.ENDED,
    startedAt: now,
    endedAt: now,
    durationSeconds: 30,
    endReason: null,
    createdAt: now,
    updatedAt: now,
  });

  it('delegates ChatFacade methods to use cases and returns DTOs/booleans', async () => {
    const findById = jest.fn<Promise<ChatConversation | null>, [string]>().mockResolvedValue(conversation);
    const findByParticipantPair = jest
      .fn<Promise<ChatConversation | null>, [ParticipantPairVO]>()
      .mockResolvedValue(conversation);
    const convRepo = {
      findById,
      findByParticipantPair,
    } as unknown as IChatConversationRepository;

    const findByCallId = jest.fn<Promise<CallSession | null>, [string]>().mockResolvedValue(callSession);
    const callRepo = { findByCallId } as unknown as ICallSessionRepository;

    const hasInteractionBetweenUsers = jest.fn<Promise<boolean>, [string, string, string]>().mockResolvedValue(true);
    const callInteractionRepo: ICallInteractionQueryRepository = { hasInteractionBetweenUsers };

    const ensurePreview: ChatConversationPreviewDto = {
      id: 'conv-1',
      status: ConversationStatus.ACTIVE,
      requestInitiatorId: null,
      requestRecipientId: null,
      isMuted: false,
      isHidden: false,
      isBlocked: false,
      partner: {
        userId: 'user-b',
        displayName: 'Bob',
        profilePhotoUrl: null,
        isKycVerified: true,
        isPhotoVerified: true,
        isOnline: false,
      },
      lastMessagePreview: null,
      lastMessageType: null,
      lastMessageSenderId: null,
      lastMessageDeliveryStatus: null,
      lastMessageAt: null,
      unreadCount: 0,
      updatedAt: now,
    };
    const ensureDirectUseCase: IEnsureDirectConversationUseCase = {
      execute: jest.fn<Promise<ChatConversationPreviewDto>, [string, string]>().mockResolvedValue(ensurePreview),
    };

    const facade = new ChatFacade(
      ensureDirectUseCase,
      new VerifyChatInteractionUseCase(convRepo),
      new VerifyCallInteractionUseCase(callInteractionRepo),
      new GetChatReportContextUseCase(convRepo, callRepo),
    );

    expect(await facade.ensureActiveConversation('user-a', 'user-b')).toBe('conv-1');
    expect(await facade.hasChatInteraction('user-a', 'user-b', 'conv-1')).toBe(true);
    expect(await facade.hasChatInteraction('user-a', 'user-c', 'conv-1')).toBe(false);
    expect(await facade.hasCallInteraction('user-a', 'user-b', 'MRG-CALL-1')).toBe(true);
    expect(await facade.hasCallInteraction('user-a', 'user-a', 'MRG-CALL-1')).toBe(false);

    const context = await facade.getReportContext(undefined, 'MRG-CALL-1');
    expect(context?.call?.callId).toBe('MRG-CALL-1');
    expect(context?.conversation?.conversationId).toBe('conv-1');
    expect(await facade.getReportContext()).toBeNull();
  });
});
