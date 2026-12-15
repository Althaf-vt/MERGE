import type { WidgetItem } from '../../../../shared/types/ui.types';

export type AdminTheme = 'dark' | 'light';

export type DashboardWidgetKind =
    | 'runs'
    | 'health'
    | 'cost'
    | 'failures'
    | 'traces'
    | 'evals'
    | 'tools'
    | 'models'
    | 'connections'
    | 'chat'
    | 'casting'
    | 'adminTeam'
    | 'platformControls';

export type AdminDashboardTimeframe = '7d' | '14d' | '30d' | '90d';

export interface AdminDashboardFilterQuery {
    readonly timeframe?: AdminDashboardTimeframe;
    readonly from?: string;
    readonly to?: string;
}

export interface DashboardWidget extends WidgetItem {
    kind: DashboardWidgetKind;
}

export interface AdminDashboardKycHeatmapDayDto {
    readonly date: string;
    readonly label: string;
    readonly slots: readonly (number | null)[];
}

export interface AdminDashboardDailyCountDto {
    readonly date: string;
    readonly count: number;
}

export interface AdminDashboardUsersMetricsDto {
    readonly totalUsers: number;
    readonly activeUsers: number;
    readonly suspendedUsers: number;
    readonly bannedUsers: number;
    readonly kycVerifiedUsers: number;
    readonly kycHeatmap: readonly AdminDashboardKycHeatmapDayDto[];
    readonly dailySignups14d: readonly AdminDashboardDailyCountDto[];
}

export interface AdminDashboardQueueHealthPointDto {
    readonly date: string;
    readonly pendingCount: number;
}

export interface AdminDashboardModerationQueuesDto {
    readonly pendingPhotoVerifications: number;
    readonly pendingKycEscalations: number;
    readonly dailyQueueHistory30d: readonly AdminDashboardQueueHealthPointDto[];
}

export interface AdminDashboardScenePartnerMetricsDto {
    readonly totalScenarios: number;
    readonly activeScenarios: number;
    readonly totalSessions: number;
    readonly activeSessions: number;
}

export interface AdminDashboardSupportMetricsDto {
    readonly openTickets: number;
    readonly unassignedTickets: number;
    readonly slaBreachedTickets: number;
}

export interface AdminDashboardReportsMetricsDto {
    readonly openReports: number;
    readonly claimedReports: number;
    readonly resolvedReports: number;
}

export interface AdminDashboardLumenMetricsDto {
    readonly totalRecommendations: number;
    readonly pendingRecommendations: number;
    readonly approvedRecommendations: number;
}

export interface AdminDashboardAppliedRangeDto {
    readonly timeframe: AdminDashboardTimeframe | 'custom';
    readonly from: string;
    readonly to: string;
}

export interface AdminDashboardConnectionsMetricsDto {
    readonly totalMatches: number;
    readonly pendingRequests: number;
    readonly priorityIntrosSent: number;
    readonly acceptedInRange: number;
    readonly declinedInRange: number;
}

export interface AdminDashboardChatMetricsDto {
    readonly activeConversations: number;
    readonly pendingMessageRequests: number;
    readonly messagesInRange: number;
    readonly totalCallSessions: number;
    readonly callsInRange: number;
}

export interface AdminDashboardCastingMetricsDto {
    readonly totalSessions: number;
    readonly completedSessions: number;
    readonly inProgressSessions: number;
    readonly completedInRange: number;
}

export interface AdminDashboardAdminTeamMetricsDto {
    readonly totalAdmins: number;
    readonly activeAdmins: number;
    readonly invitedAdmins: number;
    readonly suspendedAdmins: number;
    readonly supportAvailableAdmins: number;
    readonly auditEventsInRange: number;
}

export interface AdminDashboardPlatformControlsDto {
    readonly maintenanceMode: boolean;
    readonly allowRegistrations: boolean;
    readonly subscriptionsEnabled: boolean;
    readonly priorityCreditsEnabled: boolean;
    readonly lumenEnabled: boolean;
    readonly scenePartnerEnabled: boolean;
}

export interface AdminDashboardRevenueTrendPointDto {
    readonly date: string;
    readonly subscriptionRevenue: number;
    readonly creditPackRevenue: number;
    readonly totalRevenue: number;
}

export type AdminDashboardTransactionType =
    | 'SUBSCRIPTION_PURCHASE'
    | 'SUBSCRIPTION_RENEWAL'
    | 'SUBSCRIPTION_UPGRADE'
    | 'CREDIT_PURCHASE'
    | 'CREDIT_SPENT'
    | 'REFUND';

export type AdminDashboardTransactionStatus = 'PENDING' | 'COMPLETED' | 'FAILED';

export interface AdminDashboardRecentTransactionDto {
    readonly id: string;
    readonly userId: string;
    readonly type: AdminDashboardTransactionType;
    readonly status: AdminDashboardTransactionStatus;
    readonly amount: number;
    readonly currency: string;
    readonly description: string;
    readonly createdAt: string;
}

export interface AdminDashboardOverviewResponseDto {
    readonly users: AdminDashboardUsersMetricsDto;
    readonly queues: AdminDashboardModerationQueuesDto;
    readonly scenePartner: AdminDashboardScenePartnerMetricsDto;
    readonly support: AdminDashboardSupportMetricsDto;
    readonly reports: AdminDashboardReportsMetricsDto;
    readonly lumen: AdminDashboardLumenMetricsDto;
    readonly connections: AdminDashboardConnectionsMetricsDto;
    readonly chat: AdminDashboardChatMetricsDto;
    readonly castingDirector: AdminDashboardCastingMetricsDto;
    readonly adminTeam: AdminDashboardAdminTeamMetricsDto;
    readonly platformControls: AdminDashboardPlatformControlsDto;
    readonly appliedRange: AdminDashboardAppliedRangeDto;
    readonly generatedAt: string;
}

export interface AdminRevenueMetricsResponseDto {
    readonly currency: string;
    readonly totalRevenue: number;
    readonly subscriptionRevenue: number;
    readonly creditPackRevenue: number;
    readonly activeSubscriptions: number;
    readonly totalTransactions: number;
    readonly successfulTransactions: number;
    readonly recentRevenue30d: number;
    readonly recentRevenueInRange: number;
    readonly revenueTrend: readonly AdminDashboardRevenueTrendPointDto[];
    readonly recentTransactions: readonly AdminDashboardRecentTransactionDto[];
    readonly appliedRange: AdminDashboardAppliedRangeDto;
    readonly generatedAt: string;
}
