import { Fragment, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '../../../../app/hooks';
import { AdminPageTransition } from '../../../../shared/admin/components/admin-page-transition.component';
import { ADMIN_PERMISSIONS, ADMIN_ROLES } from '../../../../shared/admin/constants/admin-rbac.constants';
import { APP_ROUTES } from '../../../../shared/constants/app-routes.constant';
import DraggableWidgetGrid from '../../../../shared/components/ui/draggable-widget-grid';
import { useGetAdminDashboardOverviewQuery } from '../api/admin-dashboard.api';
import { AdminRevenueMetrics } from '../components/admin-revenue-metrics.component';
import { DashboardFilterBar } from '../components/dashboard-filter-bar.component';
import {
    ADMIN_DASHBOARD_AUTO_REFRESH_INTERVAL_MS,
    ADMIN_DASHBOARD_DEFAULT_TIMEFRAME,
    ADMIN_DASHBOARD_HEATMAP_HOURS,
    ADMIN_DASHBOARD_HEATMAP_SLOT_MINUTES,
    ADMIN_DASHBOARD_WIDGET_ITEMS,
    ADMIN_DASHBOARD_WIDGET_LINKS,
} from '../constants/admin-dashboard.constants';
import type {
    AdminDashboardFilterQuery,
    AdminDashboardOverviewResponseDto,
    DashboardWidgetKind as Kind,
    DashboardWidget as Widget,
} from '../types/admin-dashboard.types';
import { formatCount as fmt, formatDate, formatTimestamp } from '../utils/dashboard-formatters.util';
import styles from './admin-dashboard.module.css';

/* ------------------------------------------------------------------ *
 * Building blocks
 * ------------------------------------------------------------------ */

function Shell({ title, to, meta, children }: { title: string; to?: string; meta?: ReactNode; children: ReactNode }) {
    return (
        <section className={styles.shell}>
            <header className={styles.shellHeader}>
                <h3 className={styles.shellTitle}>
                    {to ? (
                        <Link to={to} className={styles.shellTitleLink}>
                            <span>{title}</span>
                            <span aria-hidden="true" className={styles.shellTitleArrow}>
                                ↗
                            </span>
                        </Link>
                    ) : (
                        title
                    )}
                </h3>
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
 * Widgets
 * ------------------------------------------------------------------ */

const slotClock = (slot: number) =>
    `${String(Math.floor((slot * ADMIN_DASHBOARD_HEATMAP_SLOT_MINUTES) / 60)).padStart(2, '0')}:${String((slot * ADMIN_DASHBOARD_HEATMAP_SLOT_MINUTES) % 60).padStart(2, '0')}`;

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
            to={ADMIN_DASHBOARD_WIDGET_LINKS.runs}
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
                        {ADMIN_DASHBOARD_HEATMAP_HOURS.map((h) => (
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
        <Shell title="Moderation Queues" to={ADMIN_DASHBOARD_WIDGET_LINKS.health} meta={data.appliedRange.timeframe}>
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
                    aria-label="Pending moderation queue items across the selected date range."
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
        <Shell
            title="Total Users"
            to={ADMIN_DASHBOARD_WIDGET_LINKS.cost}
            meta={<Delta value={activePct} against="active user share" suffix="active" />}
        >
            <Big unit="accounts" unitWide>
                {fmt(totalUsers)}
            </Big>
            <div
                role="img"
                aria-label="Daily user signups across the selected date range."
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
        <Shell title="Support & SLA" to={ADMIN_DASHBOARD_WIDGET_LINKS.failures} meta="live">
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
        { id: 'reports_claimed', agent: 'safety_claimed', count: data.reports.claimedReports, tone: 'warn' as const },
        { id: 'reports_done', agent: 'safety_resolved', count: data.reports.resolvedReports, tone: 'ok' as const },
    ];
    const maxCount = Math.max(1, ...rows.map((r) => r.count));
    const totalPending =
        data.queues.pendingPhotoVerifications + data.queues.pendingKycEscalations + data.reports.openReports;

    return (
        <Shell
            title="Safety & Queue Activity"
            to={ADMIN_DASHBOARD_WIDGET_LINKS.traces}
            meta={
                <span className={styles.liveMeta}>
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
        <Shell title="Lumen AI Matchmaking" to={ADMIN_DASHBOARD_WIDGET_LINKS.evals}>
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
        <Shell title="Scene Partner Activity" to={ADMIN_DASHBOARD_WIDGET_LINKS.tools} meta="live">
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
                                <span className={`${styles.traceBarTrack} ${styles.toolsBarTrack}`}>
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
        <Shell title="User Distribution" to={ADMIN_DASHBOARD_WIDGET_LINKS.models} meta="by status">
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

function ConnectionsWidget({ data }: { data: AdminDashboardOverviewResponseDto }) {
    const { totalMatches, pendingRequests, priorityIntrosSent, acceptedInRange, declinedInRange } = data.connections;
    const rows = [
        {
            name: 'pending_requests',
            value: fmt(pendingRequests),
            tone: pendingRequests > 0 ? ('warn' as const) : ('idle' as const),
        },
        { name: 'priority_intros', value: fmt(priorityIntrosSent), tone: 'ok' as const },
        { name: 'accepted_range', value: fmt(acceptedInRange), tone: 'ok' as const },
        { name: 'declined_range', value: fmt(declinedInRange), tone: 'idle' as const },
    ];

    return (
        <Shell title="Connections & Matches" meta={data.appliedRange.timeframe}>
            <Big unit="matches" unitWide>
                {fmt(totalMatches)}
            </Big>
            <dl className={`${styles.pushBottom} ${styles.failureList}`}>
                {rows.map((r) => (
                    <Row key={r.name} value={r.value}>
                        <Dot tone={r.tone} /> {r.name}
                    </Row>
                ))}
            </dl>
        </Shell>
    );
}

function ChatWidget({ data }: { data: AdminDashboardOverviewResponseDto }) {
    const { activeConversations, pendingMessageRequests, messagesInRange, totalCallSessions, callsInRange } = data.chat;
    const rows = [
        {
            name: 'msg_requests',
            value: fmt(pendingMessageRequests),
            tone: pendingMessageRequests > 0 ? ('warn' as const) : ('idle' as const),
        },
        { name: 'messages_range', value: fmt(messagesInRange), tone: 'ok' as const },
        { name: 'calls_range', value: `${fmt(callsInRange)} / ${fmt(totalCallSessions)}`, tone: 'idle' as const },
    ];

    return (
        <Shell title="Chat & Calls" meta={data.appliedRange.timeframe}>
            <Big unit="active" unitWide>
                {fmt(activeConversations)}
            </Big>
            <dl className={`${styles.pushBottom} ${styles.failureList}`}>
                {rows.map((r) => (
                    <Row key={r.name} value={r.value}>
                        <Dot tone={r.tone} /> {r.name}
                    </Row>
                ))}
            </dl>
        </Shell>
    );
}

function CastingWidget({ data }: { data: AdminDashboardOverviewResponseDto }) {
    const { totalSessions, completedSessions, inProgressSessions, completedInRange } = data.castingDirector;
    const completionRate = totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0;
    const rows = [
        { name: 'completed_total', value: fmt(completedSessions) },
        { name: 'in_progress', value: fmt(inProgressSessions) },
        { name: 'completed_range', value: fmt(completedInRange) },
    ];

    return (
        <Shell title="Casting Director" meta={<Delta value={completionRate} against="completion rate" suffix="done" />}>
            <Big unit="sessions" unitWide>
                {fmt(totalSessions)}
            </Big>
            <dl className={`${styles.pushBottom} ${styles.failureList}`}>
                {rows.map((r) => (
                    <Row key={r.name} value={r.value}>
                        {r.name}
                    </Row>
                ))}
            </dl>
        </Shell>
    );
}

function AdminTeamWidget({ data }: { data: AdminDashboardOverviewResponseDto }) {
    const { admin } = useAppSelector((state) => state.adminAuth);
    const canViewAuditLogs = Boolean(
        admin &&
        (admin.role === ADMIN_ROLES.SUPER_ADMIN || admin.permissions?.includes(ADMIN_PERMISSIONS.AUDIT_LOGS_VIEW)),
    );
    const { totalAdmins, activeAdmins, invitedAdmins, suspendedAdmins, supportAvailableAdmins, auditEventsInRange } =
        data.adminTeam;
    const rows = [
        { name: 'total_admins', value: fmt(totalAdmins), tone: 'idle' as const },
        {
            name: 'support_online',
            value: fmt(supportAvailableAdmins),
            tone: supportAvailableAdmins > 0 ? ('ok' as const) : ('warn' as const),
        },
        {
            name: 'invited_admins',
            value: fmt(invitedAdmins),
            tone: invitedAdmins > 0 ? ('warn' as const) : ('idle' as const),
        },
        {
            name: 'suspended_admins',
            value: fmt(suspendedAdmins),
            tone: suspendedAdmins > 0 ? ('err' as const) : ('idle' as const),
        },
        { name: 'audit_events', value: fmt(auditEventsInRange), tone: 'ok' as const },
    ];

    return (
        <Shell
            title="Admin Team & Audit"
            to={ADMIN_DASHBOARD_WIDGET_LINKS.adminTeam}
            meta={
                canViewAuditLogs ? (
                    <Link to={APP_ROUTES.ADMIN.AUDIT_LOGS} className={styles.shellTitleLink}>
                        <span>Audit Logs</span>
                        <span aria-hidden="true" className={styles.shellTitleArrow}>
                            ↗
                        </span>
                    </Link>
                ) : (
                    data.appliedRange.timeframe
                )
            }
        >
            <Big unit="active admins" unitWide>
                {fmt(activeAdmins)}
            </Big>
            <dl className={`${styles.pushBottom} ${styles.modelsGrid}`}>
                {rows.map((r) => (
                    <Row key={r.name} value={r.value}>
                        <Dot tone={r.tone} />
                        <span className={styles.truncate}>{r.name}</span>
                    </Row>
                ))}
            </dl>
        </Shell>
    );
}

function PlatformControlsWidget({ data }: { data: AdminDashboardOverviewResponseDto }) {
    const controls = [
        {
            name: 'maintenance_mode',
            enabled: data.platformControls.maintenanceMode,
            warnWhenOn: true,
        },
        {
            name: 'registrations',
            enabled: data.platformControls.allowRegistrations,
            warnWhenOn: false,
        },
        {
            name: 'subscriptions',
            enabled: data.platformControls.subscriptionsEnabled,
            warnWhenOn: false,
        },
        {
            name: 'priority_credits',
            enabled: data.platformControls.priorityCreditsEnabled,
            warnWhenOn: false,
        },
        {
            name: 'lumen_ai',
            enabled: data.platformControls.lumenEnabled,
            warnWhenOn: false,
        },
        {
            name: 'scene_partner',
            enabled: data.platformControls.scenePartnerEnabled,
            warnWhenOn: false,
        },
    ];

    const featureControls = controls.filter((c) => !c.warnWhenOn);
    const enabledCount = featureControls.filter((c) => c.enabled).length;

    return (
        <Shell
            title="Platform Controls"
            to={ADMIN_DASHBOARD_WIDGET_LINKS.platformControls}
            meta={
                <span className={styles.liveMeta}>
                    <Dot tone={data.platformControls.maintenanceMode ? 'warn' : 'ok'} pulse />
                    {data.platformControls.maintenanceMode ? 'maintenance' : 'operational'}
                </span>
            }
        >
            <Big unit="features active" unitWide>
                {`${enabledCount}/${featureControls.length}`}
            </Big>
            <dl className={`${styles.pushBottom} ${styles.controlsGrid}`}>
                {controls.map((c) => {
                    const badgeClass = c.warnWhenOn
                        ? c.enabled
                            ? styles.controlBadgeWarn
                            : styles.controlBadgeOff
                        : c.enabled
                          ? styles.controlBadgeOn
                          : styles.controlBadgeOff;
                    const dotTone = c.warnWhenOn ? (c.enabled ? 'warn' : 'idle') : c.enabled ? 'ok' : 'idle';
                    return (
                        <Row
                            key={c.name}
                            value={
                                <span className={`${styles.controlBadge} ${badgeClass}`}>
                                    <Dot tone={dotTone} />
                                    {c.enabled ? 'ON' : 'OFF'}
                                </span>
                            }
                        >
                            <span className={styles.truncate}>{c.name}</span>
                        </Row>
                    );
                })}
            </dl>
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
        case 'connections':
            return <ConnectionsWidget data={data} />;
        case 'chat':
            return <ChatWidget data={data} />;
        case 'casting':
            return <CastingWidget data={data} />;
        case 'adminTeam':
            return <AdminTeamWidget data={data} />;
        case 'platformControls':
            return <PlatformControlsWidget data={data} />;
    }
};

/* ------------------------------------------------------------------ *
 * Board
 * ------------------------------------------------------------------ */

export const AdminDashboardPage = () => {
    const { admin } = useAppSelector((state) => state.adminAuth);
    const isSuperAdmin = admin?.role === ADMIN_ROLES.SUPER_ADMIN;
    const [filter, setFilter] = useState<AdminDashboardFilterQuery>({
        timeframe: ADMIN_DASHBOARD_DEFAULT_TIMEFRAME,
    });

    const {
        data: response,
        isLoading,
        isFetching,
        isError,
        refetch,
    } = useGetAdminDashboardOverviewQuery(filter, {
        pollingInterval: ADMIN_DASHBOARD_AUTO_REFRESH_INTERVAL_MS,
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
                            <>
                                <span className={styles.appliedRangeBadge}>
                                    {`${formatDate(overview.appliedRange.from)} – ${formatDate(overview.appliedRange.to)}`}
                                </span>
                                <span className={styles.lastUpdated}>
                                    Updated {formatTimestamp(overview.generatedAt)}
                                </span>
                            </>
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

                <DashboardFilterBar onApply={setFilter} />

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
                            items={ADMIN_DASHBOARD_WIDGET_ITEMS}
                            renderItem={(item) => renderWidgetByKind((item as Widget).kind, overview)}
                        />
                    </section>
                )}

                {isSuperAdmin && <AdminRevenueMetrics filter={filter} />}
            </div>
        </AdminPageTransition>
    );
};
