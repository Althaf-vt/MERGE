import { Inject, Injectable, Logger } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import { IUserKycAutoApprovedEventPayload, KYC_ESCALATION_EVENTS } from "../../../../shared/domain/events/kyc-escalation-events.contract";
import { normalizeError } from "../../../../shared/domain/utils/error.util";
import { ISyncAutoApprovedKycTaskUseCase, SYNC_AUTO_APPROVED_KYC_TASK_USE_CASE } from "../interfaces/sync-auto-approved-kyc-task.use-case.interface";

@Injectable()
export class UserKycAutoApprovedListener {
    private readonly _logger = new Logger(UserKycAutoApprovedListener.name);

    constructor(
        @Inject(SYNC_AUTO_APPROVED_KYC_TASK_USE_CASE) private readonly _syncUseCase: ISyncAutoApprovedKycTaskUseCase,
    ) { }

    @OnEvent(KYC_ESCALATION_EVENTS.USER_KYC_AUTO_APPROVED, { async: true })
    async handle(event: IUserKycAutoApprovedEventPayload): Promise<void> {
        this._logger.log(`Received KYC auto-approved event for user ${event.targetUserId}`);

        try {
            await this._syncUseCase.execute(
                event.targetUserId,
                event.documentType,
                event.issuingCountry,
                event.kycSelfieUrl,
                event.uploadedDocumentUrl,
                event.livenessScore,
                event.faceMatchScore,
                event.legalName
            );
        } catch (error: unknown) {
            const { message, stack } = normalizeError(error);
            this._logger.error(
                `Failed to sync auto-approved KYC task for user ${event.targetUserId}: ${message}`,
                stack
            );
        }
    }
}
