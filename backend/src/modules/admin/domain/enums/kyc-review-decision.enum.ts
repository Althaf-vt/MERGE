export const KycReviewDecision = {
    AUTO_APPROVED: 'AUTO_APPROVED',
    AUTO_REJECTED: 'AUTO_REJECTED',
    MANUAL_REVIEW: 'MANUAL_REVIEW',
    MANUAL_APPROVED: 'MANUAL_APPROVED',
    MANUAL_REJECTED: 'MANUAL_REJECTED',
    RESUBMISSION_REQUESTED: 'RESUBMISSION_REQUESTED',
} as const;

export type KycReviewDecision = typeof KycReviewDecision[keyof typeof KycReviewDecision];
