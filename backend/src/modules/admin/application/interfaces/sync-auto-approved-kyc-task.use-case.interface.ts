export const SYNC_AUTO_APPROVED_KYC_TASK_USE_CASE = 'SYNC_AUTO_APPROVED_KYC_TASK_USE_CASE';

export interface ISyncAutoApprovedKycTaskUseCase {
    execute(
        targetUserId: string,
        documentType: string,
        issuingCountry: string,
        kycSelfieUrl: string,
        uploadedDocumentUrl: string,
        livenessScore: number,
        faceMatchScore: number,
        legalName?: string | null
    ): Promise<void>;
}
