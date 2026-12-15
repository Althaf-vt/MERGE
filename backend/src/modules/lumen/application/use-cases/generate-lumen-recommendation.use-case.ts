import { Inject, Injectable, Logger } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { SubscriptionEntitlement } from '../../../../shared/domain/enums/subscription-entitlement.enum';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import {
  BILLING_SUBSCRIPTION_FACADE,
  IBillingSubscriptionFacade,
} from '../../../billing/application/interfaces/billing-facades.interface';
import {
  DISCOVERY_FACADE,
  IDiscoveryFacade,
} from '../../../discovery/application/interfaces/discovery-facade.interface';
import {
  ISystemSettingsFacade,
  SYSTEM_SETTINGS_FACADE,
} from '../../../system-settings/application/interfaces/system-settings-facade.interface';
import {
  IPublicProfileFacade,
  PUBLIC_PROFILE_FACADE,
} from '../../../users/application/interfaces/public-profile-facade.interface';
import { IUserLumenFacade, USER_LUMEN_FACADE } from '../../../users/application/interfaces/user-lumen-facade.interface';
import { LUMEN_POLICY, LUMEN_TIME_CONSTANTS } from '../../domain/constants/lumen.constants';
import { LumenActivityLog } from '../../domain/entities/lumen-activity-log.entity';
import { LumenRecommendation } from '../../domain/entities/lumen-recommendation.entity';
import { LumenActivityEventType, LumenRecommendationStatus } from '../../domain/enums/lumen.enums';
import {
  ILumenActivityLogRepository,
  LUMEN_ACTIVITY_LOG_REPOSITORY,
} from '../../domain/interfaces/lumen-activity-log-repository.interface';
import {
  ILumenRecommendationRepository,
  LUMEN_RECOMMENDATION_REPOSITORY,
} from '../../domain/interfaces/lumen-recommendation-repository.interface';
import { LumenReverseFitPolicy } from '../../domain/policies/lumen-reverse-fit.policy';
import { LumenSchedulePolicy } from '../../domain/policies/lumen-schedule.policy';
import { LumenPromptScrubber } from '../../domain/utils/lumen-prompt-scrubber.util';
import { LUMEN_APPLICATION_CONSTANTS } from '../constants/lumen-application.constants';
import { ILumenAiService, LUMEN_AI_SERVICE } from '../interfaces/lumen-ai-service.interface';
import {
  GenerateLumenRecommendationInput,
  GenerateLumenRecommendationResult,
  IGenerateLumenRecommendationUseCase,
} from '../interfaces/lumen-scheduler.use-cases.interface';

function isMongoDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === LUMEN_APPLICATION_CONSTANTS.MONGO_DUPLICATE_KEY_ERROR_CODE
  );
}

@Injectable()
export class GenerateLumenRecommendationUseCase implements IGenerateLumenRecommendationUseCase {
  private readonly _logger = new Logger(GenerateLumenRecommendationUseCase.name);

  constructor(
    @Inject(USER_LUMEN_FACADE) private readonly _userLumenFacade: IUserLumenFacade,
    @Inject(SYSTEM_SETTINGS_FACADE) private readonly _systemSettingsFacade: ISystemSettingsFacade,
    @Inject(BILLING_SUBSCRIPTION_FACADE) private readonly _billingFacade: IBillingSubscriptionFacade,
    @Inject(DISCOVERY_FACADE) private readonly _discoveryFacade: IDiscoveryFacade,
    @Inject(PUBLIC_PROFILE_FACADE) private readonly _publicProfileFacade: IPublicProfileFacade,
    @Inject(LUMEN_AI_SERVICE) private readonly _lumenAiService: ILumenAiService,
    @Inject(LUMEN_RECOMMENDATION_REPOSITORY) private readonly _recommendationRepository: ILumenRecommendationRepository,
    @Inject(LUMEN_ACTIVITY_LOG_REPOSITORY) private readonly _activityLogRepository: ILumenActivityLogRepository,
  ) {}

