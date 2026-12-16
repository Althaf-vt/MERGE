import { Inject, Injectable } from '@nestjs/common';
import { IStartSceneSessionUseCase } from '../interfaces/scene-partner.use-cases.interface';
import { StartSceneSessionDto } from '../dtos/start-scene-session.dto';
import { SceneSessionResponseDto } from '../dtos/scene-session-response.dto';
import {
  ISceneSessionRepository,
  SCENE_SESSION_REPOSITORY,
} from '../../domain/interfaces/scene-session-repository.interface';
import { IScenarioRepository, SCENARIO_REPOSITORY } from '../../domain/interfaces/scenario-repository.interface';
import { IScenePartnerAiService, SCENE_PARTNER_AI_SERVICE } from '../../domain/interfaces/scene-partner-ai.interface';
import {
  IScenePartnerSubscriptionFacade,
  SCENE_PARTNER_SUBSCRIPTION_FACADE,
} from '../interfaces/scene-partner-subscription-facade.interface';
import { IUserContextFacade, USER_CONTEXT_FACADE } from '../interfaces/user-context-facade.interface';
import { AI_FEATURES_SETTINGS_FACADE } from '../../../system-settings/application/interfaces/ai-features-settings-facade.interface';
import type { IAiFeaturesSettingsFacade } from '../../../system-settings/application/interfaces/ai-features-settings-facade.interface';
import { SceneSession } from '../../domain/entities/scene-session.entity';
import { Scenario } from '../../domain/entities/scenario.entity';
import { SceneSessionDtoMapper } from '../mappers/scene-session-dto.mapper';
import { SCENE_PARTNER_ERROR_MESSAGES, SCENE_PARTNER_POLICY } from '../../domain/constants/scene-partner.constants';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { SimulationType } from '../../../../shared/domain/enums/scene-partner.enums';

@Injectable()
export class StartSceneSessionUseCase implements IStartSceneSessionUseCase {
  constructor(
    @Inject(SCENE_SESSION_REPOSITORY) private readonly _sessionRepository: ISceneSessionRepository,
    @Inject(SCENARIO_REPOSITORY) private readonly _scenarioRepository: IScenarioRepository,
    @Inject(SCENE_PARTNER_AI_SERVICE) private readonly _aiService: IScenePartnerAiService,
    @Inject(SCENE_PARTNER_SUBSCRIPTION_FACADE) private readonly _subscriptionFacade: IScenePartnerSubscriptionFacade,
    @Inject(USER_CONTEXT_FACADE) private readonly _userContextFacade: IUserContextFacade,
    @Inject(AI_FEATURES_SETTINGS_FACADE) private readonly _aiFeaturesSettingsFacade: IAiFeaturesSettingsFacade,
  ) {}

  async execute(userId: string, dto: StartSceneSessionDto): Promise<SceneSessionResponseDto> {
    // 1. AI Feature & Simulation Mode Policy Check
    const aiPolicy = await this._aiFeaturesSettingsFacade.getAiFeaturesPolicy();
    if (!aiPolicy.scenePartnerEnabled) {
      throw new DomainException(ErrorCode.FORBIDDEN, SCENE_PARTNER_ERROR_MESSAGES.SCENE_PARTNER_DISABLED);
    }
    if (dto.simulationType === SimulationType.GENERIC && !aiPolicy.allowGenericSimulation) {
      throw new DomainException(ErrorCode.FORBIDDEN, SCENE_PARTNER_ERROR_MESSAGES.GENERIC_SIMULATION_DISABLED);
    }
    if (dto.simulationType === SimulationType.MATCH_BASED && !aiPolicy.allowMatchBasedSimulation) {
      throw new DomainException(ErrorCode.FORBIDDEN, SCENE_PARTNER_ERROR_MESSAGES.MATCH_BASED_SIMULATION_DISABLED);
    }

    // 2. Subscription Check (Premium Feature Gating)
    const isEntitled = await this._subscriptionFacade.canStartSession(userId);
    if (!isEntitled) {
      throw new DomainException(ErrorCode.FORBIDDEN, SCENE_PARTNER_ERROR_MESSAGES.SUBSCRIPTION_REQUIRED);
    }

    // 2. Active Session Restriction (Single Active Session at a Time)
    const existingActiveSession = await this._sessionRepository.findActiveByUserId(userId);
    if (existingActiveSession) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SCENE_PARTNER_ERROR_MESSAGES.ACTIVE_SESSION_EXISTS);
    }

    // 3. Resolve Scenario
    let scenario: Scenario;
    if (dto.customPrompt && dto.customPrompt.trim().length > 0) {
      const trimmedPrompt = dto.customPrompt.trim();
      const trimmedTitle = dto.customTitle?.trim() || SCENE_PARTNER_POLICY.DEFAULT_CUSTOM_SCENARIO_TITLE;
      scenario = Scenario.createCustom({
        id: `${SCENE_PARTNER_POLICY.CUSTOM_SCENARIO_ID_PREFIX}${Date.now()}`,
        title: trimmedTitle,
        description: trimmedPrompt,
        promptContext: trimmedPrompt,
        creatorUserId: userId,
      });
    } else {
      if (!dto.scenarioId) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, SCENE_PARTNER_ERROR_MESSAGES.SCENARIO_REQUIRED);
      }
      const foundScenario = await this._scenarioRepository.findById(dto.scenarioId);
      if (!foundScenario || !foundScenario.isActive) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, SCENE_PARTNER_ERROR_MESSAGES.SCENARIO_REQUIRED);
      }
      scenario = foundScenario;
    }

    // 4. Resolve Simulation Context (User & Match Profiles)
    const simulationContext = await this._userContextFacade.buildSimulationContext(
      userId,
      scenario,
      dto.simulationType,
      dto.targetUserId,
    );

    // 5. Generate Opening Partner Greeting via AI
    const openingGreeting = await this._aiService.generateInitialGreeting(simulationContext);

    const isCoachingEnabled = aiPolicy.coachingModeEnabled ? (dto.isCoachingEnabled ?? true) : false;
    const maxDurationMinutes =
      Number.isFinite(aiPolicy.maxSessionDurationMinutes) && aiPolicy.maxSessionDurationMinutes > 0
        ? Math.floor(aiPolicy.maxSessionDurationMinutes)
        : SCENE_PARTNER_POLICY.DEFAULT_MAX_DURATION_MINUTES;

    // 6. Create Aggregate Root & Transition Lifecycle
    const session = SceneSession.create({
      userId,
      simulationType: dto.simulationType,
      scenarioId: scenario.id,
      scenarioTitle: scenario.title,
      scenarioCategory: scenario.category,
      scenarioPromptContext: scenario.promptContext,
      targetUserId: dto.targetUserId,
      isCoachingEnabled,
      maxDurationMinutes,
    });

    session.startSession(openingGreeting);

    // 7. Persist and Map Response
    const savedSession = await this._sessionRepository.create(session);
    return SceneSessionDtoMapper.toResponseDto(savedSession);
  }
}
