import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { AggregateRoot } from '../../../../shared/domain/events/aggregate-root';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { REPORT_ERROR_MESSAGES } from '../constants/report-error-messages.constant';
import {
  REPORT_CRITICAL_SAFETY_KEYWORDS,
  REPORT_POLICY,
  REPORT_QUEUE_SCORING,
  REPORT_REASON_BASE_SEVERITY,
  REPORT_TIME_MS,
} from '../constants/report.constants';
import {
  ReportAiSignal,
  ReportClaimStatus,
  ReporterTrustTier,
  ReportReason,
  ReportSanctionAction,
  ReportSeverityRank,
  ReportSource,
  ReportStatus,
} from '../enums/report.enums';
import {
  CreateReportProps,
  ReportData,
  ReportEvidenceEntry,
  ReportResolution,
  ReportSnapshot,
} from '../interfaces/report.types';
import { ClaimDetailsVO } from '../value-objects/claim-details.vo';

export class Report extends AggregateRoot {
  private _data: ReportData;
  private _claimDetails: ClaimDetailsVO;

  private constructor(data: ReportData) {
    super();
    this._claimDetails = ClaimDetailsVO.fromSnapshot(data.claimDetails);
    this._data = {
      ...data,
      evidenceEntries: data.evidenceEntries.map((entry) => ({
        ...entry,
        submittedAt: new Date(entry.submittedAt.getTime()),
      })),
      claimDetails: this._claimDetails.toJSON(),
      resolution: data.resolution
        ? {
            ...data.resolution,
            resolvedAt: new Date(data.resolution.resolvedAt.getTime()),
          }
        : null,
      urgentAlertSentAt: data.urgentAlertSentAt ? new Date(data.urgentAlertSentAt.getTime()) : null,
      createdAt: new Date(data.createdAt.getTime()),
      updatedAt: new Date(data.updatedAt.getTime()),
    };
  }

