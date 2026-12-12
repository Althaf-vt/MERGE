import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { AggregateRoot } from '../../../../shared/domain/events/aggregate-root';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { EmailVO } from '../../../../shared/domain/value-objects/email.vo';
import { SUPPORT_CLASSIFICATION_POLICY } from '../constants/support-classification.constant';
import { SUPPORT_ERROR_MESSAGES } from '../constants/support-error-messages.constant';
import {
  SUPPORT_CAPACITY_CONSUMING_STATUSES,
  SUPPORT_POLICY,
  SUPPORT_SLA_AGING_ELIGIBILITY,
  SUPPORT_SLA_MONITORED_STATUSES,
  SUPPORT_SUPERVISOR_ALERT_EPISODE,
  SUPPORT_TIMED_LIFECYCLE_SUMMARIES,
  SUPPORT_TIME_MS,
  SUPPORT_WAITING_USER_SLA_PRIORITY,
} from '../constants/support.constants';
import { SupportSupervisorAlertCondition } from '../enums/support-supervisor-alert.enum';
import {
  ClassificationStatus,
  SubmissionChannel,
  SupportClassificationAction,
  SupportRoutingPoolKey,
  SupportTopic,
  TicketAssignmentMethod,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '../enums/support.enums';
import { SupportClassificationOutcome } from '../interfaces/support-classification.types';
import { SupportSupervisorAlertOccurrence } from '../interfaces/support-supervisor-alert.types';
import {
  ApplyClassificationParams,
  ConfirmManualTriageParams,
  CreateSupportTicketParams,
  ResolveTicketParams,
  SlaWindowConfig,
  SupportTicketClassification,
  SupportTicketProps,
  SupportTicketRelatedEntityRef,
  SupportTicketSla,
  SupportTicketSlaBreachChanges,
  SupportTicketSnapshot,
} from '../interfaces/support-ticket.types';
import { AssignManualParams } from '../interfaces/ticket-assignment.types';
import { SupportClassificationRoutingPolicy } from '../policies/support-classification-routing.policy';
import { SupportPrioritySlaPolicy } from '../policies/support-priority-sla.policy';
import { SupportRoutingPoolPermissionsPolicy } from '../policies/support-routing-pool-permissions.policy';
import { SupportRoundRobinEligibilityVO } from '../value-objects/support-round-robin-eligibility.vo';
import { TicketAssignmentVO } from '../value-objects/ticket-assignment.vo';

export class SupportTicket extends AggregateRoot {
  private _props: SupportTicketProps;
  private _assignment: TicketAssignmentVO;

  private constructor(props: SupportTicketProps) {
    super();
    this._props = {
      ...props,
      classification: { ...props.classification },
      sla: { ...props.sla, slaFlags: { ...props.sla.slaFlags } },
      relatedEntityRef: props.relatedEntityRef ? { ...props.relatedEntityRef } : null,
    };
    this._assignment = TicketAssignmentVO.fromSnapshot(props.assignment);
  }

  public static create(params: CreateSupportTicketParams): SupportTicket {
    const now = params.now ?? new Date();
    const ticketCode = params.ticketCode.trim();
    const idempotencyKey = params.idempotencyKey.trim();
    const subject = params.subject.trim();
    const description = params.description.trim();

    if (!ticketCode)
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.TICKET_CODE_REQUIRED);
    if (!idempotencyKey)
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.IDEMPOTENCY_KEY_REQUIRED);
    if (!subject)
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.TICKET_SUBJECT_REQUIRED);
    if (subject.length > SUPPORT_POLICY.SUBJECT_MAX_LENGTH) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.TICKET_SUBJECT_TOO_LONG);
    }
    if (!description)
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.TICKET_DESCRIPTION_REQUIRED);
    if (description.length > SUPPORT_POLICY.DESCRIPTION_MAX_LENGTH) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.TICKET_DESCRIPTION_TOO_LONG);
    }

    const emailVo = new EmailVO(params.requesterEmail);
    const priority = params.initialPriority ?? TicketPriority.P3;
    const slaWindow = params.slaWindow ?? SupportPrioritySlaPolicy.slaWindowForPriority(priority);
    const assignment = TicketAssignmentVO.unassigned().toJSON();

    return new SupportTicket({
      id: params.id,
      ticketCode,
      userId: params.userId,
      requesterEmail: emailVo.getValue(),
      submissionChannel: params.submissionChannel,
      idempotencyKey,
      parentTicketId: params.parentTicketId ?? null,
      relatedEntityRef: params.relatedEntityRef ?? null,
      subject,
      description,
      status: TicketStatus.OPEN,
      assignment,
      classification: {
        status: ClassificationStatus.PENDING,
        topic: null,
        category: null,
        routingPool: null,
        confidence: null,
        safetyScore: null,
        urgentScore: null,
        severityScore: null,
        hintCategory: params.hintCategory ?? null,
        triagedByAdminId: null,
        triagedAt: null,
      },
      priority,
      effectivePriorityScore: SupportPrioritySlaPolicy.baseScoreForPriority(priority),
      isEscalated: priority === TicketPriority.P0,
      sla: {
        firstResponseDueAt: new Date(now.getTime() + slaWindow.firstResponseMinutes * SUPPORT_TIME_MS.MS_PER_MINUTE),
        resolutionDueAt: new Date(now.getTime() + slaWindow.resolutionMinutes * SUPPORT_TIME_MS.MS_PER_MINUTE),
        firstRespondedAt: null,
        slaBreached: false,
        slaFlags: { firstResponseBreachedAt: null, resolutionBreachedAt: null, agedAt: null },
      },
      resolutionSummary: null,
      messageCount: 1,
      lastMessageAt: now,
      resolvedAt: null,
      reopenedAt: null,
      closedAt: null,
      version: SUPPORT_POLICY.INITIAL_VERSION,
      createdAt: now,
      updatedAt: now,
    });
  }

  public static restore(snapshot: SupportTicketSnapshot): SupportTicket {
    return new SupportTicket(snapshot);
  }

  get id(): string | undefined {
    return this._props.id;
  }
  get ticketCode(): string {
    return this._props.ticketCode;
  }
  get userId(): string | null {
    return this._props.userId;
  }
  get requesterEmail(): string {
    return this._props.requesterEmail;
  }
  get submissionChannel(): SubmissionChannel {
    return this._props.submissionChannel;
  }
  get idempotencyKey(): string {
    return this._props.idempotencyKey;
  }
  get parentTicketId(): string | null {
    return this._props.parentTicketId;
  }
  get relatedEntityRef(): SupportTicketRelatedEntityRef | null {
    return this._props.relatedEntityRef ? { ...this._props.relatedEntityRef } : null;
  }
  get subject(): string {
    return this._props.subject;
  }
  get description(): string {
    return this._props.description;
  }
  get status(): TicketStatus {
    return this._props.status;
  }
  get assignment(): TicketAssignmentVO {
    return this._assignment;
  }
  get classification(): SupportTicketClassification {
    return { ...this._props.classification };
  }
  get priority(): TicketPriority {
    return this._props.priority;
  }
  get effectivePriorityScore(): number {
    return this._props.effectivePriorityScore;
  }
  get isEscalated(): boolean {
    return this._props.isEscalated;
  }
  get sla(): SupportTicketSla {
    return { ...this._props.sla, slaFlags: { ...this._props.sla.slaFlags } };
  }
  get resolutionSummary(): string | null {
    return this._props.resolutionSummary;
  }
  get messageCount(): number {
    return this._props.messageCount;
  }
  get lastMessageAt(): Date {
    return new Date(this._props.lastMessageAt);
  }
  get resolvedAt(): Date | null {
    return this._props.resolvedAt ? new Date(this._props.resolvedAt) : null;
  }
  get reopenedAt(): Date | null {
    return this._props.reopenedAt ? new Date(this._props.reopenedAt) : null;
  }
  get closedAt(): Date | null {
    return this._props.closedAt ? new Date(this._props.closedAt) : null;
  }
  get version(): number {
    return this._props.version;
  }
  get createdAt(): Date {
    return new Date(this._props.createdAt);
  }
  get updatedAt(): Date {
    return new Date(this._props.updatedAt);
  }

  public isTerminal(): boolean {
    return this._props.status === TicketStatus.RESOLVED || this._props.status === TicketStatus.CLOSED;
  }

  public isOwnedByUser(userId: string): boolean {
    return this._props.userId !== null && this._props.userId === userId.trim();
  }

  public isRequestedByEmail(email: string): boolean {
    return this._props.requesterEmail === email.trim().toLowerCase();
  }

  public assertRequestedByEmail(email: string): void {
    if (!this.isRequestedByEmail(email)) {
      throw new DomainException(ErrorCode.FORBIDDEN, SUPPORT_ERROR_MESSAGES.TICKET_ACCESS_FORBIDDEN);
    }
  }

  public assertOwnedByUser(userId: string): void {
    if (!this.isOwnedByUser(userId)) {
      throw new DomainException(ErrorCode.FORBIDDEN, SUPPORT_ERROR_MESSAGES.TICKET_ACCESS_FORBIDDEN);
    }
  }

  public assertAcceptsUserReply(): void {
    if (this.isTerminal()) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SUPPORT_ERROR_MESSAGES.REPLY_NOT_ALLOWED_ON_TERMINAL_TICKET,
      );
    }
  }

  public assertValidFollowUpParent(userId: string | null, requesterEmail: string): void {
    const sameRequester = userId ? this.isOwnedByUser(userId) : this.isRequestedByEmail(requesterEmail);
    if (!sameRequester || this._props.status !== TicketStatus.CLOSED) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.PARENT_TICKET_INVALID);
    }
  }

  public canAdminAccess(permissions: readonly AdminPermission[], isSuperAdmin: boolean): boolean {
    if (isSuperAdmin) return true;
    if (this.requiresSafetyOversightForSupervisorAlerts()) {
      return permissions.includes(AdminPermission.SUPPORT_SAFETY_REVIEW);
    }
    return permissions.includes(AdminPermission.SUPPORT_VIEW);
  }

  public assertAdminCanAccess(permissions: readonly AdminPermission[], isSuperAdmin: boolean): void {
    if (!this.canAdminAccess(permissions, isSuperAdmin)) {
      throw new DomainException(
        ErrorCode.FORBIDDEN,
        this.requiresSafetyOversightForSupervisorAlerts()
          ? SUPPORT_ERROR_MESSAGES.SAFETY_REVIEW_PERMISSION_REQUIRED
          : SUPPORT_ERROR_MESSAGES.TICKET_ACCESS_FORBIDDEN,
      );
    }
  }

  public confirmManualTriage(params: ConfirmManualTriageParams): void {
    if (this.isTerminal()) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SUPPORT_ERROR_MESSAGES.TRIAGE_NOT_ALLOWED_ON_TERMINAL_TICKET,
      );
    }
    this.applyClassification({
      topic: params.topic,
      priority: params.priority,
      slaWindow: params.slaWindow,
      confidence: this._props.classification.confidence,
      safetyScore: this._props.classification.safetyScore,
      urgentScore: this._props.classification.urgentScore,
      severityScore: this._props.classification.severityScore,
      confirmedByAdminId: params.triagedByAdminId.trim(),
      now: params.now,
    });
  }

  public consumesAgentCapacity(): boolean {
    return this._assignment.isAssigned() && this.requiresAgentCapacity();
  }

  public requiresAgentCapacity(): boolean {
    return SUPPORT_CAPACITY_CONSUMING_STATUSES.includes(this._props.status);
  }

  public getManualAssignmentPermissions(): readonly AdminPermission[] {
    this._assertNonTerminal();
    const permissions = this.getAssignmentPermissions();
    if (!permissions) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.ASSIGNMENT_POOL_REQUIRED);
    }
    return permissions;
  }

  public getAssignmentPermissions(): readonly AdminPermission[] | null {
    const isP0 = this._props.priority === TicketPriority.P0;
    const poolKey = this.getAssignmentRoutingPool();
    if (!poolKey) return null;
    const permissions = SupportRoutingPoolPermissionsPolicy.requiredForPool(poolKey);
    return isP0 && poolKey !== SupportRoutingPoolKey.SAFETY
      ? [...permissions, AdminPermission.SUPPORT_SAFETY_REVIEW]
      : permissions;
  }

  public getAssignmentRoutingPool(): SupportRoutingPoolKey | null {
    const { classification, priority } = this._props;
    return classification.routingPool ?? (priority === TicketPriority.P0 ? SupportRoutingPoolKey.SAFETY : null);
  }

  public getRoundRobinRoutingPool(): SupportRoutingPoolKey | null {
    const { status: classificationStatus, routingPool } = this._props.classification;
    if (!routingPool) return null;

    const eligible = SupportRoundRobinEligibilityVO.forPool(routingPool).matches({
      ticketStatus: this._props.status,
      assignmentStatus: this._assignment.status,
      classificationStatus,
      priority: this._props.priority,
    });
    return eligible ? routingPool : null;
  }

  public getAssignedRoundRobinRoutingPool(): SupportRoutingPoolKey | null {
    if (this._assignment.assignmentMethod !== TicketAssignmentMethod.ROUND_ROBIN) return null;

    const { routingPool } = this._props.classification;
    if (!routingPool || !this.consumesAgentCapacity()) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SUPPORT_ERROR_MESSAGES.TICKET_NOT_ELIGIBLE_FOR_ROUND_ROBIN,
      );
    }
    return routingPool;
  }

  public applyClassification(params: ApplyClassificationParams): void {
    const now = params.now ?? new Date();
    const category = SupportClassificationRoutingPolicy.categoryForTopic(params.topic);
    const routingPool = SupportClassificationRoutingPolicy.poolForCategory(category);
    const isConfirmed = Boolean(params.confirmedByAdminId);

    this._props.classification = {
      ...this._props.classification,
      status: isConfirmed ? ClassificationStatus.CONFIRMED : ClassificationStatus.CLASSIFIED,
      topic: params.topic,
      category,
      routingPool,
      confidence: params.confidence,
      safetyScore: params.safetyScore,
      urgentScore: params.urgentScore,
      severityScore: params.severityScore,
      triagedByAdminId: params.confirmedByAdminId ?? null,
      triagedAt: isConfirmed ? now : null,
    };
    this._props.priority = params.priority;
    this._props.effectivePriorityScore = SupportPrioritySlaPolicy.baseScoreForPriority(params.priority);
    if (params.priority === TicketPriority.P0) this._props.isEscalated = true;
    this._props.sla.firstResponseDueAt = new Date(
      this._props.createdAt.getTime() + params.slaWindow.firstResponseMinutes * SUPPORT_TIME_MS.MS_PER_MINUTE,
    );
    this._props.sla.resolutionDueAt = new Date(
      this._props.createdAt.getTime() + params.slaWindow.resolutionMinutes * SUPPORT_TIME_MS.MS_PER_MINUTE,
    );
    this._props.updatedAt = now;
  }

  public markNeedsManualTriage(
    safetyScore: number | null = null,
    confidence: number | null = null,
    now: Date = new Date(),
  ): void {
    this._props.classification.status = ClassificationStatus.NEEDS_MANUAL_TRIAGE;
    this._props.classification.safetyScore = safetyScore;
    this._props.classification.confidence = confidence;
    this._props.updatedAt = now;
  }

  public escalateToSafetyP0(
    slaWindow: SlaWindowConfig = SupportPrioritySlaPolicy.slaWindowForPriority(TicketPriority.P0),
    now: Date = new Date(),
  ): void {
    this._props.priority = TicketPriority.P0;
    this._props.effectivePriorityScore = SupportPrioritySlaPolicy.baseScoreForPriority(TicketPriority.P0);
    this._props.isEscalated = true;
    this._props.classification.category = TicketCategory.SAFETY_AND_APPEALS;
    this._props.classification.routingPool = SupportRoutingPoolKey.SAFETY;
    this._props.sla.firstResponseDueAt = new Date(
      this._props.createdAt.getTime() + slaWindow.firstResponseMinutes * SUPPORT_TIME_MS.MS_PER_MINUTE,
    );
    this._props.sla.resolutionDueAt = new Date(
      this._props.createdAt.getTime() + slaWindow.resolutionMinutes * SUPPORT_TIME_MS.MS_PER_MINUTE,
    );
    this._props.updatedAt = now;
  }

  public escalateDeterministicSafetyRisk(
    suggestedTopic: SupportTopic | null,
    safetyScore: number,
    slaWindow: SlaWindowConfig = SupportPrioritySlaPolicy.slaWindowForPriority(TicketPriority.P0),
    now: Date = new Date(),
  ): void {
    this.applyClassification({
      topic: suggestedTopic ?? SupportTopic.SAFETY_URGENT_SAFETY,
      priority: TicketPriority.P0,
      slaWindow,
      confidence: 1,
      safetyScore,
      urgentScore: 1,
      severityScore: SUPPORT_CLASSIFICATION_POLICY.MAX_SEVERITY_SCORE,
      now,
    });
  }

  public applyClassificationOutcome(
    outcome: SupportClassificationOutcome,
    slaWindow: SlaWindowConfig,
    now: Date = new Date(),
  ): void {
    if (outcome.action === SupportClassificationAction.ESCALATE_P0) {
      this.escalateToSafetyP0(slaWindow, now);
      this.markNeedsManualTriage(outcome.safetyScore, outcome.confidence, now);
      return;
    }
    if (outcome.action === SupportClassificationAction.NEEDS_MANUAL_TRIAGE) {
      this.markNeedsManualTriage(outcome.safetyScore, outcome.confidence, now);
      return;
    }
    this.applyClassification({
      topic: outcome.topic,
      priority: outcome.priority,
      slaWindow,
      confidence: outcome.confidence,
      safetyScore: outcome.safetyScore,
      urgentScore: outcome.urgentScore,
      severityScore: outcome.severityScore,
      now,
    });
  }

  public assignRoundRobin(assigneeId: string, now: Date = new Date()): void {
    this._assertNonTerminal();
    const assignment = this._assignment.assignRoundRobin(assigneeId, now);
    if (this.getRoundRobinRoutingPool() === null) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        SUPPORT_ERROR_MESSAGES.TICKET_NOT_ELIGIBLE_FOR_ROUND_ROBIN,
      );
    }
    this._assignment = assignment;
    this._props.assignment = this._assignment.toJSON();
    this._props.updatedAt = now;
  }

  public assignManual(params: AssignManualParams): void {
    this._assertNonTerminal();
    this._assignment = this._assignment.assignManual(params);
    this._props.assignment = this._assignment.toJSON();
    this._props.updatedAt = params.assignedAt ?? new Date();
  }

  public releaseAssignment(now: Date = new Date()): void {
    this._assertNonTerminal();
    this._assignment = this._assignment.release();
    this._props.assignment = this._assignment.toJSON();
    this._props.updatedAt = now;
  }

  public startInvestigation(now: Date = new Date()): void {
    if (this._props.status !== TicketStatus.OPEN) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.INVALID_STATUS_TRANSITION);
    }
    this._props.status = TicketStatus.IN_PROGRESS;
    this._props.updatedAt = now;
  }

  public requestUserInformation(now: Date = new Date()): void {
    if (this.isTerminal() || this._props.status === TicketStatus.WAITING_FOR_USER) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.INVALID_STATUS_TRANSITION);
    }
    this._props.status = TicketStatus.WAITING_FOR_USER;
    this._props.updatedAt = now;
  }

  public resumeFromUserReply(now: Date = new Date()): void {
    if (this._props.status !== TicketStatus.WAITING_FOR_USER) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.INVALID_STATUS_TRANSITION);
    }
    this._props.status = TicketStatus.IN_PROGRESS;
    this._props.updatedAt = now;
  }

  public markWaitingForInternal(now: Date = new Date()): void {
    if (this._props.status !== TicketStatus.IN_PROGRESS) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.INVALID_STATUS_TRANSITION);
    }
    this._props.status = TicketStatus.WAITING_FOR_INTERNAL;
    this._props.updatedAt = now;
  }

  public recordFirstPublicAdminReply(now: Date = new Date()): void {
    if (!this._props.sla.firstRespondedAt) {
      this._props.sla.firstRespondedAt = now;
      this._props.updatedAt = now;
    }
  }

  public recordMessageActivity(now: Date = new Date()): void {
    this._props.messageCount += 1;
    this._props.lastMessageAt = now;
    this._props.updatedAt = now;
  }

  public recordSlaBreaches(now: Date = new Date()): SupportTicketSlaBreachChanges {
    const { status, priority, sla } = this._props;
    const monitored =
      SUPPORT_SLA_MONITORED_STATUSES.includes(status) ||
      (status === TicketStatus.WAITING_FOR_USER && priority === SUPPORT_WAITING_USER_SLA_PRIORITY);
    const firstResponseBreached =
      monitored && !sla.firstRespondedAt && !sla.slaFlags.firstResponseBreachedAt && sla.firstResponseDueAt <= now;
    const resolutionBreached = monitored && !sla.slaFlags.resolutionBreachedAt && sla.resolutionDueAt <= now;

    if (firstResponseBreached) sla.slaFlags.firstResponseBreachedAt = now;
    if (resolutionBreached) sla.slaFlags.resolutionBreachedAt = now;
    if (firstResponseBreached || resolutionBreached) {
      sla.slaBreached = true;
      this._props.updatedAt = now;
    }
    return { firstResponseBreached, resolutionBreached };
  }

  public getSupervisorAlertOccurrences(): SupportSupervisorAlertOccurrence[] {
    const { createdAt, reopenedAt, priority, sla } = this._props;
    const initialEpisode = `${SUPPORT_SUPERVISOR_ALERT_EPISODE.INITIAL}:${createdAt.toISOString()}`;
    const occurrences: SupportSupervisorAlertOccurrence[] = [];

    if (priority === TicketPriority.P0) {
      occurrences.push({ condition: SupportSupervisorAlertCondition.P0_ESCALATION, episodeKey: initialEpisode });
    }
    if (sla.slaFlags.firstResponseBreachedAt) {
      occurrences.push({
        condition: SupportSupervisorAlertCondition.FIRST_RESPONSE_BREACH,
        episodeKey: initialEpisode,
      });
    }
    if (sla.slaFlags.resolutionBreachedAt) {
      const resolutionEpisode = reopenedAt
        ? `${SUPPORT_SUPERVISOR_ALERT_EPISODE.REOPENED}:${reopenedAt.toISOString()}`
        : initialEpisode;
      occurrences.push({ condition: SupportSupervisorAlertCondition.RESOLUTION_BREACH, episodeKey: resolutionEpisode });
    }
    return occurrences;
  }

  public getRecordedBreachAlertOccurrences(
    breaches: SupportTicketSlaBreachChanges,
  ): SupportSupervisorAlertOccurrence[] {
    return this.getSupervisorAlertOccurrences().filter(
      (occurrence) =>
        (breaches.firstResponseBreached &&
          occurrence.condition === SupportSupervisorAlertCondition.FIRST_RESPONSE_BREACH) ||
        (breaches.resolutionBreached && occurrence.condition === SupportSupervisorAlertCondition.RESOLUTION_BREACH),
    );
  }

  public requiresSafetyOversightForSupervisorAlerts(): boolean {
    const { priority, isEscalated, classification } = this._props;
    return (
      priority === TicketPriority.P0 ||
      isEscalated ||
      classification.category === TicketCategory.SAFETY_AND_APPEALS ||
      classification.routingPool === SupportRoutingPoolKey.SAFETY
    );
  }

  public applySlaPriorityAging(now: Date = new Date()): boolean {
    if (!this.isDueForSlaPriorityAging(now)) return false;
    this._props.effectivePriorityScore = Math.min(
      SupportPrioritySlaPolicy.baseScoreForPriority(TicketPriority.P1),
      this._props.effectivePriorityScore + SUPPORT_POLICY.PRIORITY_AGING_SCORE_BUMP,
    );
    this._props.sla.slaFlags.agedAt = now;
    this._props.updatedAt = now;
    return true;
  }

  public isDueForSlaPriorityAging(now: Date): boolean {
    const { status, priority } = this._props;
    const eligibility = SUPPORT_SLA_AGING_ELIGIBILITY;
    if (
      this._assignment.status !== eligibility.assignmentStatus ||
      status !== eligibility.status ||
      !eligibility.priorities.some((eligiblePriority) => eligiblePriority === priority) ||
      this._props.sla.slaFlags.agedAt
    ) {
      return false;
    }
    const anchor = this._props.reopenedAt ?? this._props.createdAt;
    const totalWindowMs = this._props.sla.resolutionDueAt.getTime() - anchor.getTime();
    return (
      totalWindowMs > 0 && now.getTime() - anchor.getTime() >= totalWindowMs * SUPPORT_POLICY.SLA_AGING_THRESHOLD_RATIO
    );
  }

  public resolve(params: ResolveTicketParams): void {
    if (this.isTerminal()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.INVALID_STATUS_TRANSITION);
    }
    const summary = params.resolutionSummary.trim();
    if (!summary) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.RESOLUTION_SUMMARY_REQUIRED);
    }
    const now = params.now ?? new Date();
    this._props.status = TicketStatus.RESOLVED;
    this._props.resolutionSummary = summary;
    this._props.resolvedAt = now;
    this._props.updatedAt = now;
  }

  public resolveAfterUserInactivity(cutoff: Date, now: Date): boolean {
    if (this._props.status !== TicketStatus.WAITING_FOR_USER || this._props.lastMessageAt > cutoff) {
      return false;
    }

    this.resolve({ resolutionSummary: SUPPORT_TIMED_LIFECYCLE_SUMMARIES.RESOLVED_FOR_INACTIVITY, now });
    return true;
  }

  public closeAfterResolutionTimeout(cutoff: Date, now: Date): boolean {
    const { status, resolvedAt } = this._props;
    if (status !== TicketStatus.RESOLVED || !resolvedAt || resolvedAt > cutoff) {
      return false;
    }

    this.close(now);
    return true;
  }

  public reopen(slaWindow: SlaWindowConfig, now: Date = new Date()): void {
    if (this._props.status !== TicketStatus.RESOLVED || !this._props.resolvedAt) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.REOPEN_ONLY_FROM_RESOLVED);
    }
    const maxReopenMs = SUPPORT_POLICY.REOPEN_WINDOW_DAYS * SUPPORT_TIME_MS.MS_PER_DAY;
    if (now.getTime() - this._props.resolvedAt.getTime() > maxReopenMs) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.REOPEN_WINDOW_EXPIRED);
    }
    this._props.status = TicketStatus.OPEN;
    this._props.reopenedAt = now;
    this._props.resolvedAt = null;
    this._props.sla.resolutionDueAt = new Date(
      now.getTime() + slaWindow.resolutionMinutes * SUPPORT_TIME_MS.MS_PER_MINUTE,
    );
    this._props.sla.slaFlags.resolutionBreachedAt = null;
    this._props.sla.slaFlags.agedAt = null;
    this._props.sla.slaBreached = this._props.sla.slaFlags.firstResponseBreachedAt !== null;
    this._props.effectivePriorityScore = SupportPrioritySlaPolicy.baseScoreForPriority(this._props.priority);
    this._props.updatedAt = now;
  }

  public close(now: Date = new Date()): void {
    if (this._props.status !== TicketStatus.RESOLVED) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.CLOSE_ONLY_FROM_RESOLVED);
    }
    this._props.status = TicketStatus.CLOSED;
    this._props.closedAt = now;
    this._props.updatedAt = now;
  }

  private _assertNonTerminal(): void {
    if (this.isTerminal()) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, SUPPORT_ERROR_MESSAGES.CANNOT_ASSIGN_TERMINAL_TICKET);
    }
  }

  public toJSON(): SupportTicketSnapshot {
    return {
      ...this._props,
      assignment: this._assignment.toJSON(),
      classification: { ...this._props.classification },
      sla: { ...this._props.sla, slaFlags: { ...this._props.sla.slaFlags } },
      relatedEntityRef: this._props.relatedEntityRef ? { ...this._props.relatedEntityRef } : null,
      lastMessageAt: new Date(this._props.lastMessageAt),
      resolvedAt: this._props.resolvedAt ? new Date(this._props.resolvedAt) : null,
      reopenedAt: this._props.reopenedAt ? new Date(this._props.reopenedAt) : null,
      closedAt: this._props.closedAt ? new Date(this._props.closedAt) : null,
      createdAt: new Date(this._props.createdAt),
      updatedAt: new Date(this._props.updatedAt),
    };
  }
}
