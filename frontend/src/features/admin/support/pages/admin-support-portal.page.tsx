import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAppSelector } from '../../../../app/hooks';
import { AdminPageTransition } from '../../../../shared/admin/components/admin-page-transition.component';
import { ADMIN_PERMISSIONS, ADMIN_ROLES } from '../../../../shared/admin/constants/admin-rbac.constants';
import { APP_ROUTES } from '../../../../shared/constants/app-routes.constant';
import { useToggleOwnSupportAvailabilityMutation } from '../../account/api/admin-account.api';
import {
    useGetAdminSupportMetricsQuery,
    useGetAdminSupportQueueQuery,
    useGetAdminSupportWorkloadQuery,
} from '../api/admin-support.api';
import { SupportCapacityHeader } from '../components/support-capacity-header.component';
import { SupportQueueTable } from '../components/support-queue-table.component';
import { ADMIN_SUPPORT_POLICY, ADMIN_SUPPORT_QUEUE_TABS } from '../constants/admin-support.constants';
import type { AdminSupportQueueView } from '../types/admin-support.types';
import styles from './admin-support-portal.module.css';

const isValidQueueView = (value: string | null): value is AdminSupportQueueView =>
    Boolean(value && ADMIN_SUPPORT_QUEUE_TABS.some((tab) => tab.key === value));

