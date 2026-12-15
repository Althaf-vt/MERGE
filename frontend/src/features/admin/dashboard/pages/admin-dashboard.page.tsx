import { type ReactNode } from 'react';
import { useAppSelector } from '../../../../app/hooks';
import { ADMIN_ROLES } from '../../../../shared/admin/constants/admin-rbac.constants';
import { AdminPageTransition } from '../../../../shared/admin/components/admin-page-transition.component';
import DraggableWidgetGrid from '../../../../shared/components/ui/draggable-widget-grid';
import { useGetAdminDashboardOverviewQuery } from '../api/admin-dashboard.api';
import { AdminRevenueMetrics } from '../components/admin-revenue-metrics.component';
import type {
    AdminDashboardOverviewResponseDto,
    DashboardWidgetKind as Kind,
    DashboardWidget as Widget,
} from '../types/admin-dashboard.types';
import { formatCount as fmt, formatTimestamp } from '../utils/dashboard-formatters.util';
import styles from './admin-dashboard.module.css';

const AUTO_REFRESH_INTERVAL_MS = 60_000;

const WIDGETS: Widget[] = [
    { id: 'users', kind: 'users', size: 'wide', label: 'Users & Verification' },
    { id: 'queues', kind: 'queues', size: 'sm', label: 'Moderation Queues' },
    { id: 'support', kind: 'support', size: 'sm', label: 'Support Tickets' },
    { id: 'reports', kind: 'reports', size: 'sm', label: 'Safety Reports' },
    { id: 'lumen', kind: 'lumen', size: 'wide', label: 'Lumen AI Matchmaking' },
    { id: 'scene-partner', kind: 'scene-partner', size: 'wide', label: 'Scene Partner' },
];

/* ------------------------------------------------------------------ *
 * Building blocks
 * ------------------------------------------------------------------ */

function Shell({ title, meta, children }: { title: string; meta?: ReactNode; children: ReactNode }) {
    return (
        <section className={styles.shell}>
            <header className={styles.shellHeader}>
                <h3 className={styles.shellTitle}>{title}</h3>
                {meta && <span className={styles.shellMeta}>{meta}</span>}
            </header>
            <div className={styles.shellContent}>{children}</div>
        </section>
    );
}

function Big({ children, unit, unitWide = false }: { children: ReactNode; unit?: string; unitWide?: boolean }) {
    return (
        <p className={styles.bigText}>
            {children}
            {unit && (
                <span className={`${styles.bigUnit} ${unitWide ? styles.unitWide : ''}`}>
                    {'\u00a0'}
                    {unit}
                </span>
            )}
        </p>
    );
}

function Dot({ tone, pulse = false }: { tone: 'ok' | 'warn' | 'err' | 'idle'; pulse?: boolean }) {
    const colorClass =
        tone === 'ok'
            ? styles.dotOk
            : tone === 'warn'
              ? styles.dotWarn
              : tone === 'err'
                ? styles.dotErr
                : styles.dotIdle;
    return (
        <span aria-hidden="true" className={styles.dotContainer}>
            {pulse && <span className={`${styles.dotPulse} ${colorClass}`} />}
            <span className={`${styles.dotCore} ${colorClass}`} />
        </span>
    );
}

function Row({ children, value }: { children: ReactNode; value: ReactNode }) {
    return (
        <div className={styles.row}>
            <dt className={styles.rowDt}>{children}</dt>
            <dd className={styles.rowDd}>{value}</dd>
        </div>
    );
}

/* ------------------------------------------------------------------ *
 * Live Module Widgets
 * ------------------------------------------------------------------ */

function UsersWidget({ data }: { data: AdminDashboardOverviewResponseDto }) {
    const { users } = data;
    const activeRatio = users.totalUsers > 0 ? Math.round((users.activeUsers / users.totalUsers) * 100) : 0;

    return (
        <Shell title="Users & Verification" meta={`${activeRatio}% active`}>
            <Big unit="total users" unitWide>
                {fmt(users.totalUsers)}
            </Big>
            <dl className={styles.rowList}>
                <Row value={fmt(users.activeUsers)}>
                    <Dot tone="ok" />
                    Active
                </Row>
                <Row value={fmt(users.kycVerifiedUsers)}>
                    <Dot tone="ok" />
                    KYC Verified
                </Row>
                <Row value={fmt(users.suspendedUsers)}>
                    <Dot tone={users.suspendedUsers > 0 ? 'warn' : 'idle'} />
                    Suspended
                </Row>
                <Row value={fmt(users.bannedUsers)}>
                    <Dot tone={users.bannedUsers > 0 ? 'err' : 'idle'} />
                    Banned
                </Row>
            </dl>
            <div className={styles.pushBottom}>
                <div className={styles.meterTrack} role="img" aria-label={`${activeRatio}% of users are active`}>
                    <span
                        className={`${styles.meterFill} ${styles.meterFillOk}`}
                        style={{ width: `${activeRatio}%` }}
                    />
                </div>
            </div>
        </Shell>
    );
}

