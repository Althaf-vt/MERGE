import type React from 'react';
import type { MetricTrend } from '../../../../shared/admin/types/admin-ui.types';

export type ScenarioCategory =
    | 'FIRST_MESSAGE'
    | 'ASKING_OUT'
    | 'RELATIONSHIP_GOALS'
    | 'LIFE_LOGISTICS'
    | 'ADOPTION'
    | 'IMMIGRATION'
    | 'CUSTOM';

export type SceneSessionStatus =
    | 'INITIALIZING'
    | 'IN_PROGRESS'
    | 'PAUSED'
    | 'COMPLETED';

export type SimulationType =
    | 'MATCH_BASED'
    | 'GENERIC';

export type SceneSpeakerRole =
    | 'USER'
    | 'SIMULATION';

export type SessionTimelineEventType =
    | 'SESSION_INITIALIZED'
    | 'PARTNER_GREETING_DELIVERED'
    | 'USER_MESSAGE_SENT'
    | 'COACHING_TIP_GENERATED'
    | 'SESSION_PAUSED'
    | 'SESSION_RESUMED'
    | 'SESSION_COMPLETED';

export type ScenarioTimeframe =
    | '7D'
    | '30D'
    | '90D';

export type ScenarioExportFormat =
    | 'json'
    | 'csv';

export type AdminAuditAction =
    | 'SCENARIO_CREATED'
    | 'SCENARIO_UPDATED'
    | 'STATUS_ACTIVATED'
    | 'STATUS_DEACTIVATED';

export interface ScenarioSummaryStatsDto {
    totalSessions: number;
    completedSessions: number;
    completionRate: number;
    averageDurationMinutes: number;
    averageTurnCount: number;
    coachingAdoptionRate: number;
}

export interface AdminScenarioDto {
    id: string;
    title: string;
    description: string;
    category: ScenarioCategory;
    promptContext: string;
    isCustom: boolean;
    isActive: boolean;
    creatorUserId: string | null;
    summary?: ScenarioSummaryStatsDto | null;
    createdAt: string;
    updatedAt: string;
}

export interface PaginatedAdminScenariosResult {
    data: AdminScenarioDto[];
    total: number;
    page: number;
    limit: number;
}

export interface ScenarioTrendPointDto {
    date: string;
    totalSessions: number;
    completedSessions: number;
    completionRate: number;
}

export interface AdminScenarioInDepthDto {
    scenario: AdminScenarioDto;
    summary: ScenarioSummaryStatsDto;
    timeframe: ScenarioTimeframe;
    trends: ScenarioTrendPointDto[];
    recentSessions: AdminSessionListItemDto[];
}

export interface AdminScenarioExportItemDto {
    id: string;
    title: string;
    category: ScenarioCategory;
    description: string;
    promptContext: string;
    isActive: boolean;
    isCustom: boolean;
    creatorUserId: string | null;
    totalSessions: number;
    completedSessions: number;
    completionRate: number;
    createdAt: string;
    updatedAt: string;
}

export interface AdminSessionListItemDto {
    id: string;
    userId: string;
    scenarioId: string;
    scenarioTitle: string;
    scenarioCategory: ScenarioCategory;
    simulationType: SimulationType;
    status: SceneSessionStatus;
    turnCount: number;
    durationMinutes: number;
    isCoachingEnabled: boolean;
    createdAt: string;
    completedAt?: string | null;
}

export interface PaginatedAdminSessionsResult {
    data: AdminSessionListItemDto[];
    total: number;
    page: number;
    limit: number;
}

export interface CoachNoteDto {
    observation: string;
    tone: string;
    pacing: string;
    nextTip: string;
}

export interface AdminSessionTurnDto {
    role: SceneSpeakerRole;
    content: string;
    coachNote: CoachNoteDto | null;
    timestamp: string;
}

export interface SessionTimelineEventDto {
    id: string;
    eventType: SessionTimelineEventType;
    timestamp: string;
    metadata?: Record<string, unknown> | null;
}

