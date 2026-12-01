import { ErrorCode } from "../../../../shared/domain/enums/error-code.enum";
import { AggregateRoot } from "../../../../shared/domain/events/aggregate-root";
import { DomainException } from "../../../../shared/domain/exceptions/domain.exception";
import { ClaimStatus } from "../enums/claim-status.enum";
import { KycResubmissionReason } from "../enums/kyc-resubmission-reason.enum";
import { KycReviewDecision } from "../enums/kyc-review-decision.enum";
import { KycTaskStatus } from "../enums/kyc-task-status.enum";
import { KycEscalationApprovedDomainEvent, KycEscalationRejectedDomainEvent, KycEscalationResubmissionRequestedDomainEvent } from "../events/kyc-escalation.domain-events";
import { ClaimDetailsVO } from "../value-objects/claim-details.vo";
import { KycEscalationTaskProps, KycEscalationTaskSnapshot, KycTaskSubmissionSnapshot } from "../interfaces/kyc-escalation-task.types";
import { ADMIN_ERROR_MESSAGES } from "../constants/admin-error-messages.constant";

export class KycEscalationTask extends AggregateRoot {
    private _props: Required<KycEscalationTaskProps>;

    constructor(props: KycEscalationTaskProps) {
        super();
        this._props = {
            ...props,
            id: props.id ?? '',
            legalName: props.legalName ?? null,
            taskStatus: props.taskStatus ?? KycTaskStatus.PENDING,
            reviewDecision: props.reviewDecision ?? null,
            claimDetails: props.claimDetails ?? new ClaimDetailsVO(ClaimStatus.UNCLAIMED),
            rejectionReason: props.rejectionReason ?? undefined,
            resubmissionReasons: props.resubmissionReasons ?? undefined,
            resubmissionMessage: props.resubmissionMessage ?? null,
            resolvedAt: props.resolvedAt ?? null,
            createdAt: props.createdAt ?? new Date(),
            updatedAt: props.updatedAt ?? new Date(),
        } as Required<KycEscalationTaskProps>;
    }

    get id(): string { return this._props.id; }
    get targetUserId(): string { return this._props.targetUserId; }
    get documentType(): string { return this._props.documentType; }
    get issuingCountry(): string { return this._props.issuingCountry; }
    get kycSelfieUrl(): string { return this._props.kycSelfieUrl; }
    get uploadedDocumentUrl(): string { return this._props.uploadedDocumentUrl; }
    get livenessScore(): number { return this._props.livenessScore; }
    get faceMatchScore(): number { return this._props.faceMatchScore; }
    get legalName(): string | null | undefined { return this._props.legalName; }
    get taskStatus(): KycTaskStatus { return this._props.taskStatus; }
    get reviewDecision(): KycReviewDecision | null { return this._props.reviewDecision ?? null; }
    get claimDetails(): ClaimDetailsVO { return this._props.claimDetails; }
    get rejectionReason(): string | undefined { return this._props.rejectionReason ?? undefined; }
    get resubmissionReasons(): KycResubmissionReason[] | undefined { return this._props.resubmissionReasons; }
    get resubmissionMessage(): string | null { return this._props.resubmissionMessage; }
    get resolvedAt(): Date | null { return this._props.resolvedAt; }
    get createdAt(): Date { return this._props.createdAt; }
    get updatedAt(): Date { return this._props.updatedAt; }

    public claim(adminId: string): void {
        this._props.claimDetails = this._props.claimDetails.claim(adminId);
        this._markUpdatedAt();
    }

    public releaseClaim(adminId: string, isSuperAdmin: boolean): void {
        this._props.claimDetails = this._props.claimDetails.release(adminId, isSuperAdmin);
        this._markUpdatedAt();
    }

    public takeoverClaim(superAdminId: string): void {
        this._props.claimDetails = this._props.claimDetails.takeover(superAdminId);
        this._markUpdatedAt();
    }

    public approve(adminId: string, isSuperAdmin: boolean): void {
        this._props.claimDetails.validateCanAct(adminId, isSuperAdmin);

        this._props.taskStatus = KycTaskStatus.APPROVED;
        this._props.reviewDecision = KycReviewDecision.MANUAL_APPROVED;
        this._props.claimDetails = this._props.claimDetails.resolve();
        this._props.resolvedAt = new Date();
        this._markUpdatedAt();

        this.addDomainEvent(new KycEscalationApprovedDomainEvent(this.targetUserId, this.id, adminId));
    }

