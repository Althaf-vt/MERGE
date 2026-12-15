import { Fragment, type ReactNode } from 'react';
import { useAppSelector } from '../../../../app/hooks';
import { AdminPageTransition } from '../../../../shared/admin/components/admin-page-transition.component';
import { ADMIN_ROLES } from '../../../../shared/admin/constants/admin-rbac.constants';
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
    { id: 'runs', kind: 'runs', size: 'wide', label: 'KYC Verifications' },
    { id: 'health', kind: 'health', size: 'sm', label: 'Moderation Queues' },
    { id: 'cost', kind: 'cost', size: 'sm', label: 'User Growth' },
    { id: 'failures', kind: 'failures', size: 'sm', label: 'Support & SLA' },
    { id: 'traces', kind: 'traces', size: 'wide', label: 'Safety & Queue Activity' },
    { id: 'evals', kind: 'evals', size: 'sm', label: 'Lumen AI Matchmaking' },
    { id: 'tools', kind: 'tools', size: 'wide', label: 'Scene Partner Activity' },
    { id: 'models', kind: 'models', size: 'wide', label: 'User Distribution' },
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

function Delta({
    value,
    against,
    suffix,
    good = 'up',
}: {
    value: number;
    against: string;
    suffix?: string;
    good?: 'up' | 'down';
}) {
    const up = value >= 0;
    const isOk = up === (good === 'up');
    return (
        <span className={`${styles.delta} ${isOk ? styles.textOk : styles.textErr}`}>
            <span aria-hidden="true">{up ? '↑' : '↓'} </span>
            {Math.abs(value)}%
            {suffix && (
                <span aria-hidden="true" className={styles.deltaSuffix}>
                    {' '}
                    {suffix}
                </span>
            )}
            <span className={styles.srOnly}> {against}</span>
        </span>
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
 * Widgets (Original Layout + Live Backend Metrics)
 * ------------------------------------------------------------------ */

const SLOT_MINUTES = 45;
const HOURS = ['12AM', '6AM', '12PM', '6PM'];

const slotClock = (slot: number) =>
    `${String(Math.floor((slot * SLOT_MINUTES) / 60)).padStart(2, '0')}:${String((slot * SLOT_MINUTES) % 60).padStart(2, '0')}`;

function Runs({ data }: { data: AdminDashboardOverviewResponseDto }) {
    const kycVerified = data.users.kycVerifiedUsers;
    const totalUsers = data.users.totalUsers;
    const verifiedPct = totalUsers > 0 ? Math.round((kycVerified / totalUsers) * 100) : 0;
    const grid = data.users.kycHeatmap;
    const peak = Math.max(1, ...grid.flatMap((day) => day.slots.map((v) => v ?? 0)));
    const lastDayIndex = grid.length - 1;

    return (
        <Shell
            title="KYC Verifications"
            meta={<Delta value={verifiedPct} against="of total users verified" suffix="verified" />}
        >
            <Big unit="verified" unitWide>
                {fmt(kycVerified)}
            </Big>
            <div className={styles.pushBottom}>
                <div
                    role="img"
                    aria-label={`KYC verification activity heatmap. ${fmt(kycVerified)} verified users total.`}
                    className={styles.heatmapGrid}
                >
                    {grid.map((day, d) => {
                        const isToday = d === lastDayIndex;
                        const activeSlotIndex = isToday
                            ? day.slots.reduce<number>((acc, val, idx) => (val !== null ? idx : acc), -1)
                            : -1;
                        return (
                            <Fragment key={day.date}>
                                <span
                                    aria-hidden="true"
                                    className={`${styles.heatmapDay} ${isToday ? styles.textForeground : styles.textMuted}`}
                                >
                                    {day.label}
                                </span>
                                <span className={styles.heatmapRow}>
                                    {day.slots.map((v, s) => {
                                        const level =
                                            v === null || v === 0 ? 0 : Math.max(1, Math.ceil((v / peak) * 4));
                                        const heatClass = `heat${level}`;
                                        const isActive = isToday && s === activeSlotIndex && (v ?? 0) > 0;
                                        return (
                                            <span
                                                key={s}
                                                title={
                                                    v === null
                                                        ? undefined
                                                        : `${day.date} ${slotClock(s)} UTC · ${v} checks`
                                                }
                                                className={`${styles.heatmapCell} ${isActive ? styles.bgAccentLight : styles[heatClass as keyof typeof styles]}`}
                                            />
                                        );
                                    })}
                                </span>
                            </Fragment>
                        );
                    })}
                    <span aria-hidden="true" className={styles.heatmapDay} />
                    <span aria-hidden="true" className={styles.heatmapHours}>
                        {HOURS.map((h) => (
                            <span key={h}>{h}</span>
                        ))}
                    </span>
                </div>
            </div>
        </Shell>
    );
}

function Health({ data }: { data: AdminDashboardOverviewResponseDto }) {
    const totalPending = data.queues.pendingPhotoVerifications + data.queues.pendingKycEscalations;
    const hasAlert = data.support.slaBreachedTickets > 0 || totalPending > 0;
    const history = data.queues.dailyQueueHistory30d;

    return (
        <Shell title="Moderation Queues" meta="30d">
            <Big unit="pending" unitWide>
                {fmt(totalPending)}
            </Big>
            <p className={`${styles.healthStatus} ${hasAlert ? styles.textWarn : styles.textForeground}`}>
                <Dot tone={hasAlert ? 'warn' : 'ok'} pulse />
                <span className={styles.truncate}>{hasAlert ? 'Pending queue items' : 'All queues clear'}</span>
            </p>
            <div className={styles.pushBottom}>
                <div
                    role="img"
                    aria-label="Pending moderation queue items over the last 30 days."
                    className={styles.healthStrip}
                >
                    {history.map((day) => (
                        <span
                            key={day.date}
                            title={`${day.date} · ${day.pendingCount} pending`}
                            className={`${styles.healthDay} ${
                                day.pendingCount > 0 ? styles.bgWarnStrip : styles.bgMutedStrip
                            }`}
                        />
                    ))}
                </div>
            </div>
        </Shell>
    );
}

function Cost({ data }: { data: AdminDashboardOverviewResponseDto }) {
    const { totalUsers, activeUsers, dailySignups14d } = data.users;
    const activePct = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0;
    const max = Math.max(1, ...dailySignups14d.map((d) => d.count));

    return (
        <Shell title="Total Users" meta={<Delta value={activePct} against="active user share" suffix="active" />}>
            <Big unit="accounts" unitWide>
                {fmt(totalUsers)}
            </Big>
            <div
                role="img"
                aria-label="Daily user signups over the last 14 days."
                className={`${styles.pushBottom} ${styles.costChart}`}
            >
                {dailySignups14d.map((day, i) => (
                    <span
                        key={day.date}
                        title={`${day.date} · ${day.count} signups`}
                        className={`${styles.costBar} ${i === dailySignups14d.length - 1 ? styles.bgAccent : styles.bgMutedStrip}`}
                        style={{ height: `${Math.max(6, (day.count / max) * 100)}%` }}
                    />
                ))}
            </div>
        </Shell>
    );
}

function Failures({ data }: { data: AdminDashboardOverviewResponseDto }) {
    const causes = [
        { name: 'unassigned-tickets', count: data.support.unassignedTickets, tone: 'warn' as const },
        { name: 'sla-breached', count: data.support.slaBreachedTickets, tone: 'err' as const },
        { name: 'open-reports', count: data.reports.openReports, tone: 'idle' as const },
    ];
    return (
        <Shell title="Support & SLA" meta="live">
            <Big unit="open tickets" unitWide>
                {fmt(data.support.openTickets)}
            </Big>
            <dl className={`${styles.pushBottom} ${styles.failureList}`}>
                {causes.map((c) => (
                    <Row key={c.name} value={fmt(c.count)}>
                        <Dot tone={c.count > 0 ? c.tone : 'idle'} /> {c.name}
                    </Row>
                ))}
            </dl>
        </Shell>
    );
}

function Traces({ data }: { data: AdminDashboardOverviewResponseDto }) {
    const rows = [
        {
            id: 'photo_queue',
            agent: 'photo_verification',
            count: data.queues.pendingPhotoVerifications,
            tone: 'warn' as const,
        },
        { id: 'kyc_queue', agent: 'kyc_escalation', count: data.queues.pendingKycEscalations, tone: 'warn' as const },
        { id: 'reports_open', agent: 'safety_reports_open', count: data.reports.openReports, tone: 'err' as const },
        { id: 'reports_done', agent: 'safety_resolved', count: data.reports.resolvedReports, tone: 'ok' as const },
    ];
    const maxCount = Math.max(1, ...rows.map((r) => r.count));
    const totalPending =
        data.queues.pendingPhotoVerifications + data.queues.pendingKycEscalations + data.reports.openReports;

    return (
        <Shell
            title="Safety & Queue Activity"
            meta={
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Dot tone="ok" pulse />
                    live
                </span>
            }
        >
            <Big unit="active items" unitWide>
                {fmt(totalPending)}
            </Big>
            <ol aria-label="Moderation and safety queue counts" className={`${styles.pushBottom} ${styles.traceList}`}>
                {rows.map((r, i) => (
                    <li
                        key={r.id}
                        className={`${styles.traceItem} ${i === 0 ? styles.textForeground : styles.textMuted} ${i >= 3 ? styles.hiddenSm : i === 2 ? styles.hiddenXs : ''}`}
                    >
                        <Dot tone={r.count > 0 ? r.tone : 'idle'} />
                        <span className={styles.truncate}>{r.id}</span>
                        <span aria-hidden="true" className={`${styles.truncate} ${styles.traceAgent}`}>
                            {r.agent}
                        </span>
                        <span aria-hidden="true" className={styles.traceBarTrack}>
                            <span
                                className={`${styles.traceBarFill} ${i === 0 ? styles.bgAccent : styles.bgMutedStrip}`}
                                style={{ width: `${(r.count / maxCount) * 100}%` }}
                            />
                        </span>
                        <span className={styles.traceTime}>{fmt(r.count)}</span>
                    </li>
                ))}
            </ol>
        </Shell>
    );
}

function Evals({ data }: { data: AdminDashboardOverviewResponseDto }) {
    const { totalRecommendations, pendingRecommendations, approvedRecommendations } = data.lumen;
    const approvalRate =
        totalRecommendations > 0 ? Math.round((approvedRecommendations / totalRecommendations) * 100) : 0;

    const rows = [
        { name: 'Pending', value: fmt(pendingRecommendations) },
        { name: 'Approved', value: fmt(approvedRecommendations) },
        { name: 'Approval Rate', value: `${approvalRate}%` },
    ];

    return (
        <Shell title="Lumen AI Matchmaking">
            <div className={styles.evalScoreWrap}>
                <Big>{fmt(totalRecommendations)}</Big>
                <span className={`${styles.delta} ${styles.textOk}`}>
                    <span aria-hidden="true">↑ </span>
                    {approvalRate}%
                </span>
            </div>
            <dl className={`${styles.pushBottom} ${styles.failureList}`}>
                {rows.map((e) => (
                    <Row key={e.name} value={e.value}>
                        {e.name}
                    </Row>
                ))}
            </dl>
        </Shell>
    );
}

function Tools({ data }: { data: AdminDashboardOverviewResponseDto }) {
    const rows = [
        { name: 'total_sessions', calls: data.scenePartner.totalSessions },
        { name: 'active_sessions', calls: data.scenePartner.activeSessions },
        { name: 'total_scenarios', calls: data.scenePartner.totalScenarios },
        { name: 'active_scenarios', calls: data.scenePartner.activeScenarios },
    ];
    const max = Math.max(1, ...rows.map((r) => r.calls));

    return (
        <Shell title="Scene Partner Activity" meta="live">
            <Big unit="sessions" unitWide>
                {fmt(data.scenePartner.totalSessions)}
            </Big>
            <table className={`${styles.pushBottom} ${styles.toolsTable}`}>
                <tbody>
                    {rows.map((r, i) => (
                        <tr key={r.name} className={`${i >= 3 ? styles.hiddenSm : i === 2 ? styles.hiddenXs : ''}`}>
                            <th
                                scope="row"
                                className={`${styles.truncate} ${i === 0 ? styles.textForeground : styles.textMuted}`}
                            >
                                {r.name}
                            </th>
                            <td>
                                <span className={styles.traceBarTrack} style={{ display: 'block', width: '100%' }}>
                                    <span
                                        className={`${styles.traceBarFill} ${i === 0 ? styles.bgAccent : styles.bgMutedStrip}`}
                                        style={{ width: `${(r.calls / max) * 100}%` }}
                                    />
                                </span>
                            </td>
                            <td className={styles.toolCount}>{fmt(r.calls)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </Shell>
    );
}

function Models({ data }: { data: AdminDashboardOverviewResponseDto }) {
    const { totalUsers, activeUsers, kycVerifiedUsers, suspendedUsers, bannedUsers } = data.users;
    const denom = Math.max(1, totalUsers);
    const segments = [
        { name: 'active_users', share: activeUsers / denom, swatch: styles.bgAccent },
        { name: 'kyc_verified', share: kycVerifiedUsers / denom, swatch: styles.bgAccentSecondary },
        { name: 'suspended', share: suspendedUsers / denom, swatch: styles.bgAccentTertiary },
        { name: 'banned', share: bannedUsers / denom, swatch: styles.bgMutedStrip },
    ];

    return (
        <Shell title="User Distribution" meta="by status">
            <Big unit="users">{fmt(totalUsers)}</Big>
            <dl className={`${styles.pushBottom} ${styles.modelsGrid}`}>
                {segments.map((m) => (
                    <Row key={m.name} value={`${Math.round(m.share * 100)}%`}>
                        <span aria-hidden="true" className={`${styles.modelDot} ${m.swatch}`} />
                        <span className={styles.truncate}>{m.name}</span>
                    </Row>
                ))}
            </dl>
            <div role="img" aria-label="User status distribution strip" className={styles.modelsStrip}>
                {segments.map((m) => (
                    <span
                        key={m.name}
                        className={`${styles.modelsStripSeg} ${m.swatch}`}
                        style={{ width: `${Math.min(100, m.share * 100)}%` }}
                    />
                ))}
            </div>
        </Shell>
    );
}

const renderWidgetByKind = (kind: Kind, data: AdminDashboardOverviewResponseDto): ReactNode => {
    switch (kind) {
        case 'runs':
            return <Runs data={data} />;
        case 'health':
            return <Health data={data} />;
        case 'cost':
            return <Cost data={data} />;
        case 'failures':
            return <Failures data={data} />;
        case 'traces':
            return <Traces data={data} />;
        case 'evals':
            return <Evals data={data} />;
        case 'tools':
            return <Tools data={data} />;
        case 'models':
            return <Models data={data} />;
    }
};

/* ------------------------------------------------------------------ *
 * Board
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
                        <h1 className={styles.pageTitle}>Observability Metrics</h1>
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

                {isLoading && !overview && <p className={styles.pageDescription}>Loading live platform metrics…</p>}

                {overview && (
                    <section aria-labelledby="agent-observability-title">
                        <h2 id="agent-observability-title" className={styles.srOnly}>
                            Platform Telemetry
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
