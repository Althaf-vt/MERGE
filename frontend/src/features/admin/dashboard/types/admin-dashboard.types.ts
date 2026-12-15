import type { WidgetItem } from '../../../../shared/types/ui.types';

export type AdminTheme = 'dark' | 'light';

export type DashboardWidgetKind = 'runs' | 'health' | 'cost' | 'failures' | 'traces' | 'evals' | 'tools' | 'models';

export interface DashboardWidget extends WidgetItem {
    kind: DashboardWidgetKind;
}

export interface AdminDashboardUsersMetricsDto {
    readonly totalUsers: number;
    readonly activeUsers: number;
    readonly suspendedUsers: number;
    readonly bannedUsers: number;
    readonly kycVerifiedUsers: number;
}

export interface AdminDashboardModerationQueuesDto {
    readonly pendingPhotoVerifications: number;
    readonly pendingKycEscalations: number;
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

export interface AdminDashboardOverviewResponseDto {
    readonly users: AdminDashboardUsersMetricsDto;
    readonly queues: AdminDashboardModerationQueuesDto;
    readonly scenePartner: AdminDashboardScenePartnerMetricsDto;
    readonly support: AdminDashboardSupportMetricsDto;
    readonly reports: AdminDashboardReportsMetricsDto;
    readonly lumen: AdminDashboardLumenMetricsDto;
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
    readonly generatedAt: string;
}
