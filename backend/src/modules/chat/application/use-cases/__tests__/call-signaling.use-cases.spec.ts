import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import {
  IPublicProfileFacade,
  PublicProfileSummaryDto,
} from '../../../../users/application/interfaces/public-profile-facade.interface';
import { CallSession } from '../../../domain/entities/call-session.entity';
import { ChatConversation } from '../../../domain/entities/chat-conversation.entity';
import { CallEndReason, CallStatus, CallType } from '../../../domain/enums/chat.enums';
import { ICallSessionRepository } from '../../../domain/interfaces/call-session-repository.interface';
import { IChatConversationRepository } from '../../../domain/interfaces/chat-conversation-repository.interface';
import { ICallLifecycleNotifier, ICallSignalingNotifier } from '../../interfaces/call-realtime-notifier.interface';
import { ICallRingTimerService } from '../../interfaces/call-ring-timer.service.interface';
import { ICallSignalPeerResolver } from '../../interfaces/call-signal-peer-resolver.interface';
import { CallWebRtcConfig } from '../../interfaces/call-webrtc-config.interface';
import { IExpireRingingCallUseCase, IGetIceServersUseCase } from '../../interfaces/chat-call.use-cases.interface';
import { IChatParticipantEligibilityService } from '../../interfaces/chat-participant-eligibility.service.interface';
import { CallSignalPeerResolverService } from '../../services/call-signal-peer-resolver.service';
import { AcceptCallUseCase } from '../accept-call.use-case';
import { DeclineCallUseCase } from '../decline-call.use-case';
import { EndCallUseCase } from '../end-call.use-case';
import { ExpireRingingCallUseCase } from '../expire-ringing-call.use-case';
import { InitiateCallUseCase } from '../initiate-call.use-case';
import { RelayCallAnswerUseCase } from '../relay-call-answer.use-case';
import { RelayCallIceCandidateUseCase } from '../relay-call-ice-candidate.use-case';
import { RelayCallOfferUseCase } from '../relay-call-offer.use-case';

