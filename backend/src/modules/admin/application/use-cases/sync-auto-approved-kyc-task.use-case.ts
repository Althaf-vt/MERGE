import { Inject, Injectable } from "@nestjs/common";
import { IKycEscalationTaskRepository, KYC_ESCALATION_TASK_REPOSITORY } from "../../domain/interfaces/kyc-escalation-task-repository.interface";
import { KycEscalationTask } from "../../domain/entities/kyc-escalation-task.entity";
import { KycTaskStatus } from "../../domain/enums/kyc-task-status.enum";
import { KycReviewDecision } from "../../domain/enums/kyc-review-decision.enum";
import { ClaimStatus } from "../../domain/enums/claim-status.enum";
import { ClaimDetailsVO } from "../../domain/value-objects/claim-details.vo";
import { ISyncAutoApprovedKycTaskUseCase } from "../interfaces/sync-auto-approved-kyc-task.use-case.interface";

@Injectable()
export class SyncAutoApprovedKycTaskUseCase implements ISyncAutoApprovedKycTaskUseCase {
    constructor(
        @Inject(KYC_ESCALATION_TASK_REPOSITORY) private readonly _repository: IKycEscalationTaskRepository,
    ) { }

    async execute(
        targetUserId: string,
        documentType: string,
        issuingCountry: string,
        kycSelfieUrl: string,
        uploadedDocumentUrl: string,
        livenessScore: number,
        faceMatchScore: number,
        legalName?: string | null
    ): Promise<void> {
        const snapshot = {
            documentType,
            issuingCountry,
            kycSelfieUrl,
            uploadedDocumentUrl,
            livenessScore,
            faceMatchScore,
            legalName: legalName ?? null,
        };

        const existingTask = await this._repository.findLatestResubmissionOrPendingByUser(targetUserId);
        if (existingTask) {
            existingTask.markAutoApproved(snapshot);
            await this._repository.update(existingTask);
            return;
        }

        const task = new KycEscalationTask({
            targetUserId,
            ...snapshot,
            taskStatus: KycTaskStatus.APPROVED,
            reviewDecision: KycReviewDecision.AUTO_APPROVED,
            claimDetails: new ClaimDetailsVO(ClaimStatus.RESOLVED),
            resolvedAt: new Date(),
        });

        await this._repository.create(task);
    }
}