export interface SessionTelemetryDto {
    durationMinutes: number;
    turnCount: number;
    coachingInterventionCount: number;
    isCoachingEnabled: boolean;
    completedAt?: string | null;
    totalPausedMs: number;
}

export interface AdminSessionDetailDto {
    id: string;
    userId: string;
    simulationType: SimulationType;
    scenarioId: string;
    scenarioTitle: string;
    scenarioCategory: ScenarioCategory;
    scenarioPromptContext: string | null;
    targetUserId: string | null;
    isCoachingEnabled: boolean;
    status: SceneSessionStatus;
    turnCount: number;
    timeline: SessionTimelineEventDto[];
    telemetry: SessionTelemetryDto;
    maxDurationMinutes: number;
    pausedAt: string | null;
    totalPausedMs: number;
    completedAt: string | null;
    createdAt: string;
    updatedAt: string;
    transcript?: AdminSessionTurnDto[];
}

export interface ScenarioPopularityDto {
    scenarioId: string;
    scenarioTitle: string;
    category: ScenarioCategory;
    count: number;
}

export interface CategoryDistributionDto {
    category: ScenarioCategory;
    count: number;
}

export interface ScenePartnerAnalyticsDto {
    totalSessions: number;
    completedSessions: number;
    inProgressSessions: number;
    pausedSessions: number;
    completionRate: number;
    coachingEnabledCount: number;
    coachingDisabledCount: number;
    coachingAdoptionRate: number;
    genericCount: number;
    matchBasedCount: number;
    averageScore: number | null;
    averageTurnCount: number;
    topScenarios: ScenarioPopularityDto[];
    categoryDistribution: CategoryDistributionDto[];
}