function QueuesWidget({ data }: { data: AdminDashboardOverviewResponseDto }) {
    const { queues } = data;
    const totalPending = queues.pendingPhotoVerifications + queues.pendingKycEscalations;

    return (
        <Shell
            title="Moderation Queues"
            meta={
                <span className={styles.inlineStatus}>
                    <Dot tone={totalPending > 0 ? 'warn' : 'ok'} pulse={totalPending > 0} />
                    {totalPending > 0 ? 'Pending' : 'Clear'}
                </span>
            }
        >
            <Big unit="pending" unitWide>
                {fmt(totalPending)}
            </Big>
            <dl className={`${styles.rowList} ${styles.pushBottom}`}>
                <Row value={fmt(queues.pendingPhotoVerifications)}>
                    <Dot tone={queues.pendingPhotoVerifications > 0 ? 'warn' : 'idle'} />
                    Photo Queue
                </Row>
                <Row value={fmt(queues.pendingKycEscalations)}>
                    <Dot tone={queues.pendingKycEscalations > 0 ? 'warn' : 'idle'} />
                    KYC Escalations
                </Row>
            </dl>
        </Shell>
    );
}

function SupportWidget({ data }: { data: AdminDashboardOverviewResponseDto }) {
    const { support } = data;
    const tone = support.slaBreachedTickets > 0 ? 'err' : support.unassignedTickets > 0 ? 'warn' : 'ok';

    return (
        <Shell
            title="Support Tickets"
            meta={
                <span className={styles.inlineStatus}>
                    <Dot tone={tone} pulse={support.slaBreachedTickets > 0} />
                    {support.slaBreachedTickets > 0 ? 'SLA Alert' : 'Nominal'}
                </span>
            }
        >
            <Big unit="open" unitWide>
                {fmt(support.openTickets)}
            </Big>
            <dl className={`${styles.rowList} ${styles.pushBottom}`}>
                <Row value={fmt(support.unassignedTickets)}>
                    <Dot tone={support.unassignedTickets > 0 ? 'warn' : 'idle'} />
                    Unassigned
                </Row>
                <Row value={fmt(support.slaBreachedTickets)}>
                    <Dot tone={support.slaBreachedTickets > 0 ? 'err' : 'idle'} />
                    SLA Breached
                </Row>
            </dl>
        </Shell>
    );
}

function ReportsWidget({ data }: { data: AdminDashboardOverviewResponseDto }) {
    const { reports } = data;

    return (
        <Shell
            title="Safety Reports"
            meta={
                <span className={styles.inlineStatus}>
                    <Dot tone={reports.openReports > 0 ? 'warn' : 'ok'} pulse={reports.openReports > 0} />
                    {reports.openReports > 0 ? 'Action Needed' : 'Clear'}
                </span>
            }
        >
            <Big unit="open" unitWide>
                {fmt(reports.openReports)}
            </Big>
            <dl className={`${styles.rowList} ${styles.pushBottom}`}>
                <Row value={fmt(reports.claimedReports)}>
                    <Dot tone={reports.claimedReports > 0 ? 'warn' : 'idle'} />
                    Claimed
                </Row>
                <Row value={fmt(reports.resolvedReports)}>
                    <Dot tone="ok" />
                    Resolved
                </Row>
            </dl>
        </Shell>
    );
}

function LumenWidget({ data }: { data: AdminDashboardOverviewResponseDto }) {
    const { lumen } = data;
    const approvalRate =
        lumen.totalRecommendations > 0
            ? Math.round((lumen.approvedRecommendations / lumen.totalRecommendations) * 100)
            : 0;

    return (
        <Shell title="Lumen AI Matchmaking" meta={`${approvalRate}% approved`}>
            <Big unit="recommendations" unitWide>
                {fmt(lumen.totalRecommendations)}
            </Big>
            <dl className={styles.rowList}>
                <Row value={fmt(lumen.pendingRecommendations)}>
                    <Dot tone={lumen.pendingRecommendations > 0 ? 'warn' : 'idle'} />
                    Pending Review
                </Row>
                <Row value={fmt(lumen.approvedRecommendations)}>
                    <Dot tone="ok" />
                    Approved
                </Row>
            </dl>
            <div className={styles.pushBottom}>
                <div
                    className={styles.meterTrack}
                    role="img"
                    aria-label={`${approvalRate}% of recommendations approved`}
                >
                    <span
                        className={`${styles.meterFill} ${styles.meterFillOk}`}
                        style={{ width: `${approvalRate}%` }}
                    />
                </div>
            </div>
        </Shell>
    );
}

