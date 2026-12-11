import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { getErrorMessage } from '../../../../shared/domain/utils/error.util';
import {
  ISystemSettingsFacade,
  SYSTEM_SETTINGS_FACADE,
} from '../../../system-settings/application/interfaces/system-settings-facade.interface';
import { SUPPORT_ERROR_MESSAGES } from '../../domain/constants/support-error-messages.constant';
import { SupportTicketActivity } from '../../domain/entities/support-ticket-activity.entity';
import { SupportTicket } from '../../domain/entities/support-ticket.entity';
import {
  ClassificationStatus,
  SupportActivityType,
  SupportClassificationAction,
  SupportSenderType,
  TicketPriority,
} from '../../domain/enums/support.enums';
import {
  ClassifyTicketResult,
  TicketClassificationPrediction,
  TicketClassifierRequest,
} from '../../domain/interfaces/support-classification.types';
import {
  ISupportTicketActivityRepository,
  SUPPORT_TICKET_ACTIVITY_REPOSITORY,
} from '../../domain/interfaces/support-ticket-activity-repository.interface';
import {
  ISupportTicketRepository,
  SUPPORT_TICKET_REPOSITORY,
} from '../../domain/interfaces/support-ticket-repository.interface';
import { SlaWindowsByPriority } from '../../domain/interfaces/support-ticket.types';
import { SupportDeterministicSafetyPolicy } from '../../domain/policies/support-deterministic-safety.policy';
import { SupportPiiSanitizerPolicy } from '../../domain/policies/support-pii-sanitizer.policy';
import { SupportPrioritySlaPolicy } from '../../domain/policies/support-priority-sla.policy';
import { SupportPriorityPolicy } from '../../domain/policies/support-priority.policy';
import {
  ClassificationTransitionRecord,
  IClassifySupportTicketUseCase,
} from '../interfaces/classify-support-ticket.use-case.interface';
import {
  ISupportClassifierConfig,
  ITicketClassifierPort,
  SUPPORT_CLASSIFIER_CONFIG,
  TICKET_CLASSIFIER_PORT,
} from '../interfaces/ticket-classifier-port.interface';
import { SupportTicketDtoMapper } from '../mappers/support-ticket-dto.mapper';

@Injectable()
export class ClassifySupportTicketUseCase implements IClassifySupportTicketUseCase {
  private readonly _logger = new Logger(ClassifySupportTicketUseCase.name);

  constructor(
    @Inject(SUPPORT_TICKET_REPOSITORY) private readonly _ticketRepository: ISupportTicketRepository,
    @Inject(SUPPORT_TICKET_ACTIVITY_REPOSITORY) private readonly _activityRepository: ISupportTicketActivityRepository,
    @Inject(SYSTEM_SETTINGS_FACADE) private readonly _systemSettingsFacade: ISystemSettingsFacade,
    @Inject(TICKET_CLASSIFIER_PORT) private readonly _classifierPort: ITicketClassifierPort,
    @Optional() @Inject(SUPPORT_CLASSIFIER_CONFIG) private readonly _classifierConfig?: ISupportClassifierConfig,
  ) {}