  async execute(input: GenerateLumenRecommendationInput): Promise<GenerateLumenRecommendationResult> {
    const now = input.now ?? new Date();
    const [aiPolicy, notificationPolicy] = await Promise.all([
      this._systemSettingsFacade.getAiFeaturesPolicy(),
      this._systemSettingsFacade.getNotificationPolicy(),
    ]);

    if (!aiPolicy.lumenEnabled) {
      return {
        generated: false,
        recommendationId: null,
        reason: LUMEN_APPLICATION_CONSTANTS.OUTCOME_REASONS.GLOBALLY_DISABLED,
      };
    }

    const schedule = await this._userLumenFacade.getUserLumenSchedule(input.userId);
    if (
      !schedule ||
      !schedule.isAccountActive ||
      !schedule.isKycApproved ||
      !schedule.castingDirectorCompleted ||
      !schedule.lumenEnabled
    ) {
      return {
        generated: false,
        recommendationId: null,
        reason: LUMEN_APPLICATION_CONSTANTS.OUTCOME_REASONS.USER_NOT_ELIGIBLE,
      };
    }

    const dormantCutoff = new Date(
      now.getTime() - LUMEN_POLICY.DORMANT_USER_MAX_INACTIVE_DAYS * LUMEN_TIME_CONSTANTS.MS_PER_DAY,
    );
    if (!schedule.lastLogin || schedule.lastLogin < dormantCutoff) {
      return {
        generated: false,
        recommendationId: null,
        reason: LUMEN_APPLICATION_CONSTANTS.OUTCOME_REASONS.USER_DORMANT,
      };
    }

    const hasHighQuota = await this._billingFacade.hasEntitlement(
      input.userId,
      SubscriptionEntitlement.LUMEN_HIGH_QUOTA,
    );
    const targetQuota = hasHighQuota ? aiPolicy.lumenPremiumDailyQuota : aiPolicy.lumenFreeDailyQuota;

    const { localDate } = LumenSchedulePolicy.getLocalClockParts(now, schedule.timezone);
    const isNewLocalDay = localDate !== schedule.lastLumenResetLocalDate;
    const effectiveGeneratedToday = isNewLocalDay ? 0 : schedule.lumenRecommendationGeneratedToday;

    if (effectiveGeneratedToday >= targetQuota) {
      return {
        generated: false,
        recommendationId: null,
        reason: LUMEN_APPLICATION_CONSTANTS.OUTCOME_REASONS.DAILY_QUOTA_REACHED,
      };
    }

    const maxBacklog =
      aiPolicy.lumenMaxPendingBacklog > 0 ? aiPolicy.lumenMaxPendingBacklog : LUMEN_POLICY.MAX_PENDING_BACKLOG;
    const pendingCount = await this._recommendationRepository.countPendingForUser(input.userId);
    if (pendingCount >= maxBacklog) {
      await this._activityLogRepository.create(
        new LumenActivityLog({
          userId: input.userId,
          candidateId: null,
          eventType: LumenActivityEventType.SKIPPED_BACKLOG,
          metadata: { pendingCount, maxBacklog },
        }),
      );
      return {
        generated: false,
        recommendationId: null,
        reason: LUMEN_APPLICATION_CONSTANTS.OUTCOME_REASONS.PENDING_BACKLOG_FULL,
      };
    }

    const priorCandidateIds = await this._recommendationRepository.findCandidateIdsForUser(input.userId);
    const discoveryPool = await this._discoveryFacade.findVectorCandidatesForPreferences({
      userId: input.userId,
      limit: LUMEN_POLICY.DISCOVERY_CANDIDATE_POOL_LIMIT,
      applySavedLifestyleDefaults: true,
      extraExcludedIds: priorCandidateIds,
    });

    const selection = LumenReverseFitPolicy.selectBestMutualCandidate(
      discoveryPool.userContext,
      discoveryPool.candidates,
      (candidate) => this._discoveryFacade.doesProfileMatchPreferences(discoveryPool.userContext, candidate.preference),
    );

    if (!selection) {
      await this._activityLogRepository.create(
        new LumenActivityLog({
          userId: input.userId,
          candidateId: null,
          eventType: LumenActivityEventType.NO_ELIGIBLE_CANDIDATE,
          metadata: { poolSize: discoveryPool.candidates.length },
        }),
      );
      return {
        generated: false,
        recommendationId: null,
        reason: LUMEN_APPLICATION_CONSTANTS.OUTCOME_REASONS.NO_ELIGIBLE_CANDIDATE,
      };
    }

    const [viewerPublic, winnerPublic] = await Promise.all([
      this._publicProfileFacade.getPublicProfile(input.userId, { includeMatchOnlyMedical: false }),
      this._publicProfileFacade.getPublicProfile(selection.winner.id, { includeMatchOnlyMedical: false }),
    ]);

    if (!viewerPublic || !winnerPublic) {
      return {
        generated: false,
        recommendationId: null,
        reason: LUMEN_APPLICATION_CONSTANTS.OUTCOME_REASONS.PROFILE_UNAVAILABLE,
      };
    }

    const scrubbedViewer = LumenPromptScrubber.scrubProfile(viewerPublic);
    const scrubbedCandidate = LumenPromptScrubber.scrubProfile(winnerPublic);
    const deterministicHighlights = LumenPromptScrubber.computeDeterministicHighlights(
      scrubbedViewer,
      scrubbedCandidate,
    );

    const aiInsights = await this._lumenAiService.generateInsights({
      viewer: scrubbedViewer,
      candidate: scrubbedCandidate,
      matchScore: selection.winner.matchScore,
      deterministicHighlights,
      draftGenerationEnabled: aiPolicy.lumenDraftGenerationEnabled,
    });

    if (input.scheduledUtcHour !== undefined) {
      const slotClaimed = await this._userLumenFacade.claimLumenMatchSlot(
        input.userId,
        input.scheduledUtcHour,
        targetQuota,
      );
      if (!slotClaimed) {
        return {
          generated: false,
          recommendationId: null,
          reason: LUMEN_APPLICATION_CONSTANTS.OUTCOME_REASONS.SLOT_ALREADY_CLAIMED,
        };
      }
    }

    const quotaReserved = await this._userLumenFacade.incrementLumenGeneratedToday(input.userId, targetQuota);
    if (!quotaReserved) {
      return {
        generated: false,
        recommendationId: null,
        reason: LUMEN_APPLICATION_CONSTANTS.OUTCOME_REASONS.DAILY_QUOTA_REACHED,
      };
    }

    const expiryHours =
      aiPolicy.lumenRecommendationExpiryHours > 0
        ? aiPolicy.lumenRecommendationExpiryHours
        : LUMEN_POLICY.DEFAULT_EXPIRY_HOURS;
    const expiresAt = new Date(now.getTime() + expiryHours * LUMEN_TIME_CONSTANTS.MS_PER_HOUR);
    const recommendationCode = `${LUMEN_POLICY.RECOMMENDATION_CODE_PREFIX}-${localDate.replace(/-/g, '')}-${randomBytes(LUMEN_APPLICATION_CONSTANTS.RECOMMENDATION_CODE_RANDOM_BYTES).toString('hex').toUpperCase()}`;

    const recommendation = new LumenRecommendation({
      recommendationCode,
      userId: input.userId,
      candidateId: selection.winner.id,
      matchScore: selection.winner.matchScore,
      assessment: aiInsights.assessment,
      compatibilityHighlights: aiInsights.compatibilityHighlights,
      selectionReasons: aiInsights.selectionReasons,
      alignmentAreas: aiInsights.alignmentAreas,
      initialDraftMessage: aiInsights.draftMessage,
      aiFallbackUsed: aiInsights.aiFallbackUsed,
      modelUsed: aiInsights.modelUsed,
      status: LumenRecommendationStatus.PENDING,
      finalSentMessage: null,
      draftEdited: false,
      resultingConnectionId: null,
      isInstantMatch: false,
      actedAt: null,
      expiresAt,
      scheduledForLocalDate: localDate,
      scheduledUtcHour: input.scheduledUtcHour ?? now.getUTCHours(),
    });

    let saved: LumenRecommendation;
    try {
      saved = await this._recommendationRepository.create(recommendation);
    } catch (error: unknown) {
      if (isMongoDuplicateKeyError(error)) {
        this._logger.warn(
          `Duplicate Lumen recommendation skipped for user ${input.userId} and candidate ${selection.winner.id}`,
        );
        return {
          generated: false,
          recommendationId: null,
          reason: LUMEN_APPLICATION_CONSTANTS.OUTCOME_REASONS.DUPLICATE_CANDIDATE,
        };
      }
      this._logger.error(`Failed to persist Lumen recommendation for user ${input.userId}: ${getErrorMessage(error)}`);
      throw error;
    }

    await this._activityLogRepository.create(
      new LumenActivityLog({
        userId: input.userId,
        candidateId: selection.winner.id,
        eventType: LumenActivityEventType.GENERATED,
        metadata: {
          recommendationId: saved.id ?? null,
          matchScore: selection.winner.matchScore,
          aiFallbackUsed: aiInsights.aiFallbackUsed,
          remindersEnabled: notificationPolicy.recommendationRemindersEnabled,
        },
      }),
    );

    if (aiInsights.aiFallbackUsed) {
      await this._activityLogRepository.create(
        new LumenActivityLog({
          userId: input.userId,
          candidateId: selection.winner.id,
          eventType: LumenActivityEventType.AI_FALLBACK_USED,
          metadata: { recommendationId: saved.id ?? null },
        }),
      );
    }

    return {
      generated: true,
      recommendationId: saved.id ?? null,
      reason: LUMEN_APPLICATION_CONSTANTS.OUTCOME_REASONS.GENERATED,
    };
  }
}