    public reject(adminId: string, isSuperAdmin: boolean, reason: string): void {
        this._props.claimDetails.validateCanAct(adminId, isSuperAdmin);

        if (!reason || reason.trim().length === 0) {
            throw new DomainException(ErrorCode.VALIDATION_FAILED, ADMIN_ERROR_MESSAGES.KYC_REJECTION_REASON_REQUIRED);
        }

        this._props.taskStatus = KycTaskStatus.REJECTED;
        this._props.reviewDecision = KycReviewDecision.MANUAL_REJECTED;
        this._props.rejectionReason = reason.trim();
        this._props.claimDetails = this._props.claimDetails.resolve();
        this._props.resolvedAt = new Date();
        this._markUpdatedAt();

        this.addDomainEvent(new KycEscalationRejectedDomainEvent(this.targetUserId, this.id, this._props.rejectionReason, adminId));
    }

    public requestResubmission(adminId: string, isSuperAdmin: boolean, reasons: KycResubmissionReason[], message?: string): void {
        this._props.claimDetails.validateCanAct(adminId, isSuperAdmin);

        if (!reasons || reasons.length === 0) {
            throw new DomainException(ErrorCode.VALIDATION_FAILED, ADMIN_ERROR_MESSAGES.KYC_RESUBMISSION_REASON_REQUIRED);
        }

        this._props.taskStatus = KycTaskStatus.RESUBMISSION_REQUESTED;
        this._props.reviewDecision = KycReviewDecision.RESUBMISSION_REQUESTED;
        this._props.resubmissionReasons = [...reasons];
        this._props.resubmissionMessage = message?.trim() || null;
        this._props.claimDetails = this._props.claimDetails.resolve();
        this._props.resolvedAt = new Date();
        this._markUpdatedAt();

        this.addDomainEvent(
            new KycEscalationResubmissionRequestedDomainEvent(
                this.targetUserId,
                this.id,
                this._props.resubmissionReasons,
                this._props.resubmissionMessage ?? undefined,
                adminId
            )
        );
    }

    /** Updates and resolves a task when the system auto-approves the user's KYC submission. */
    public markAutoApproved(snapshot: KycTaskSubmissionSnapshot): void {
        this._applySubmissionSnapshot(snapshot);
        this._props.taskStatus = KycTaskStatus.APPROVED;
        this._props.reviewDecision = KycReviewDecision.AUTO_APPROVED;
        this._props.claimDetails = new ClaimDetailsVO(ClaimStatus.RESOLVED);
        this._props.resolvedAt = new Date();
        this._markUpdatedAt();
    }

    /** Reopens a previously resubmission-requested task when a resubmission requires manual review. */
    public reopenForReview(snapshot: KycTaskSubmissionSnapshot): void {
        this._applySubmissionSnapshot(snapshot);
        this._props.taskStatus = KycTaskStatus.PENDING;
        this._props.reviewDecision = KycReviewDecision.MANUAL_REVIEW;
        this._props.claimDetails = new ClaimDetailsVO(ClaimStatus.UNCLAIMED);
        this._props.resolvedAt = null;
        this._markUpdatedAt();
    }

    private _applySubmissionSnapshot(snapshot: KycTaskSubmissionSnapshot): void {
        this._props.documentType = snapshot.documentType;
        this._props.issuingCountry = snapshot.issuingCountry;
        this._props.kycSelfieUrl = snapshot.kycSelfieUrl;
        this._props.uploadedDocumentUrl = snapshot.uploadedDocumentUrl;
        this._props.livenessScore = snapshot.livenessScore;
        this._props.faceMatchScore = snapshot.faceMatchScore;
        this._props.legalName = snapshot.legalName ?? null;
        this._props.rejectionReason = null;
        this._props.resubmissionReasons = [];
        this._props.resubmissionMessage = null;
    }

    private _markUpdatedAt(): void {
        this._props.updatedAt = new Date();
    }

    public toJSON(): KycEscalationTaskSnapshot {
        return {
            ...this._props,
            claimDetails: this._props.claimDetails.toJSON(),
        };
    }
}