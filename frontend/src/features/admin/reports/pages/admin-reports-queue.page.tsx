import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppSelector } from '../../../../app/hooks';
import { AdminPageTransition } from '../../../../shared/admin/components/admin-page-transition.component';
import { APP_ROUTES } from '../../../../shared/constants/app-routes.constant';
import { getErrorMessage } from '../../../../shared/utils/error.util';
import { REPORT_SOURCE_LABELS } from '../../../reports/constants/report.constants';
import type {
    ReportClaimStatus,
    ReportSeverityRank,
    ReportSource,
    ReportStatus,
} from '../../../reports/types/report.types';
import { useGetAdminReportsQueueQuery } from '../api/admin-reports.api';
import { ReportQueueTable } from '../components/report-queue-table.component';
import {
    ADMIN_REPORT_POLICY,
    REPORT_CLAIM_STATUS_LABELS,
    REPORT_SEVERITY_LABELS,
    REPORT_STATUS_LABELS,
} from '../constants/admin-reports.constants';
import listStyles from '../../../../shared/admin/styles/admin-list-page.module.css';
import styles from './admin-reports-queue.module.css';

export const AdminReportsQueuePage: React.FC = () => {
    const navigate = useNavigate();
    const currentAdminId = useAppSelector((state) => state.adminAuth.admin?.id ?? '');

    const [page, setPage] = useState<number>(ADMIN_REPORT_POLICY.DEFAULT_PAGE);
    const [statusFilter, setStatusFilter] = useState<ReportStatus | 'ALL'>('PENDING');
    const [claimFilter, setClaimFilter] = useState<ReportClaimStatus | 'ALL'>('ALL');
    const [severityFilter, setSeverityFilter] = useState<ReportSeverityRank | 'ALL'>('ALL');
    const [sourceFilter, setSourceFilter] = useState<ReportSource | 'ALL'>('ALL');
    const [claimedByFilter, setClaimedByFilter] = useState<string>('');

    const {
        data: queueResponse,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetAdminReportsQueueQuery(
        {
            page,
            limit: ADMIN_REPORT_POLICY.DEFAULT_LIMIT,
            status: statusFilter === 'ALL' ? undefined : statusFilter,
            claimStatus: claimFilter === 'ALL' ? undefined : claimFilter,
            severityRank: severityFilter === 'ALL' ? undefined : severityFilter,
            source: sourceFilter === 'ALL' ? undefined : sourceFilter,
            claimedByAdminId: claimedByFilter || undefined,
        },
        {
            pollingInterval: 15000,
            skipPollingIfUnfocused: true,
        },
    );

    const queueData = queueResponse?.data;
    const isMyClaimsActive = Boolean(currentAdminId && claimedByFilter === currentAdminId);
    const hasActiveFilters =
        statusFilter !== 'PENDING' ||
        claimFilter !== 'ALL' ||
        severityFilter !== 'ALL' ||
        sourceFilter !== 'ALL' ||
        Boolean(claimedByFilter);

    const toggleMyClaims = () => {
        if (!currentAdminId) return;
        setClaimedByFilter((prev) => (prev === currentAdminId ? '' : currentAdminId));
        setPage(1);
    };

    const handleResetFilters = () => {
        setStatusFilter('PENDING');
        setClaimFilter('ALL');
        setSeverityFilter('ALL');
        setSourceFilter('ALL');
        setClaimedByFilter('');
        setPage(1);
    };

    return (
        <AdminPageTransition className={listStyles.container}>
            <header className={listStyles.header}>
                <div>
                    <h1 className={listStyles.title}>USER REPORT QUEUE</h1>
                    <p className={listStyles.subtitle}>
                        PRIORITY-RANKED SAFETY REPORTS · ATOMIC CLAIM-BASED INVESTIGATION &amp; ENFORCEMENT.
                    </p>
                </div>

                <div className={styles.controls}>
                    <select
                        aria-label="Filter by status"
                        className={listStyles.control}
                        value={statusFilter}
                        onChange={(e) => {
                            setStatusFilter(e.target.value as ReportStatus | 'ALL');
                            setPage(1);
                        }}
                    >
                        <option value="ALL">ALL STATUSES</option>
                        {(Object.keys(REPORT_STATUS_LABELS) as ReportStatus[]).map((key) => (
                            <option key={key} value={key}>
                                {REPORT_STATUS_LABELS[key].toUpperCase()}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Filter by claim status"
                        className={listStyles.control}
                        value={claimFilter}
                        onChange={(e) => {
                            setClaimFilter(e.target.value as ReportClaimStatus | 'ALL');
                            setPage(1);
                        }}
                    >
                        <option value="ALL">ALL CLAIM STATES</option>
                        {(Object.keys(REPORT_CLAIM_STATUS_LABELS) as ReportClaimStatus[]).map((key) => (
                            <option key={key} value={key}>
                                {REPORT_CLAIM_STATUS_LABELS[key].toUpperCase()}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Filter by severity"
                        className={listStyles.control}
                        value={String(severityFilter)}
                        onChange={(e) => {
                            const val = e.target.value;
                            setSeverityFilter(val === 'ALL' ? 'ALL' : (Number(val) as ReportSeverityRank));
                            setPage(1);
                        }}
                    >
                        <option value="ALL">ALL SEVERITIES</option>
                        {([4, 3, 2, 1] as ReportSeverityRank[]).map((rank) => (
                            <option key={rank} value={String(rank)}>
                                {REPORT_SEVERITY_LABELS[rank].toUpperCase()}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Filter by source"
                        className={listStyles.control}
                        value={sourceFilter}
                        onChange={(e) => {
                            setSourceFilter(e.target.value as ReportSource | 'ALL');
                            setPage(1);
                        }}
                    >
                        <option value="ALL">ALL SOURCES</option>
                        {(Object.keys(REPORT_SOURCE_LABELS) as ReportSource[]).map((key) => (
                            <option key={key} value={key}>
                                {REPORT_SOURCE_LABELS[key].toUpperCase()}
                            </option>
                        ))}
                    </select>

                    <button
                        type="button"
                        className={`${styles.filterBtn} ${isMyClaimsActive ? styles.filterBtnActive : ''}`}
                        onClick={toggleMyClaims}
                        title="Filter reports claimed by me"
                    >
                        MY CLAIMS
                    </button>

                    {hasActiveFilters && (
                        <button type="button" className={listStyles.actionButton} onClick={handleResetFilters}>
                            RESET
                        </button>
                    )}

                    <button
                        type="button"
                        className={listStyles.actionButton}
                        onClick={() => void refetch()}
                        disabled={isFetching}
                    >
                        {isFetching ? 'REFRESHING...' : 'REFRESH'}
                    </button>
                </div>
            </header>

            {isError && (
                <div className={styles.errorBanner} role="alert">
                    {getErrorMessage(error, 'Failed to load report moderation queue.')}
                </div>
            )}

            <ReportQueueTable
                items={queueData?.items ?? []}
                currentAdminId={currentAdminId}
                total={queueData?.total ?? 0}
                page={queueData?.page ?? page}
                limit={queueData?.limit ?? ADMIN_REPORT_POLICY.DEFAULT_LIMIT}
                isLoading={isLoading}
                isFetching={isFetching}
                onPageChange={setPage}
                onSelectReport={(reportId) => navigate(APP_ROUTES.ADMIN.REPORT_DETAIL(reportId))}
            />
        </AdminPageTransition>
    );
};
