export type KycTaskStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'RESUBMISSION_REQUESTED';
export type ClaimStatus = 'UNCLAIMED' | 'CLAIMED' | 'RESOLVED';

export type KycReviewDecision =
    | 'AUTO_APPROVED'
    | 'AUTO_REJECTED'
    | 'MANUAL_REVIEW'
    | 'MANUAL_APPROVED'
    | 'MANUAL_REJECTED'
    | 'RESUBMISSION_REQUESTED';

export type KycResubmissionReason =
    | 'RETAKE_SELFIE'
    | 'UPLOAD_CORRECT_DOCUMENT'
    | 'COUNTRY_SELECTION_CORRECTION'
    | 'RETRY_LIVENESS_VERIFICATION'
    | 'OTHER';

export interface KycEscalationTask {
    id: string;
    targetUserId: string;
    documentType: string;
    issuingCountry: string;
    kycSelfieUrl: string;
    uploadedDocumentUrl: string;
    livenessScore: number;
    faceMatchScore: number;
    legalName?: string | null;
    taskStatus: KycTaskStatus;
    reviewDecision?: KycReviewDecision | null;
    claimStatus: ClaimStatus;
    claimedBy: string | null;
    rejectionReason?: string;
    resubmissionReasons?: KycResubmissionReason[];
    resubmissionMessage?: string | null;
    resolvedAt: string | null;
    createdAt: string;
}

export interface GetKycTasksQuery {
    page?: number;
    limit?: number;
    status?: KycTaskStatus;
    claimStatus?: ClaimStatus;
    claimedBy?: string;
    search?: string;
}

export interface RejectKycTaskPayload {
    id: string;
    reason: string;
}

export interface RequestKycResubmissionPayload {
    id: string;
    reasons: KycResubmissionReason[];
    message?: string;
}

export interface KycComparisonProps {
    kycSelfieUrl: string;
    uploadedDocumentUrl: string;
    faceMatchScore: number;
    livenessScore: number;
    documentType: string;
    issuingCountry: string;
    legalName?: string | null;
}

export interface KycResubmissionModalProps {
    isOpen: boolean;
    taskId: string;
    onClose: () => void;
    onSuccess?: () => void;
}

export interface KycReviewModalProps {
    isOpen: boolean;
    task: KycEscalationTask;
    currentAdminId: string;
    isSuperAdmin: boolean;
    onClose: () => void;
}