describe('WebRTC Call Signaling Use Cases', () => {
  const now = new Date('2026-12-14T12:00:00.000Z');
  const activeConversation = ChatConversation.createDirect({
    id: 'conv-1',
    userAId: 'user-a',
    userBId: 'user-b',
    now,
  });

  function createSession(status: CallStatus = CallStatus.RINGING): CallSession {
    return CallSession.reconstitute({
      id: 'mongo-call-1',
      callId: 'MRG-CALL-1',
      conversationId: 'conv-1',
      callerId: 'user-a',
      calleeId: 'user-b',
      callType: CallType.VIDEO,
      status,
      startedAt: status === CallStatus.ACTIVE ? now : null,
      endedAt: null,
      durationSeconds: 0,
      endReason: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  function createCallRepoMock() {
    const createMock = jest.fn<Promise<CallSession>, [CallSession]>();
    const findByCallIdMock = jest.fn<Promise<CallSession | null>, [string]>();
    const findActiveMock = jest.fn<Promise<CallSession | null>, [string, string, string]>();
    const saveWithExpectedStatusMock = jest.fn<Promise<CallSession | null>, [CallSession, readonly CallStatus[]]>();

    const repo: ICallSessionRepository = {
      create: createMock,
      findByCallId: findByCallIdMock,
      findActiveByConversationOrUsers: findActiveMock,
      saveWithExpectedStatus: saveWithExpectedStatusMock,
    };

    return { repo, createMock, findByCallIdMock, findActiveMock, saveWithExpectedStatusMock };
  }

  function createLifecycleNotifierMock() {
    const notifyCallRinging = jest.fn();
    const notifyCallIncoming = jest.fn();
    const notifyCallAccepted = jest.fn();
    const notifyCallEnded = jest.fn();
    const notifier: ICallLifecycleNotifier = {
      notifyCallRinging,
      notifyCallIncoming,
      notifyCallAccepted,
      notifyCallEnded,
    };
    return { notifier, notifyCallRinging, notifyCallIncoming, notifyCallAccepted, notifyCallEnded };
  }

  function createSignalingNotifierMock() {
    const notifyCallOffer = jest.fn();
    const notifyCallAnswer = jest.fn();
    const notifyCallIceCandidate = jest.fn();
    const notifier: ICallSignalingNotifier = {
      notifyCallOffer,
      notifyCallAnswer,
      notifyCallIceCandidate,
    };
    return { notifier, notifyCallOffer, notifyCallAnswer, notifyCallIceCandidate };
  }

  it('initiates a call, schedules ring timeout, and notifies caller and callee', async () => {
    const findConvMock = jest.fn<Promise<ChatConversation | null>, [string]>().mockResolvedValue(activeConversation);
    const convRepo = { findById: findConvMock } as unknown as IChatConversationRepository;
    const { repo, createMock, findActiveMock } = createCallRepoMock();
    findActiveMock.mockResolvedValue(null);
    createMock.mockImplementation((session) =>
      Promise.resolve(CallSession.reconstitute({ ...session.toJSON(), id: 'mongo-call-1' })),
    );

    const ensureUsersCanChat = jest.fn<Promise<void>, [string, string]>().mockResolvedValue(undefined);
    const eligibility: IChatParticipantEligibilityService = { ensureUsersCanChat };
    const profileMap = new Map<string, PublicProfileSummaryDto>([
      [
        'user-a',
        {
          id: 'user-a',
          displayName: 'Alice',
          customLabel: null,
          profilePhotoUrl: 'https://cdn.example/a.jpg',
          age: 26,
          city: null,
          country: null,
          isKycVerified: true,
          isPhotoVerified: true,
          isInteractable: true,
        },
      ],
    ]);
    const getPublicProfiles = jest.fn().mockResolvedValue(profileMap);
    const profileFacade = { getPublicProfiles } as unknown as IPublicProfileFacade;
    const getIceServers: IGetIceServersUseCase = {
      execute: () => [{ urls: ['stun:stun.l.google.com:19302'] }],
    };
    const webRtcConfig: CallWebRtcConfig = { stunUrls: ['stun:stun.l.google.com:19302'], ringTimeoutSeconds: 40 };
    const schedule = jest.fn();
    const cancel = jest.fn();
    const ringTimer: ICallRingTimerService = { schedule, cancel };
    const expireUseCase: IExpireRingingCallUseCase = { execute: jest.fn().mockResolvedValue(undefined) };
    const { notifier, notifyCallRinging, notifyCallIncoming } = createLifecycleNotifierMock();

    const useCase = new InitiateCallUseCase(
      convRepo,
      repo,
      eligibility,
      profileFacade,
      getIceServers,
      webRtcConfig,
      ringTimer,
      expireUseCase,
      notifier,
    );

    const result = await useCase.execute('user-a', { conversationId: 'conv-1', callType: CallType.VIDEO });
    expect(result.status).toBe(CallStatus.RINGING);
    expect(ensureUsersCanChat).toHaveBeenCalledWith('user-a', 'user-b');
    expect(schedule).toHaveBeenCalledWith(result.callId, 40000, expect.any(Function));
    expect(notifyCallRinging).toHaveBeenCalledWith(
      'user-a',
      expect.objectContaining({ callId: result.callId, calleeId: 'user-b' }),
    );
    expect(notifyCallIncoming).toHaveBeenCalledWith(
      'user-b',
      expect.objectContaining({
        callId: result.callId,
        callerSummary: { userId: 'user-a', displayName: 'Alice', profilePhotoUrl: 'https://cdn.example/a.jpg' },
      }),
    );
  });

  it('rejects initiation when an active or ringing call already exists', async () => {
    const convRepo = {
      findById: jest.fn().mockResolvedValue(activeConversation),
    } as unknown as IChatConversationRepository;
    const { repo, findActiveMock } = createCallRepoMock();
    findActiveMock.mockResolvedValue(createSession(CallStatus.ACTIVE));

    const useCase = new InitiateCallUseCase(
      convRepo,
      repo,
      { ensureUsersCanChat: jest.fn().mockResolvedValue(undefined) },
      { getPublicProfiles: jest.fn() } as unknown as IPublicProfileFacade,
      { execute: () => [] },
      { stunUrls: [], ringTimeoutSeconds: 40 },
      { schedule: jest.fn(), cancel: jest.fn() },
      { execute: jest.fn().mockResolvedValue(undefined) },
      createLifecycleNotifierMock().notifier,
    );

    await expect(useCase.execute('user-a', { conversationId: 'conv-1', callType: CallType.AUDIO })).rejects.toThrow(
      DomainException,
    );
  });

  it('accepts, declines, ends, and expires calls with optimistic conflict protection', async () => {
    const { repo, findByCallIdMock, saveWithExpectedStatusMock } = createCallRepoMock();
    const { notifier, notifyCallAccepted, notifyCallEnded } = createLifecycleNotifierMock();
    const cancel = jest.fn();
    const ringTimer: ICallRingTimerService = { schedule: jest.fn(), cancel };
    const getIceServers: IGetIceServersUseCase = { execute: () => [{ urls: ['stun:stun.l.google.com:19302'] }] };

    const ringing = createSession(CallStatus.RINGING);
    findByCallIdMock.mockResolvedValue(ringing);
    saveWithExpectedStatusMock.mockImplementation((session) => Promise.resolve(session));

    const acceptUseCase = new AcceptCallUseCase(repo, getIceServers, ringTimer, notifier);
    const accepted = await acceptUseCase.execute('user-b', { callId: 'MRG-CALL-1' });
    expect(accepted.status).toBe(CallStatus.ACTIVE);
    expect(cancel).toHaveBeenCalledWith('MRG-CALL-1');
    expect(notifyCallAccepted).toHaveBeenCalledWith('user-a', expect.objectContaining({ callId: 'MRG-CALL-1' }));

    findByCallIdMock.mockResolvedValue(createSession(CallStatus.RINGING));
    saveWithExpectedStatusMock.mockResolvedValueOnce(null);
    const declineUseCase = new DeclineCallUseCase(repo, ringTimer, notifier);
    await expect(declineUseCase.execute('user-b', { callId: 'MRG-CALL-1' })).rejects.toMatchObject({
      code: ErrorCode.CONFLICT,
    });

    cancel.mockClear();
    notifyCallEnded.mockClear();
    findByCallIdMock.mockResolvedValue(createSession(CallStatus.RINGING));
    const declined = await declineUseCase.execute('user-b', { callId: 'MRG-CALL-1' });
    expect(declined.status).toBe(CallStatus.DECLINED);
    expect(declined.endReason).toBe(CallEndReason.DECLINED);
    expect(cancel).toHaveBeenCalledWith('MRG-CALL-1');
    expect(notifyCallEnded).toHaveBeenCalledWith(
      'user-a',
      expect.objectContaining({ callId: 'MRG-CALL-1', reason: CallEndReason.DECLINED }),
    );
    notifyCallEnded.mockClear();

    findByCallIdMock.mockResolvedValue(createSession(CallStatus.ACTIVE));
    saveWithExpectedStatusMock.mockImplementation((session) => Promise.resolve(session));
    const endUseCase = new EndCallUseCase(repo, ringTimer, notifier);
    const ended = await endUseCase.execute('user-a', { callId: 'MRG-CALL-1' });
    expect(ended.status).toBe(CallStatus.ENDED);
    expect(notifyCallEnded).toHaveBeenCalledTimes(2);

    notifyCallEnded.mockClear();
    findByCallIdMock.mockResolvedValue(createSession(CallStatus.RINGING));
    const expireUseCase = new ExpireRingingCallUseCase(repo, notifier);
    await expireUseCase.execute('MRG-CALL-1');
    expect(notifyCallEnded).toHaveBeenCalledWith(
      'user-a',
      expect.objectContaining({ callId: 'MRG-CALL-1', reason: CallEndReason.MISSED }),
    );
    expect(notifyCallEnded).toHaveBeenCalledWith(
      'user-b',
      expect.objectContaining({ callId: 'MRG-CALL-1', reason: CallEndReason.MISSED }),
    );
  });

  it('resolves signalable peer and relays SDP offer, answer, and ICE candidates', async () => {
    const { repo, findByCallIdMock } = createCallRepoMock();
    findByCallIdMock.mockResolvedValue(createSession(CallStatus.ACTIVE));

    const resolver: ICallSignalPeerResolver = new CallSignalPeerResolverService(repo);
    const { notifier, notifyCallOffer, notifyCallAnswer, notifyCallIceCandidate } = createSignalingNotifierMock();

    await new RelayCallOfferUseCase(resolver, notifier).execute('user-a', { callId: 'MRG-CALL-1', sdp: 'v=0-offer' });
    expect(notifyCallOffer).toHaveBeenCalledWith('user-b', {
      callId: 'MRG-CALL-1',
      fromUserId: 'user-a',
      sdp: 'v=0-offer',
    });

    await new RelayCallAnswerUseCase(resolver, notifier).execute('user-b', { callId: 'MRG-CALL-1', sdp: 'v=0-answer' });
    expect(notifyCallAnswer).toHaveBeenCalledWith('user-a', {
      callId: 'MRG-CALL-1',
      fromUserId: 'user-b',
      sdp: 'v=0-answer',
    });

    await new RelayCallIceCandidateUseCase(resolver, notifier).execute('user-a', {
      callId: 'MRG-CALL-1',
      candidate: 'candidate:1',
      sdpMid: '0',
      sdpMLineIndex: 0,
    });
    expect(notifyCallIceCandidate).toHaveBeenCalledWith('user-b', {
      callId: 'MRG-CALL-1',
      fromUserId: 'user-a',
      candidate: 'candidate:1',
      sdpMid: '0',
      sdpMLineIndex: 0,
    });
  });
});