  public static create(props: CreateReportProps): Report {
    const now = props.now ?? new Date();
    const reportCode = props.reportCode.trim();
    const reporterId = props.reporterId.trim();
    const reportedUserId = props.reportedUserId.trim();
    const sourceRefId = props.sourceRefId ? props.sourceRefId.trim() : null;
    const description = props.description ? props.description.trim() : null;
    const evidenceEntries = props.evidenceEntries ? [...props.evidenceEntries] : [];

    if (!reportCode) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.REPORT_CODE_REQUIRED);
    }
    if (!reporterId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.REPORTER_ID_REQUIRED);
    }
    if (!reportedUserId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.REPORTED_USER_ID_REQUIRED);
    }
    if (reporterId === reportedUserId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.SELF_REPORT_FORBIDDEN);
    }

    Report.validateSourceAndDescription(props.source, sourceRefId, props.reason, description);
    Report.validateEvidenceLimit(evidenceEntries.length);

    const severityRank = Report.computeBaselineSeverityRank(props.reason, description, props.distinctOpenReporterCount);
    const hasEvidenceOrCallContext = Report.hasEvidenceOrInteractionContext(
      props.source,
      sourceRefId,
      evidenceEntries.length,
      props.hasInteractionContext,
    );

    const queuePriorityScore = Report.computeQueuePriorityScore(
      severityRank,
      ReportAiSignal.NOT_EVALUATED,
      hasEvidenceOrCallContext,
      props.distinctOpenReporterCount,
      props.reporterTrustTier,
    );

    return new Report({
      id: props.id ?? '',
      reportCode,
      reporterId,
      reportedUserId,
      source: props.source,
      sourceRefId,
      reason: props.reason,
      description,
      evidenceEntries,
      severityRank,
      aiSignal: ReportAiSignal.NOT_EVALUATED,
      queuePriorityScore,
      reporterTrustTier: props.reporterTrustTier,
      urgentAlertSentAt: null,
      status: ReportStatus.PENDING,
      claimDetails: ClaimDetailsVO.unclaimed().toJSON(),
      resolution: null,
      version: REPORT_POLICY.INITIAL_VERSION,
      createdAt: now,
      updatedAt: now,
    });
  }

  public static reconstitute(data: ReportData): Report {
    return new Report(data);
  }

  public static computeBaselineSeverityRank(
    reason: ReportReason,
    description: string | null,
    distinctOpenReporterCount: number,
  ): ReportSeverityRank {
    let rank: ReportSeverityRank = REPORT_REASON_BASE_SEVERITY[reason];

    if ((reason === ReportReason.OTHER || reason === ReportReason.SPAM_OR_SOLICITATION) && description) {
      const normalized = description.toLowerCase();
      const hasCriticalKeyword = REPORT_CRITICAL_SAFETY_KEYWORDS.some((keyword) => normalized.includes(keyword));
      if (hasCriticalKeyword) {
        rank = ReportSeverityRank.CRITICAL;
      }
    }

    if (
      distinctOpenReporterCount >= REPORT_POLICY.REPEAT_OFFENDER_BUMP_THRESHOLD &&
      rank < ReportSeverityRank.CRITICAL
    ) {
      rank = Report.incrementSeverityRank(rank);
    }

    return rank;
  }

  private static incrementSeverityRank(rank: ReportSeverityRank): ReportSeverityRank {
    switch (rank) {
      case ReportSeverityRank.LOW:
        return ReportSeverityRank.MEDIUM;
      case ReportSeverityRank.MEDIUM:
        return ReportSeverityRank.HIGH;
      case ReportSeverityRank.HIGH:
      case ReportSeverityRank.CRITICAL:
        return ReportSeverityRank.CRITICAL;
    }
  }

  public static computeQueuePriorityScore(
    severityRank: ReportSeverityRank,
    aiSignal: ReportAiSignal,
    hasEvidenceOrCallContext: boolean,
    distinctOpenReporterCount: number,
    reporterTrustTier: ReporterTrustTier,
  ): number {
    const severityScore = severityRank * REPORT_QUEUE_SCORING.SEVERITY_MULTIPLIER;
    const aiWeight = REPORT_QUEUE_SCORING.AI_SIGNAL_WEIGHTS[aiSignal];
    const evidenceBonus = hasEvidenceOrCallContext ? REPORT_QUEUE_SCORING.EVIDENCE_OR_CALL_BONUS : 0;
    const repeatOffenderBonus = Math.min(
      Math.max(0, distinctOpenReporterCount) * REPORT_QUEUE_SCORING.DISTINCT_REPORTER_BONUS_PER_REPORT,
      REPORT_QUEUE_SCORING.MAX_DISTINCT_REPORTER_BONUS,
    );
    const trustAdjustment =
      reporterTrustTier === ReporterTrustTier.LOW_TRUST_REPORTER ? REPORT_QUEUE_SCORING.LOW_TRUST_REPORTER_PENALTY : 0;

    return severityScore + aiWeight + evidenceBonus + repeatOffenderBonus + trustAdjustment;
  }

  private static validateSourceAndDescription(
    source: ReportSource,
    sourceRefId: string | null,
    reason: ReportReason,
    description: string | null,
  ): void {
    const requiresInteractionRef =
      source === ReportSource.CHAT || source === ReportSource.AUDIO_CALL || source === ReportSource.VIDEO_CALL;
    if (requiresInteractionRef && !sourceRefId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.SOURCE_REF_ID_REQUIRED);
    }

    const requiresDescription =
      source === ReportSource.AUDIO_CALL || source === ReportSource.VIDEO_CALL || reason === ReportReason.OTHER;

    if (requiresDescription && (!description || description.length < REPORT_POLICY.DESCRIPTION_MIN_LENGTH)) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        REPORT_ERROR_MESSAGES.DESCRIPTION_REQUIRED_FOR_SOURCE_OR_REASON,
      );
    }

    if (description && description.length < REPORT_POLICY.DESCRIPTION_MIN_LENGTH) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.DESCRIPTION_TOO_SHORT);
    }

    if (description && description.length > REPORT_POLICY.DESCRIPTION_MAX_LENGTH) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.DESCRIPTION_TOO_LONG);
    }
  }

  private static hasEvidenceOrInteractionContext(
    source: ReportSource,
    sourceRefId: string | null,
    evidenceCount: number,
    explicitInteractionContext?: boolean,
  ): boolean {
    return (
      evidenceCount > 0 ||
      source === ReportSource.AUDIO_CALL ||
      source === ReportSource.VIDEO_CALL ||
      (source === ReportSource.CHAT && Boolean(sourceRefId)) ||
      Boolean(explicitInteractionContext)
    );
  }

  private static validateEvidenceLimit(count: number): void {
    if (count > REPORT_POLICY.MAX_EVIDENCE_PER_REPORT) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.TOO_MANY_EVIDENCE_ITEMS);
    }
  }

  private static validateModerationNote(note: string | null, required: boolean): string | null {
    const trimmed = note ? note.trim() : null;
    if (required && !trimmed) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.RESOLUTION_REASON_REQUIRED);
    }
    if (trimmed && trimmed.length > REPORT_POLICY.MODERATION_NOTE_MAX_LENGTH) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.MODERATION_NOTE_TOO_LONG);
    }
    return trimmed;
  }

  public get id(): string {
    return this._data.id;
  }

  public get reportCode(): string {
    return this._data.reportCode;
  }

  public get reporterId(): string {
    return this._data.reporterId;
  }

  public get reportedUserId(): string {
    return this._data.reportedUserId;
  }

  public get source(): ReportSource {
    return this._data.source;
  }

  public get sourceRefId(): string | null {
    return this._data.sourceRefId;
  }

  public get reason(): ReportReason {
    return this._data.reason;
  }

  public get description(): string | null {
    return this._data.description;
  }

  public get evidenceEntries(): readonly ReportEvidenceEntry[] {
    return this._data.evidenceEntries.map((entry) => ({
      ...entry,
      submittedAt: new Date(entry.submittedAt.getTime()),
    }));
  }

  public get severityRank(): ReportSeverityRank {
    return this._data.severityRank;
  }

  public get aiSignal(): ReportAiSignal {
    return this._data.aiSignal;
  }

  public get queuePriorityScore(): number {
    return this._data.queuePriorityScore;
  }

  public get reporterTrustTier(): ReporterTrustTier {
    return this._data.reporterTrustTier;
  }

  public get urgentAlertSentAt(): Date | null {
    return this._data.urgentAlertSentAt ? new Date(this._data.urgentAlertSentAt.getTime()) : null;
  }

  public get status(): ReportStatus {
    return this._data.status;
  }

  public get claimDetails(): ClaimDetailsVO {
    return this._claimDetails;
  }

  public get resolution(): ReportResolution | null {
    return this._data.resolution
      ? {
          ...this._data.resolution,
          resolvedAt: new Date(this._data.resolution.resolvedAt.getTime()),
        }
      : null;
  }

  public get version(): number {
    return this._data.version;
  }

  public get createdAt(): Date {
    return new Date(this._data.createdAt.getTime());
  }

  public get updatedAt(): Date {
    return new Date(this._data.updatedAt.getTime());
  }

  public appendEvidence(
    newEntries: readonly ReportEvidenceEntry[],
    candidateReason: ReportReason,
    distinctOpenReporterCount: number,
    now: Date = new Date(),
  ): void {
    if (this._data.status !== ReportStatus.PENDING || this._claimDetails.status !== ReportClaimStatus.UNCLAIMED) {
      throw new DomainException(ErrorCode.CONFLICT, REPORT_ERROR_MESSAGES.CANNOT_APPEND_CLAIMED_REPORT);
    }

    const combined = [...this._data.evidenceEntries, ...newEntries];
    Report.validateEvidenceLimit(combined.length);

    const candidateSeverity = Report.computeBaselineSeverityRank(
      candidateReason,
      this._data.description,
      distinctOpenReporterCount,
    );
    const upgradedSeverity = candidateSeverity > this._data.severityRank ? candidateSeverity : this._data.severityRank;

    const hasEvidenceOrCallContext = Report.hasEvidenceOrInteractionContext(
      this._data.source,
      this._data.sourceRefId,
      combined.length,
    );

    const updatedScore = Report.computeQueuePriorityScore(
      upgradedSeverity,
      this._data.aiSignal,
      hasEvidenceOrCallContext,
      distinctOpenReporterCount,
      this._data.reporterTrustTier,
    );

    this._data = {
      ...this._data,
      evidenceEntries: combined,
      severityRank: upgradedSeverity,
      queuePriorityScore: updatedScore,
      version: this._data.version + 1,
      updatedAt: new Date(now.getTime()),
    };
  }

  public applyAiTriage(
    aiSignal: ReportAiSignal,
    recommendedSeverityRank: ReportSeverityRank,
    distinctOpenReporterCount: number,
    now: Date = new Date(),
  ): void {
    if (this._data.status !== ReportStatus.PENDING) {
      return;
    }

    // AI guardrail: AI may upgrade hidden threats, never downgrade deterministic floor.
    const nextSeverity =
      recommendedSeverityRank > this._data.severityRank ? recommendedSeverityRank : this._data.severityRank;

    const hasEvidenceOrCallContext = Report.hasEvidenceOrInteractionContext(
      this._data.source,
      this._data.sourceRefId,
      this._data.evidenceEntries.length,
    );

    const updatedScore = Report.computeQueuePriorityScore(
      nextSeverity,
      aiSignal,
      hasEvidenceOrCallContext,
      distinctOpenReporterCount,
      this._data.reporterTrustTier,
    );

    this._data = {
      ...this._data,
      severityRank: nextSeverity,
      aiSignal,
      queuePriorityScore: updatedScore,
      version: this._data.version + 1,
      updatedAt: new Date(now.getTime()),
    };
  }

  public claim(adminId: string, now: Date = new Date(), claimExpiresAt: Date | null = null): void {
    if (this._data.status !== ReportStatus.PENDING) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.CANNOT_MODIFY_RESOLVED_REPORT);
    }

    this._claimDetails = this._claimDetails.claim(adminId, now, claimExpiresAt);
    this._data = {
      ...this._data,
      claimDetails: this._claimDetails.toJSON(),
      version: this._data.version + 1,
      updatedAt: new Date(now.getTime()),
    };
  }

  public releaseClaim(adminId: string, isSuperAdmin: boolean, now: Date = new Date()): void {
    if (this._data.status !== ReportStatus.PENDING) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.CANNOT_MODIFY_RESOLVED_REPORT);
    }

    this._claimDetails = this._claimDetails.release(adminId, isSuperAdmin);
    this._data = {
      ...this._data,
      claimDetails: this._claimDetails.toJSON(),
      version: this._data.version + 1,
      updatedAt: new Date(now.getTime()),
    };
  }

  public takeoverClaim(
    superAdminId: string,
    isSuperAdmin: boolean,
    now: Date = new Date(),
    claimExpiresAt: Date | null = null,
  ): void {
    if (this._data.status !== ReportStatus.PENDING) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.CANNOT_MODIFY_RESOLVED_REPORT);
    }

    this._claimDetails = this._claimDetails.takeover(superAdminId, isSuperAdmin, now, claimExpiresAt);
    this._data = {
      ...this._data,
      claimDetails: this._claimDetails.toJSON(),
      version: this._data.version + 1,
      updatedAt: new Date(now.getTime()),
    };
  }

  public dismissAsNoViolation(adminId: string, moderationNote: string | null, now: Date = new Date()): void {
    this.applyResolution(ReportStatus.DISMISSED_NO_VIOLATION, null, adminId, moderationNote, false, now);
  }

  public dismissAsFalseOrAbusive(adminId: string, moderationNote: string, now: Date = new Date()): void {
    this.applyResolution(ReportStatus.DISMISSED_FALSE_OR_ABUSIVE, null, adminId, moderationNote, true, now);
  }

  public resolveWithSanction(
    adminId: string,
    actionTaken: ReportSanctionAction,
    moderationNote: string,
    now: Date = new Date(),
  ): void {
    this.applyResolution(ReportStatus.ACTIONED, actionTaken, adminId, moderationNote, true, now);
  }

  private applyResolution(
    status: ReportStatus,
    actionTaken: ReportSanctionAction | null,
    adminId: string,
    moderationNote: string | null,
    noteRequired: boolean,
    now: Date,
  ): void {
    if (this._data.status !== ReportStatus.PENDING) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, REPORT_ERROR_MESSAGES.INVALID_RESOLUTION_TRANSITION);
    }
    this._claimDetails.validateCanResolve(adminId);
    const note = Report.validateModerationNote(moderationNote, noteRequired);
    this._claimDetails = this._claimDetails.resolve();
    this._data = {
      ...this._data,
      status,
      claimDetails: this._claimDetails.toJSON(),
      resolution: {
        actionTaken,
        moderationNote: note,
        resolvedByAdminId: adminId.trim(),
        resolvedAt: new Date(now.getTime()),
        parentResolutionReportId: null,
      },
      version: this._data.version + 1,
      updatedAt: new Date(now.getTime()),
    };
  }

  public isUrgentUnclaimed(now: Date = new Date()): boolean {
    if (
      this._data.status !== ReportStatus.PENDING ||
      this._claimDetails.status !== ReportClaimStatus.UNCLAIMED ||
      this._data.severityRank !== ReportSeverityRank.CRITICAL
    ) {
      return false;
    }
    const elapsedMinutes = (now.getTime() - this._data.createdAt.getTime()) / REPORT_TIME_MS.MS_PER_MINUTE;
    return elapsedMinutes >= REPORT_POLICY.CRITICAL_UNCLAIMED_SLA_MINUTES;
  }

  public toJSON(): ReportSnapshot {
    return {
      ...this._data,
      evidenceEntries: this.evidenceEntries,
      claimDetails: this._claimDetails.toJSON(),
      resolution: this.resolution,
      urgentAlertSentAt: this.urgentAlertSentAt,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
