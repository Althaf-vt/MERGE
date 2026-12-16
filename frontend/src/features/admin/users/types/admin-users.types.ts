import type { ApiResponse } from '../../../../shared/types/api-response.types';

export type AdminUserStatus = 'ACTIVE' | 'SUSPENDED' | 'BANNED' | 'DELETED';
export type SuspensionUnit = 'HOURS' | 'DAYS';

export interface AdminUserDto {
    id: string;
    email: string;
    legalName?: string | null;
    displayName?: string | null;
    accountStatus: AdminUserStatus;
    kycCompleted: boolean;
    suspendedUntil: string | null;
    statusReason: string | null;
    createdAt: string;
}

export interface AdminUserDetailDto extends AdminUserDto {
    displayName: string | null;
    legalName: string | null;
    phoneNumber: string | null;
    isEmailVerified: boolean;
    authProvider: string;
    lastLogin: string | null;
    timezone: string;
    kycVerificationStatus: string;
    onboardingCompleted: boolean;
    onboardingStep: number;
    profileCompleted: boolean;
    castingDirectorCompleted: boolean;
    lumenEnabled: boolean;
    city: string | null;
    state: string | null;
    country: string | null;
    occupation: string | null;
}

export type UserActivityCategory = 'ALL' | 'BILLING' | 'REPORTS' | 'SUPPORT' | 'MODERATION' | 'VERIFICATION';

export type UserActivityItemType =
    | 'BILLING_TRANSACTION'
    | 'REPORT_FILED'
    | 'REPORTED_AGAINST'
    | 'SUPPORT_TICKET'
    | 'MODERATION_ACTION'
    | 'ADMIN_USER_AUDIT'
    | 'KYC_VERIFICATION'
    | 'PHOTO_VERIFICATION';

export interface GetUserActivityParams {
    userId: string;
    page?: number;
    limit?: number;
    category?: UserActivityCategory;
}

export interface UserActivityBillingSummaryDto {
    planId: string | null;
    subscriptionStatus: string | null;
    currentPeriodEnd: string | null;
    autoRenew: boolean | null;
    creditBalance: number;
}

export interface UserActivityItemDto {
    id: string;
    category: Exclude<UserActivityCategory, 'ALL'>;
    itemType: UserActivityItemType;
    title: string;
    summary: string;
    status: string;
    referenceCode: string | null;
    environment: string | null;
    metadata: Record<string, unknown> | null;
    createdAt: string;
}

export interface UserActivityResponseDto {
    billingSummary: UserActivityBillingSummaryDto | null;
    items: UserActivityItemDto[];
    total: number;
    page: number;
    limit: number;
}

export type PaginatedUsersResponse = ApiResponse<AdminUserDto[]>;

export interface GetUsersParams {
    page?: number;
    limit?: number;
    search?: string;
    status?: AdminUserStatus | '';
    kycStatus?: string;
}

export interface SuspendUserPayload {
    userId: string;
    duration: number;
    unit: SuspensionUnit;
    reason: string;
}

export interface ActionReasonPayload {
    userId: string;
    reason: string;
}

export interface UserActionModalProps {
    type: 'SUSPEND' | 'UNSUSPEND' | 'BAN' | 'UNBAN';
    userId: string;
    userEmail: string;
    onClose: () => void;
}
