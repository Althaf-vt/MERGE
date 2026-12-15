import { APP_ROUTES } from '../../../../shared/constants/app-routes.constant';
import type { AdminDashboardTimeframe, DashboardWidget, DashboardWidgetKind } from '../types/admin-dashboard.types';

export const ADMIN_DASHBOARD_TIMEFRAME_OPTIONS: readonly {
    value: AdminDashboardTimeframe;
    label: string;
}[] = [
    { value: '7d', label: '7D' },
    { value: '14d', label: '14D' },
    { value: '30d', label: '30D' },
    { value: '90d', label: '90D' },
];

export const ADMIN_DASHBOARD_DEFAULT_TIMEFRAME: AdminDashboardTimeframe = '30d';
export const ADMIN_DASHBOARD_MAX_RANGE_DAYS = 90;
export const ADMIN_DASHBOARD_AUTO_REFRESH_INTERVAL_MS = 60_000;
export const ADMIN_DASHBOARD_HEATMAP_SLOT_MINUTES = 45;
export const ADMIN_DASHBOARD_HEATMAP_HOURS: readonly string[] = ['12AM', '6AM', '12PM', '6PM'];

export const ADMIN_DASHBOARD_WIDGET_ITEMS: DashboardWidget[] = [
    { id: 'runs', kind: 'runs', size: 'wide', label: 'KYC Verifications' },
    { id: 'health', kind: 'health', size: 'sm', label: 'Moderation Queues' },
    { id: 'cost', kind: 'cost', size: 'sm', label: 'Total Users' },
    { id: 'failures', kind: 'failures', size: 'sm', label: 'Support & SLA' },
    { id: 'traces', kind: 'traces', size: 'wide', label: 'Safety & Queue Activity' },
    { id: 'evals', kind: 'evals', size: 'sm', label: 'Lumen AI Matchmaking' },
    { id: 'tools', kind: 'tools', size: 'wide', label: 'Scene Partner Activity' },
    { id: 'models', kind: 'models', size: 'wide', label: 'User Distribution' },
    { id: 'connections', kind: 'connections', size: 'sm', label: 'Connections & Matches' },
    { id: 'chat', kind: 'chat', size: 'sm', label: 'Chat & Calls' },
    { id: 'casting', kind: 'casting', size: 'sm', label: 'Casting Director' },
    { id: 'adminTeam', kind: 'adminTeam', size: 'wide', label: 'Admin Team & Audit' },
    { id: 'platformControls', kind: 'platformControls', size: 'wide', label: 'Platform Controls' },
];

export const ADMIN_DASHBOARD_WIDGET_LINKS: Partial<Record<DashboardWidgetKind, string>> = {
    runs: APP_ROUTES.ADMIN.KYC_ESCALATIONS,
    health: APP_ROUTES.ADMIN.PHOTO_VERIFICATION,
    cost: APP_ROUTES.ADMIN.USERS,
    failures: APP_ROUTES.ADMIN.SUPPORT,
    traces: APP_ROUTES.ADMIN.REPORTS,
    evals: APP_ROUTES.ADMIN.LUMEN,
    tools: APP_ROUTES.ADMIN.SCENE_PARTNER,
    models: APP_ROUTES.ADMIN.USERS,
    adminTeam: APP_ROUTES.ADMIN.MANAGEMENT,
    platformControls: APP_ROUTES.ADMIN.SETTINGS,
};