function ScenePartnerWidget({ data }: { data: AdminDashboardOverviewResponseDto }) {
    const { scenePartner } = data;

    return (
        <Shell title="Scene Partner" meta={`${fmt(scenePartner.activeScenarios)} active scenarios`}>
            <Big unit="sessions" unitWide>
                {fmt(scenePartner.totalSessions)}
            </Big>
            <dl className={`${styles.rowList} ${styles.pushBottom}`}>
                <Row value={fmt(scenePartner.activeSessions)}>
                    <Dot
                        tone={scenePartner.activeSessions > 0 ? 'ok' : 'idle'}
                        pulse={scenePartner.activeSessions > 0}
                    />
                    Active Sessions
                </Row>
                <Row value={fmt(scenePartner.totalScenarios)}>
                    <Dot tone="idle" />
                    Total Scenarios
                </Row>
                <Row value={fmt(scenePartner.activeScenarios)}>
                    <Dot tone="ok" />
                    Active Scenarios
                </Row>
            </dl>
        </Shell>
    );
}

const renderWidgetByKind = (kind: Kind, data: AdminDashboardOverviewResponseDto): ReactNode => {
    switch (kind) {
        case 'users':
            return <UsersWidget data={data} />;
        case 'queues':
            return <QueuesWidget data={data} />;
        case 'support':
            return <SupportWidget data={data} />;
        case 'reports':
            return <ReportsWidget data={data} />;
        case 'lumen':
            return <LumenWidget data={data} />;
        case 'scene-partner':
            return <ScenePartnerWidget data={data} />;
    }
};

/* ------------------------------------------------------------------ *
 * Page
 * ------------------------------------------------------------------ */

export const AdminDashboardPage = () => {
    const { admin } = useAppSelector((state) => state.adminAuth);
    const isSuperAdmin = admin?.role === ADMIN_ROLES.SUPER_ADMIN;

    const {
        data: response,
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetAdminDashboardOverviewQuery(undefined, {
        pollingInterval: AUTO_REFRESH_INTERVAL_MS,
    });

    const overview = response?.data;

    return (
        <AdminPageTransition className={styles.pageWrapper}>
            <div className={styles.contentConstraints}>
                <header className={styles.headerBar}>
                    <div>
                        <h1 className={styles.pageTitle}>Platform Overview</h1>
                        <p className={styles.pageDescription}>
                            <span className={styles.dragDesktopText}>
                                Drag and rearrange widgets to customize the layout.
                            </span>
                            <span className={styles.dragMobileText}>
                                Press and hold a widget, then drag to rearrange the layout.
                            </span>
                        </p>
                    </div>
                    <div className={styles.headerActions}>
                        {overview && (
                            <span className={styles.lastUpdated}>Updated {formatTimestamp(overview.generatedAt)}</span>
                        )}
                        <button
                            type="button"
                            className={styles.refreshBtn}
                            onClick={() => void refetch()}
                            disabled={isFetching}
                        >
                            {isFetching ? 'Refreshing…' : 'Refresh'}
                        </button>
                    </div>
                </header>

                {isError && !overview && (
                    <div role="alert" className={styles.errorBanner}>
                        <span>Failed to load platform overview metrics.</span>
                        <button type="button" className={styles.retryBtn} onClick={() => void refetch()}>
                            Retry
                        </button>
                    </div>
                )}

                {isLoading && !overview && (
                    <div className={styles.skeletonGrid} aria-label="Loading dashboard metrics">
                        {WIDGETS.map((widget) => (
                            <div
                                key={widget.id}
                                className={`${styles.skeletonCard} ${widget.size === 'wide' ? styles.skeletonWide : ''}`}
                            />
                        ))}
                    </div>
                )}

                {overview && (
                    <section aria-labelledby="platform-overview-title">
                        <h2 id="platform-overview-title" className={styles.srOnly}>
                            Platform Overview Metrics
                        </h2>
                        <DraggableWidgetGrid
                            items={WIDGETS}
                            renderItem={(item) => renderWidgetByKind((item as Widget).kind, overview)}
                        />
                    </section>
                )}

                {isSuperAdmin && <AdminRevenueMetrics />}
            </div>
        </AdminPageTransition>
    );
};
