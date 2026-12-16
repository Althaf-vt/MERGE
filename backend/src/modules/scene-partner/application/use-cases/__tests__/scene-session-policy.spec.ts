import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import {
  ScenarioCategory,
  SceneSessionStatus,
  SimulationType,
} from '../../../../../shared/domain/enums/scene-partner.enums';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import type {
  AiFeaturesPolicyDto,
  IAiFeaturesSettingsFacade,
} from '../../../../system-settings/application/interfaces/ai-features-settings-facade.interface';
import { SCENE_PARTNER_ERROR_MESSAGES } from '../../../domain/constants/scene-partner.constants';
import { SceneSession } from '../../../domain/entities/scene-session.entity';
import type { IScenePartnerAiService } from '../../../domain/interfaces/scene-partner-ai.interface';
import type { ISceneSessionRepository } from '../../../domain/interfaces/scene-session-repository.interface';
import type { IEndSceneSessionUseCase } from '../../interfaces/scene-partner.use-cases.interface';
import type { IUserContextFacade } from '../../interfaces/user-context-facade.interface';
import { DeleteSceneSessionUseCase } from '../delete-scene-session.use-case';
import { EndSceneSessionUseCase } from '../end-scene-session.use-case';
import { PauseSceneSessionUseCase } from '../pause-scene-session.use-case';
import { ResumeSceneSessionUseCase } from '../resume-scene-session.use-case';
import { SendSceneTurnUseCase } from '../send-scene-turn.use-case';
import { UpdateCoachingModeUseCase } from '../update-coaching-mode.use-case';

const DEFAULT_FREE_QUOTA = 1;
const DEFAULT_PREMIUM_QUOTA = 5;
const DEFAULT_EXPIRY_HOURS = 24;
const DEFAULT_MAX_BACKLOG = 3;
const DEFAULT_MAX_DURATION_MINUTES = 20;
const PERSISTED_MAX_DURATION_MINUTES = 10;
const ELAPSED_MINUTES = 12;
const PAUSED_MINUTES = 5;
const MILLISECONDS_PER_MINUTE = 60_000;

const createAiPolicy = (overrides: Partial<AiFeaturesPolicyDto> = {}): AiFeaturesPolicyDto => ({
  lumenEnabled: true,
  lumenDraftGenerationEnabled: true,
  lumenFreeDailyQuota: DEFAULT_FREE_QUOTA,
  lumenPremiumDailyQuota: DEFAULT_PREMIUM_QUOTA,
  lumenRecommendationExpiryHours: DEFAULT_EXPIRY_HOURS,
  lumenMaxPendingBacklog: DEFAULT_MAX_BACKLOG,
  scenePartnerEnabled: true,
  coachingModeEnabled: true,
  allowGenericSimulation: true,
  allowMatchBasedSimulation: true,
  maxSessionDurationMinutes: DEFAULT_MAX_DURATION_MINUTES,
  ...overrides,
});

const createActiveSession = (
  options: {
    status?: SceneSessionStatus;
    isCoachingEnabled?: boolean;
    maxDurationMinutes?: number;
    createdAt?: Date;
    totalPausedMs?: number;
  } = {},
): SceneSession =>
  new SceneSession({
    id: 'session-1',
    userId: 'user-1',
    simulationType: SimulationType.GENERIC,
    scenarioId: 'first-coffee',
    scenarioTitle: 'First Coffee',
    scenarioCategory: ScenarioCategory.FIRST_MESSAGE,
    scenarioPromptContext: 'Coffee shop chat.',
    status: options.status ?? SceneSessionStatus.IN_PROGRESS,
    isCoachingEnabled: options.isCoachingEnabled ?? true,
    transcript: [],
    summary: null,
    maxDurationMinutes: options.maxDurationMinutes ?? PERSISTED_MAX_DURATION_MINUTES,
    pausedAt: options.status === SceneSessionStatus.PAUSED ? new Date() : null,
    totalPausedMs: options.totalPausedMs ?? 0,
    completedAt: null,
    createdAt: options.createdAt ?? new Date(),
    updatedAt: new Date(),
  });

