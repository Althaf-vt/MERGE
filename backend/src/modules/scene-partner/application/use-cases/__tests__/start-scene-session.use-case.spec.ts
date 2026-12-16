import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { ScenarioCategory, SimulationType } from '../../../../../shared/domain/enums/scene-partner.enums';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import type {
  AiFeaturesPolicyDto,
  IAiFeaturesSettingsFacade,
} from '../../../../system-settings/application/interfaces/ai-features-settings-facade.interface';
import { SCENE_PARTNER_ERROR_MESSAGES } from '../../../domain/constants/scene-partner.constants';
import { Scenario } from '../../../domain/entities/scenario.entity';
import { SceneSession } from '../../../domain/entities/scene-session.entity';
import type { IScenarioRepository } from '../../../domain/interfaces/scenario-repository.interface';
import type { IScenePartnerAiService } from '../../../domain/interfaces/scene-partner-ai.interface';
import type { ISceneSessionRepository } from '../../../domain/interfaces/scene-session-repository.interface';
import type { IScenePartnerSubscriptionFacade } from '../../interfaces/scene-partner-subscription-facade.interface';
import type { IUserContextFacade } from '../../interfaces/user-context-facade.interface';
import { StartSceneSessionUseCase } from '../start-scene-session.use-case';

const CUSTOM_MAX_DURATION_MINUTES = 12;
const DEFAULT_MAX_DURATION_MINUTES = 20;
const DEFAULT_FREE_QUOTA = 1;
const DEFAULT_PREMIUM_QUOTA = 5;
const DEFAULT_EXPIRY_HOURS = 24;
const DEFAULT_MAX_BACKLOG = 3;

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

const createScenarioFixture = (): Scenario =>
  Scenario.createPredefined({
    id: 'scenario-1',
    title: 'First Coffee',
    description: 'Practice a relaxed first coffee conversation.',
    category: ScenarioCategory.FIRST_MESSAGE,
    promptContext: 'You are meeting at a quiet neighborhood coffee shop.',
    difficultyLevel: 1,
    isActive: true,
  });

describe('StartSceneSessionUseCase (Batch 18 policy)', () => {
  const createDeps = (policyOverrides: Partial<AiFeaturesPolicyDto> = {}) => {
    const sessionRepository = {
      findActiveByUserId: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockImplementation(async (session: SceneSession) => session),
    } as unknown as jest.Mocked<ISceneSessionRepository>;
    const scenarioRepository = {
      findById: jest.fn().mockResolvedValue(createScenarioFixture()),
    } as unknown as jest.Mocked<IScenarioRepository>;
    const aiService = {
      generateInitialGreeting: jest.fn().mockResolvedValue('Hi there! Glad we could meet.'),
    } as unknown as jest.Mocked<IScenePartnerAiService>;
    const subscriptionFacade: jest.Mocked<IScenePartnerSubscriptionFacade> = {
      canStartSession: jest.fn().mockResolvedValue(true),
    };
    const userContextFacade: jest.Mocked<IUserContextFacade> = {
      buildSimulationContext: jest.fn().mockResolvedValue({
        scenarioTitle: 'First Coffee',
        scenarioCategory: ScenarioCategory.FIRST_MESSAGE,
        scenarioPrompt: 'Coffee shop',
        simulationType: SimulationType.GENERIC,
        userProfile: { displayName: 'Alex' },
      }),
    };
    const aiFeaturesSettingsFacade: jest.Mocked<IAiFeaturesSettingsFacade> = {
      getAiFeaturesPolicy: jest.fn().mockResolvedValue(createAiPolicy(policyOverrides)),
    };

    return {
      sessionRepository,
      scenarioRepository,
      aiService,
      subscriptionFacade,
      userContextFacade,
      aiFeaturesSettingsFacade,
      useCase: new StartSceneSessionUseCase(
        sessionRepository,
        scenarioRepository,
        aiService,
        subscriptionFacade,
        userContextFacade,
        aiFeaturesSettingsFacade,
      ),
    };
  };

  it('blocks session start before AI work when Scene Partner or the requested simulation mode is disabled', async () => {
    const disabledScenePartner = createDeps({ scenePartnerEnabled: false });
    await expect(
      disabledScenePartner.useCase.execute('user-1', {
        scenarioId: 'scenario-1',
        simulationType: SimulationType.GENERIC,
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: SCENE_PARTNER_ERROR_MESSAGES.SCENE_PARTNER_DISABLED,
    } satisfies Partial<DomainException>);
    expect(disabledScenePartner.aiService.generateInitialGreeting).not.toHaveBeenCalled();

    const disabledGeneric = createDeps({ allowGenericSimulation: false });
    await expect(
      disabledGeneric.useCase.execute('user-1', {
        scenarioId: 'scenario-1',
        simulationType: SimulationType.GENERIC,
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: SCENE_PARTNER_ERROR_MESSAGES.GENERIC_SIMULATION_DISABLED,
    } satisfies Partial<DomainException>);
    expect(disabledGeneric.aiService.generateInitialGreeting).not.toHaveBeenCalled();

    const disabledMatch = createDeps({ allowMatchBasedSimulation: false });
    await expect(
      disabledMatch.useCase.execute('user-1', {
        scenarioId: 'scenario-1',
        simulationType: SimulationType.MATCH_BASED,
        targetUserId: 'target-1',
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: SCENE_PARTNER_ERROR_MESSAGES.MATCH_BASED_SIMULATION_DISABLED,
    } satisfies Partial<DomainException>);
    expect(disabledMatch.aiService.generateInitialGreeting).not.toHaveBeenCalled();
  });

  it('checks Billing entitlement before AI work', async () => {
    const deps = createDeps();
    deps.subscriptionFacade.canStartSession.mockResolvedValueOnce(false);

    await expect(
      deps.useCase.execute('user-1', {
        scenarioId: 'scenario-1',
        simulationType: SimulationType.GENERIC,
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: SCENE_PARTNER_ERROR_MESSAGES.SUBSCRIPTION_REQUIRED,
    } satisfies Partial<DomainException>);
    expect(deps.aiService.generateInitialGreeting).not.toHaveBeenCalled();
  });

  it('forces coaching off when coachingModeEnabled is false and persists maxSessionDurationMinutes', async () => {
    const deps = createDeps({
      coachingModeEnabled: false,
      maxSessionDurationMinutes: CUSTOM_MAX_DURATION_MINUTES,
    });

    const result = await deps.useCase.execute('user-1', {
      scenarioId: 'scenario-1',
      simulationType: SimulationType.GENERIC,
      isCoachingEnabled: true,
    });

    expect(result.isCoachingEnabled).toBe(false);
    expect(result.maxDurationMinutes).toBe(CUSTOM_MAX_DURATION_MINUTES);
    expect(deps.sessionRepository.create).toHaveBeenCalledTimes(1);
    const savedSession = deps.sessionRepository.create.mock.calls[0][0];
    expect(savedSession.isCoachingEnabled).toBe(false);
    expect(savedSession.maxDurationMinutes).toBe(CUSTOM_MAX_DURATION_MINUTES);
  });
});