export const AdminSupportPortalPage: React.FC = () => {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const admin = useAppSelector((state) => state.adminAuth.admin);

    const canTriage = useMemo(() => {
        if (!admin) return false;
        if (admin.role === ADMIN_ROLES.SUPER_ADMIN) return true;
        return (admin.permissions || []).includes(ADMIN_PERMISSIONS.SUPPORT_TRIAGE);
    }, [admin]);

    const canReviewSafety = Boolean((admin?.permissions || []).includes(ADMIN_PERMISSIONS.SUPPORT_SAFETY_REVIEW));

    const initialViewParam = searchParams.get('view');
    const [activeView, setActiveView] = useState<AdminSupportQueueView>(
        isValidQueueView(initialViewParam) ? initialViewParam : canTriage ? 'NEEDS_MANUAL_TRIAGE' : 'UNASSIGNED',
    );
    const [page, setPage] = useState<number>(ADMIN_SUPPORT_POLICY.DEFAULT_PAGE);
    const [slaDueBefore, setSlaDueBefore] = useState<string>('');
    const [metricsDays, setMetricsDays] = useState<number>(ADMIN_SUPPORT_POLICY.METRICS_DEFAULT_DAYS);
    const [dutyError, setDutyError] = useState<string | null>(null);
    const [toggleSupportAvailability, { isLoading: isTogglingDuty }] = useToggleOwnSupportAvailabilityMutation();

    const canViewMetricsOrWorkload = useMemo(() => {
        if (!admin) return false;
        if (admin.role === ADMIN_ROLES.SUPER_ADMIN) return true;
        const perms = admin.permissions || [];
        return (
            perms.includes(ADMIN_PERMISSIONS.SUPPORT_VIEW) ||
            perms.includes(ADMIN_PERMISSIONS.SUPPORT_ASSIGN) ||
            perms.includes(ADMIN_PERMISSIONS.SUPPORT_SAFETY_REVIEW)
        );
    }, [admin]);

    const metricsRange = useMemo(() => {
        const to = new Date();
        const from = new Date(to.getTime() - metricsDays * 24 * 60 * 60 * 1000);
        return { from: from.toISOString(), to: to.toISOString() };
    }, [metricsDays]);

    const { data: queueRes, isFetching: isQueueLoading } = useGetAdminSupportQueueQuery(
        {
            view: activeView,
            slaDueBefore: slaDueBefore ? new Date(slaDueBefore).toISOString() : undefined,
            page,
            limit: ADMIN_SUPPORT_POLICY.DEFAULT_LIMIT,
        },
        {
            pollingInterval: 15000,
            skipPollingIfUnfocused: true,
        },
    );

    const {
        data: workloadRes,
        isLoading: isWorkloadLoading,
        refetch: refetchWorkload,
    } = useGetAdminSupportWorkloadQuery(undefined, {
        skip: !canViewMetricsOrWorkload,
    });

    const { data: metricsRes, isLoading: isMetricsLoading } = useGetAdminSupportMetricsQuery(metricsRange, {
        skip: !canViewMetricsOrWorkload,
    });

    const handleViewChange = (nextView: AdminSupportQueueView) => {
        setActiveView(nextView);
        setPage(1);
        setSearchParams({ view: nextView }, { replace: true });
    };

    const handleSlaDueBeforeChange = (value: string) => {
        setSlaDueBefore(value);
        setPage(1);
    };

    const handleToggleDuty = async () => {
        if (!admin || isTogglingDuty) {
            return;
        }
        setDutyError(null);
        try {
            await toggleSupportAvailability({ isAvailable: !admin.isAvailableForSupport }).unwrap();
            if (canViewMetricsOrWorkload) {
                void refetchWorkload();
            }
        } catch (err: unknown) {
            const message =
                err && typeof err === 'object' && 'data' in err
                    ? ((err as { data?: { error?: { message?: string }; message?: string } }).data?.error?.message ??
                      (err as { data?: { message?: string } }).data?.message ??
                      'Failed to update support duty status.')
                    : 'Failed to update support duty status.';
            setDutyError(message);
        }
    };

    const queueData = queueRes?.data;
    const workload = workloadRes?.data ?? [];
    const onDutyCount = workload.filter((agent) => agent.isAvailableForSupport).length;
    const totalActiveSlots = workload.reduce((sum, agent) => sum + agent.activeCount, 0);
    const totalMaxSlots = workload.reduce((sum, agent) => sum + agent.maxCapacity, 0);

    return (
        <AdminPageTransition>
            <div className={styles.pageContainer}>
                <header className={styles.pageHeader}>
                    <div>
                        <h1 className={styles.pageTitle}>Support Operations Portal</h1>
                        <p className={styles.pageSubtitle}>
                            Manage triage, SLA queues, safety escalations, and agent support capacity
                        </p>
                    </div>
                    <div className={styles.headerActions}>
                        {canViewMetricsOrWorkload && !isWorkloadLoading && workload.length > 0 && (
                            <span
                                className={styles.capacitySummaryPill}
                                title="Active support agents and ticket capacity across the team"
                            >
                                {onDutyCount}/{workload.length} ON DUTY &middot; {totalActiveSlots}/{totalMaxSlots}{' '}
                                SLOTS
                            </span>
                        )}
                        <button
                            type="button"
                            className={`${styles.dutyBtn} ${admin?.isAvailableForSupport ? styles.dutyBtnOn : ''}`}
                            onClick={handleToggleDuty}
                            disabled={isTogglingDuty}
                            aria-pressed={Boolean(admin?.isAvailableForSupport)}
                            title={
                                admin?.isAvailableForSupport
                                    ? 'Click to pause support duty'
                                    : 'Click to go on support duty'
                            }
                        >
                            {isTogglingDuty
                                ? 'Updating...'
                                : admin?.isAvailableForSupport
                                  ? 'Support Duty: On'
                                  : 'Support Duty: Off'}
                        </button>
                    </div>
                </header>

                {dutyError && (
                    <div className={styles.dutyErrorBanner} role="alert">
                        <span>{dutyError}</span>
                        <button
                            type="button"
                            className={styles.dismissErrorBtn}
                            onClick={() => setDutyError(null)}
                            aria-label="Dismiss duty error"
                        >
                            &times;
                        </button>
                    </div>
                )}

                {canViewMetricsOrWorkload && (
                    <SupportCapacityHeader
                        metrics={metricsRes?.data}
                        isMetricsLoading={isMetricsLoading}
                        metricsDays={metricsDays}
                        onMetricsDaysChange={setMetricsDays}
                    />
                )}

                <SupportQueueTable
                    activeView={activeView}
                    onViewChange={handleViewChange}
                    slaDueBefore={slaDueBefore}
                    onSlaDueBeforeChange={handleSlaDueBeforeChange}
                    items={queueData?.items ?? []}
                    viewCounts={queueData?.viewCounts}
                    canTriage={canTriage}
                    canReviewSafety={canReviewSafety}
                    total={queueData?.total ?? 0}
                    page={queueData?.page ?? page}
                    totalPages={queueData?.totalPages ?? 1}
                    isLoading={isQueueLoading}
                    onPageChange={setPage}
                    onSelectTicket={(ticketId) => navigate(APP_ROUTES.ADMIN.SUPPORT_TICKET_DETAIL(ticketId))}
                />
            </div>
        </AdminPageTransition>
    );
};