describe('Batch 19: Scene Partner active session and coaching policy', () => {
  const createDeps = (policyOverrides: Partial<AiFeaturesPolicyDto> = {}, session = createActiveSession()) => {
    const sessionRepository = {
      findById: jest.fn().mockResolvedValue(session),
      update: jest.fn().mockImplementation(async (s: SceneSession) => s),
      deleteById: jest.fn().mockResolvedValue(true),
    } as unknown as jest.Mocked<ISceneSessionRepository>;
    const aiService = {
      generateTurn: jest.fn().mockResolvedValue({ personaReply: 'Sounds great!', coachNote: null }),
      generateSessionSummary: jest.fn().mockResolvedValue({
        summary: 'Great conversation',
        thingsToNote: ['Warm tone'],
        takeaways: ['Ask open questions'],
        coachingNotes: 'Good pacing',
        communicationScore: 85,
      }),
    } as unknown as jest.Mocked<IScenePartnerAiService>;
    const userContextFacade: jest.Mocked<IUserContextFacade> = {
      buildSimulationContext: jest.fn().mockResolvedValue({
        scenarioTitle: 'First Coffee',
        scenarioCategory: ScenarioCategory.FIRST_MESSAGE,
        scenarioPrompt: 'Coffee shop chat.',
        simulationType: SimulationType.GENERIC,
        userProfile: { displayName: 'Alex' },
      }),
    };
    const endSessionUseCase = new EndSceneSessionUseCase(sessionRepository, aiService, userContextFacade);
    const aiFeaturesSettingsFacade: jest.Mocked<IAiFeaturesSettingsFacade> = {
      getAiFeaturesPolicy: jest.fn().mockResolvedValue(createAiPolicy(policyOverrides)),
    };

    return {
      sessionRepository,
      aiService,
      endSessionUseCase,
      aiFeaturesSettingsFacade,
      sendTurn: new SendSceneTurnUseCase(
        sessionRepository,
        aiService,
        userContextFacade,
        endSessionUseCase,
        aiFeaturesSettingsFacade,
      ),
      resumeSession: new ResumeSceneSessionUseCase(sessionRepository, aiFeaturesSettingsFacade),
      updateCoaching: new UpdateCoachingModeUseCase(sessionRepository, aiFeaturesSettingsFacade),
      pauseSession: new PauseSceneSessionUseCase(sessionRepository),
      deleteSession: new DeleteSceneSessionUseCase(sessionRepository),
    };
  };

  it('blocks new turns and resumes when Scene Partner is disabled while preserving stop, pause, and cleanup', async () => {
    const pausedSession = createActiveSession({ status: SceneSessionStatus.PAUSED });
    const deps = createDeps({ scenePartnerEnabled: false }, pausedSession);

    await expect(deps.sendTurn.execute('user-1', 'session-1', { content: 'Hello' })).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: SCENE_PARTNER_ERROR_MESSAGES.SCENE_PARTNER_DISABLED,
    } satisfies Partial<DomainException>);
    expect(deps.aiService.generateTurn).not.toHaveBeenCalled();

    await expect(deps.resumeSession.execute('user-1', 'session-1')).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: SCENE_PARTNER_ERROR_MESSAGES.SCENE_PARTNER_DISABLED,
    } satisfies Partial<DomainException>);

    const ended = await deps.endSessionUseCase.execute('user-1', 'session-1');
    expect(ended.status).toBe(SceneSessionStatus.COMPLETED);

    const inProgressDeps = createDeps(
      { scenePartnerEnabled: false },
      createActiveSession({ status: SceneSessionStatus.IN_PROGRESS }),
    );
    const paused = await inProgressDeps.pauseSession.execute('user-1', 'session-1');
    expect(paused.status).toBe(SceneSessionStatus.PAUSED);

    await expect(deps.deleteSession.execute('user-1', 'session-1')).resolves.toEqual({
      id: 'session-1',
      success: true,
    });
  });

  it('prevents coaching calls on active sessions immediately after coachingModeEnabled turns off and blocks re-enabling', async () => {
    const activeSession = createActiveSession({ isCoachingEnabled: true });
    const deps = createDeps({ coachingModeEnabled: false }, activeSession);

    await deps.sendTurn.execute('user-1', 'session-1', { content: 'How is your week going?' });
    expect(deps.aiService.generateTurn).toHaveBeenCalledWith(
      expect.anything(),
      'How is your week going?',
      expect.any(Array),
      false,
    );

    await expect(deps.updateCoaching.execute('user-1', 'session-1', { isCoachingEnabled: true })).rejects.toMatchObject(
      {
        code: ErrorCode.FORBIDDEN,
        message: SCENE_PARTNER_ERROR_MESSAGES.COACHING_MODE_DISABLED,
      } satisfies Partial<DomainException>,
    );

    const turnedOff = await deps.updateCoaching.execute('user-1', 'session-1', { isCoachingEnabled: false });
    expect(turnedOff.isCoachingEnabled).toBe(false);
  });

  it('evaluates expiration using the session persisted duration and pause accounting', async () => {
    const createdAt = new Date(Date.now() - ELAPSED_MINUTES * MILLISECONDS_PER_MINUTE);
    const pausedCreditSession = createActiveSession({
      maxDurationMinutes: PERSISTED_MAX_DURATION_MINUTES,
      createdAt,
      totalPausedMs: PAUSED_MINUTES * MILLISECONDS_PER_MINUTE,
    });
    const activeDeps = createDeps({}, pausedCreditSession);
    await activeDeps.sendTurn.execute('user-1', 'session-1', { content: 'Still within time' });
    expect(activeDeps.aiService.generateTurn).toHaveBeenCalledTimes(1);

    const expiredSession = createActiveSession({
      maxDurationMinutes: PERSISTED_MAX_DURATION_MINUTES,
      createdAt,
      totalPausedMs: 0,
    });
    const expiredDeps = createDeps({}, expiredSession);
    const result = await expiredDeps.sendTurn.execute('user-1', 'session-1', { content: 'Expired turn' });
    expect(result.status).toBe(SceneSessionStatus.COMPLETED);
    expect(expiredDeps.aiService.generateTurn).not.toHaveBeenCalled();
  });
});
