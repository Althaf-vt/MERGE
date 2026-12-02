import { Inject, Injectable } from "@nestjs/common";
import { IKycEscalationTaskRepository, KYC_ESCALATION_TASK_REPOSITORY } from "../../domain/interfaces/kyc-escalation-task-repository.interface";
import { KycEscalationTask } from "../../domain/entities/kyc-escalation-task.entity";
import { KycTaskStatus } from "../../domain/enums/kyc-task-status.enum";
import { KycReviewDecision } from "../../domain/enums/kyc-review-decision.enum";
import { ICreateKycEscalationTaskUseCase } from "../interfaces/create-kyc-task.use-case.interface";

@Injectable()
export class CreateKycEscalationTaskUseCase implements ICreateKycEscalationTaskUseCase {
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
            if (existingTask.taskStatus === KycTaskStatus.PENDING) {
                return;
            }

            if (existingTask.taskStatus === KycTaskStatus.RESUBMISSION_REQUESTED) {
                existingTask.reopenForReview(snapshot);
                await this._repository.update(existingTask);
                return;
            }
        }

        const task = new KycEscalationTask({
            targetUserId,
            ...snapshot,
            reviewDecision: KycReviewDecision.MANUAL_REVIEW,
        });

        await this._repository.create(task);
    }
}