export interface AdminPreviewSessionDto {
    id: string;
    scenarioId: string;
    scenarioTitle: string;
    scenarioCategory: ScenarioCategory;
    scenarioPromptContext: string | null;
    isCoachingEnabled: boolean;
    status: SceneSessionStatus;
    transcript: AdminSessionTurnDto[];
    turnCount: number;
    isPreview: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface AdminAuditLogDto {
    id: string;
    adminId: string;
    adminEmail: string | null;
    adminName: string | null;
    action: AdminAuditAction | string;
    resourceType: string;
    resourceId: string;
    details: Record<string, unknown> | null;
    ipAddress: string | null;
    userAgent: string | null;
    createdAt: string;
}

export interface GetAdminScenariosQuery {
    category?: ScenarioCategory;
    isActive?: boolean;
    search?: string;
    page?: number;
    limit?: number;
}

export interface CreateScenarioPayload {
    title: string;
    description: string;
    category: ScenarioCategory;
    promptContext: string;
}

export interface UpdateScenarioPayload {
    title?: string;
    description?: string;
    category?: ScenarioCategory;
    promptContext?: string;
}

export interface ToggleScenarioStatusPayload {
    isActive: boolean;
}

export interface GetAdminSessionsQuery {
    userId?: string;
    scenarioId?: string;
    simulationType?: SimulationType;
    status?: SceneSessionStatus;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
}

export interface GetScenarioInDepthQuery {
    timeframe?: ScenarioTimeframe;
}

export interface GetScenarioActivityHistoryQuery {
    page?: number;
    limit?: number;
    startDate?: string;
    endDate?: string;
}

export interface StartPreviewSessionPayload {
    scenarioId?: string;
    title?: string;
    category?: ScenarioCategory;
    promptContext?: string;
    isCoachingEnabled?: boolean;
}

export interface SendPreviewTurnPayload {
    content: string;
    isCoachingEnabled?: boolean;
}

export interface UpdatePreviewCoachingPayload {
    isCoachingEnabled: boolean;
}

export interface ExportScenariosQuery {
    format?: ScenarioExportFormat;
    category?: ScenarioCategory;
    isActive?: boolean;
    includeMetrics?: boolean;
}

export interface AnalyticsChartProps {
    data: ScenarioTrendPointDto[];
    title?: string;
    timeframe?: ScenarioTimeframe;
    onTimeframeChange?: (timeframe: ScenarioTimeframe) => void;
    isLoading?: boolean;
    className?: string;
}

export interface AnalyticsOverviewProps {
    analytics?: ScenePartnerAnalyticsDto | null;
    isLoading?: boolean;
}

export interface PreviewSimulationModalProps {
    isOpen: boolean;
    scenarioId?: string;
    draftScenario?: {
        title?: string;
        category?: ScenarioCategory;
        promptContext?: string;
    } | null;
    onClose: () => void;
}

export interface AdminInlineCoachCardProps {
    variant: 'observation' | 'recommendation';
    title: string;
    icon: React.ReactNode;
    content: string;
}

export interface ScenarioDrawerProps {
    isOpen: boolean;
    scenario: AdminScenarioDto | null;
    onClose: () => void;
    onEdit?: (scenario: AdminScenarioDto) => void;
    onToggleStatus?: (scenario: AdminScenarioDto) => void;
    onOpenPreview?: (scenario: AdminScenarioDto) => void;
    onViewInDepth?: (scenarioId: string) => void;
}

export interface ScenarioFormModalProps {
    isOpen: boolean;
    scenario?: AdminScenarioDto | null;
    onClose: () => void;
    onSuccess?: (savedScenario: AdminScenarioDto) => void;
    onOpenPreview?: (draft: {
        scenarioId?: string;
        title: string;
        category: ScenarioCategory;
        promptContext: string;
    }) => void;
}

export interface ScenarioListTableProps {
    scenarios: AdminScenarioDto[];
    total: number;
    page: number;
    limit: number;
    isLoading: boolean;
    isFetching: boolean;
    search: string;
    categoryFilter: ScenarioCategory | '';
    statusFilter: '' | 'true' | 'false';
    onSearchChange: (search: string) => void;
    onCategoryChange: (category: ScenarioCategory | '') => void;
    onStatusChange: (status: '' | 'true' | 'false') => void;
    onResetFilters: () => void;
    onPageChange: (newPage: number) => void;
    onRowClick?: (scenario: AdminScenarioDto) => void;
    onEditScenario?: (scenario: AdminScenarioDto) => void;
    onToggleStatus?: (scenario: AdminScenarioDto) => void;
    onViewInDepth?: (scenarioId: string) => void;
}

export interface ScenarioStatusModalProps {
    isOpen: boolean;
    scenario: AdminScenarioDto | null;
    onClose: () => void;
    onSuccess?: (updatedScenario: AdminScenarioDto) => void;
}

export interface SessionDetailDrawerProps {
    isOpen: boolean;
    sessionId: string | null;
    onClose: () => void;
}

export type SessionDetailDrawerTab = 'TRANSCRIPT' | 'METRICS';

export interface SessionListTableProps {
    sessions: AdminSessionListItemDto[];
    total: number;
    page: number;
    limit: number;
    isLoading: boolean;
    isFetching: boolean;
    search: string;
    statusFilter: SceneSessionStatus | '';
    simulationTypeFilter: SimulationType | '';
    onSearchChange: (search: string) => void;
    onStatusChange: (status: SceneSessionStatus | '') => void;
    onSimulationTypeChange: (type: SimulationType | '') => void;
    onResetFilters: () => void;
    onPageChange: (newPage: number) => void;
    onSelectSession: (sessionId: string) => void;
}

export interface MetricCardProps {
    title: string;
    value: string | number;
    subtitle?: string;
    trend?: MetricTrend;
    icon?: React.ReactNode;
    isLoading?: boolean;
    className?: string;
    onClick?: () => void;
}

export type ScenarioDetailBottomTab = 'SESSIONS' | 'AUDIT_LOG';

export type ScenePartnerManagementTab = 'SCENARIOS' | 'SESSIONS' | 'ANALYTICS';