  async execute(ticketId: string): Promise<ClassifyTicketResult> {
    const ticket = await this._ticketRepository.findById(ticketId);
    if (!ticket) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, SUPPORT_ERROR_MESSAGES.TICKET_NOT_FOUND);
    }
    if (ticket.classification.status !== ClassificationStatus.PENDING) {
      return SupportTicketDtoMapper.toClassificationResult(ticket, ticket.isEscalated, null);
    }

    const expectedVersion = ticket.version;
    const now = new Date();
    const { supportSlaDefaults } = await this._systemSettingsFacade.getSupportPolicy();
    const transition = await this._evaluateTicket(ticket, ticketId, supportSlaDefaults, now);

    const saved = await this._ticketRepository.saveWithOptimisticLock(ticket, expectedVersion);
    await this._activityRepository.append(
      SupportTicketActivity.create({
        ticketId: saved.id ?? ticket.id ?? '',
        activityType: transition.activityType,
        actorType: SupportSenderType.SYSTEM,
        summary: transition.summary,
        metadata: transition.metadata,
        now: saved.updatedAt,
      }),
    );

    return SupportTicketDtoMapper.toClassificationResult(saved, saved.isEscalated, transition.source);
  }

  private async _evaluateTicket(
    ticket: SupportTicket,
    ticketId: string,
    slaDefaults: SlaWindowsByPriority,
    now: Date,
  ): Promise<ClassificationTransitionRecord> {
    const safety = SupportDeterministicSafetyPolicy.assess(ticket.subject, ticket.description);
    if (safety.isCriticalRisk) {
      const slaWindow = SupportPrioritySlaPolicy.slaWindowForPriority(TicketPriority.P0, slaDefaults);
      ticket.escalateDeterministicSafetyRisk(safety.suggestedTopic, safety.safetyScore, slaWindow, now);
      return {
        activityType: SupportActivityType.CLASSIFICATION_APPLIED,
        summary: safety.reason ?? SUPPORT_ERROR_MESSAGES.DETERMINISTIC_SAFETY_ESCALATION,
        metadata: {
          ruleKey: safety.matchedRuleKey,
          topic: ticket.classification.topic,
          priority: TicketPriority.P0,
          deterministicSafetyEscalation: true,
        },
        source: null,
      };
    }

    const sanitization = SupportPiiSanitizerPolicy.sanitize(ticket.subject, ticket.description);
    if (!sanitization.safeToSendExternally) {
      ticket.markNeedsManualTriage(null, null, now);
      return {
        activityType: SupportActivityType.MANUAL_TRIAGE_REQUIRED,
        summary: SUPPORT_ERROR_MESSAGES.UNSAFE_EXTERNAL_AI_PAYLOAD,
        metadata: {
          containsHighRiskSensitiveData: sanitization.containsHighRiskSensitiveData,
          redactionCount: sanitization.redactionCount,
        },
        source: null,
      };
    }

    const prediction = await this._classifySafely({
      ticketId: ticket.id ?? ticketId,
      ticketCode: ticket.ticketCode,
      sanitizedSubject: sanitization.sanitizedSubject,
      sanitizedDescription: sanitization.sanitizedDescription,
      submissionChannel: ticket.submissionChannel,
      hintCategory: ticket.classification.hintCategory,
    });
    if (!prediction) {
      ticket.markNeedsManualTriage(null, null, now);
      return {
        activityType: SupportActivityType.MANUAL_TRIAGE_REQUIRED,
        summary: SUPPORT_ERROR_MESSAGES.CLASSIFIER_UNAVAILABLE,
        metadata: { redactionCount: sanitization.redactionCount },
        source: null,
      };
    }

    const outcome = SupportPriorityPolicy.evaluate(prediction, this._classifierConfig);
    ticket.applyClassificationOutcome(
      outcome,
      SupportPrioritySlaPolicy.slaWindowForPriority(outcome.priority, slaDefaults),
      now,
    );
    return {
      activityType:
        outcome.action === SupportClassificationAction.CLASSIFIED
          ? SupportActivityType.CLASSIFICATION_APPLIED
          : SupportActivityType.MANUAL_TRIAGE_REQUIRED,
      summary: outcome.reason,
      metadata: {
        source: prediction.source,
        model: prediction.model,
        topic: outcome.topic,
        priority: outcome.priority,
        confidence: outcome.confidence,
        safetyScore: outcome.safetyScore,
        redactionCount: sanitization.redactionCount,
      },
      source: prediction.source,
    };
  }

  private async _classifySafely(request: TicketClassifierRequest): Promise<TicketClassificationPrediction | null> {
    try {
      return await this._classifierPort.classify(request);
    } catch (error: unknown) {
      this._logger.warn(`Ticket classification failed for ${request.ticketCode}: ${getErrorMessage(error)}`);
      return null;
    }
  }
}
