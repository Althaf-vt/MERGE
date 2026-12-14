import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import styles from './admin-reports-queue.module.css';

export const AdminReportsQueuePage: React.FC = () => {
    const navigate = useNavigate();

    const [page, setPage] = useState<number>(ADMIN_REPORT_POLICY.DEFAULT_PAGE);
    const [statusFilter, setStatusFilter] = useState<ReportStatus | 'ALL'>('PENDING');
    const [claimFilter, setClaimFilter] = useState<ReportClaimStatus | 'ALL'>('ALL');
    const [severityFilter, setSeverityFilter] = useState<ReportSeverityRank | 'ALL'>('ALL');
    const [sourceFilter, setSourceFilter] = useState<ReportSource | 'ALL'>('ALL');

    const {
        data: queueResponse,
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
        },
        {
            pollingInterval: 15000,
            skipPollingIfUnfocused: true,
        },
    );

    const queueData = queueResponse?.data;
    const hasActiveFilters =
        statusFilter !== 'PENDING' || claimFilter !== 'ALL' || severityFilter !== 'ALL' || sourceFilter !== 'ALL';

    const handleResetFilters = () => {
        setStatusFilter('PENDING');
        setClaimFilter('ALL');
        setSeverityFilter('ALL');
        setSourceFilter('ALL');
        setPage(1);
    };

    return (
        <AdminPageTransition className={styles.pageContainer}>
            <header className={styles.pageHeader}>
                <div>
                    <h1 className={styles.pageTitle}>Report Moderation Queue</h1>
                    <p className={styles.pageSubtitle}>
                        Priority-ranked safety reports · Atomic claim-based investigation &amp; enforcement
                    </p>
                </div>
                <button
                    type="button"
                    className={styles.refreshBtn}
                    onClick={() => void refetch()}
                    disabled={isFetching}
                >
                    {isFetching ? 'Refreshing...' : 'Refresh Queue'}
                </button>
            </header>

            {isError && (
                <div className={styles.errorBanner} role="alert">
                    {getErrorMessage(error, 'Failed to load report moderation queue.')}
                </div>
            )}

            <section className={styles.queueSection} aria-label="Report queue filters and table">
                <div className={styles.toolbar}>
                    <div className={styles.filtersRow}>
                        <select
                            aria-label="Filter by status"
                            className={styles.filterSelect}
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value as ReportStatus | 'ALL');
                                setPage(1);
                            }}
                        >
                            <option value="ALL">All Statuses</option>
                            {(Object.keys(REPORT_STATUS_LABELS) as ReportStatus[]).map((key) => (
                                <option key={key} value={key}>
                                    {REPORT_STATUS_LABELS[key]}
                                </option>
                            ))}
                        </select>

                        <select
                            aria-label="Filter by claim status"
                            className={styles.filterSelect}
                            value={claimFilter}
                            onChange={(e) => {
                                setClaimFilter(e.target.value as ReportClaimStatus | 'ALL');
                                setPage(1);
                            }}
                        >
                            <option value="ALL">All Claim States</option>
                            {(Object.keys(REPORT_CLAIM_STATUS_LABELS) as ReportClaimStatus[]).map((key) => (
                                <option key={key} value={key}>
                                    {REPORT_CLAIM_STATUS_LABELS[key]}
                                </option>
                            ))}
                        </select>

                        <select
                            aria-label="Filter by severity"
                            className={styles.filterSelect}
                            value={String(severityFilter)}
                            onChange={(e) => {
                                const val = e.target.value;
                                setSeverityFilter(val === 'ALL' ? 'ALL' : (Number(val) as ReportSeverityRank));
                                setPage(1);
                            }}
                        >
                            <option value="ALL">All Severities</option>
                            {([4, 3, 2, 1] as ReportSeverityRank[]).map((rank) => (
                                <option key={rank} value={String(rank)}>
                                    {REPORT_SEVERITY_LABELS[rank]}
                                </option>
                            ))}
                        </select>

                        <select
                            aria-label="Filter by source"
                            className={styles.filterSelect}
                            value={sourceFilter}
                            onChange={(e) => {
                                setSourceFilter(e.target.value as ReportSource | 'ALL');
                                setPage(1);
                            }}
                        >
                            <option value="ALL">All Sources</option>
                            {(Object.keys(REPORT_SOURCE_LABELS) as ReportSource[]).map((key) => (
                                <option key={key} value={key}>
                                    {REPORT_SOURCE_LABELS[key]}
                                </option>
                            ))}
                        </select>

                        {hasActiveFilters && (
                            <button type="button" className={styles.clearBtn} onClick={handleResetFilters}>
                                Reset
                            </button>
                        )}
                    </div>
                </div>

                <ReportQueueTable
                    items={queueData?.items ?? []}
                    total={queueData?.total ?? 0}
                    page={queueData?.page ?? page}
                    totalPages={queueData?.totalPages ?? 1}
                    isLoading={isFetching && !queueData}
                    onPageChange={setPage}
                    onSelectReport={(reportId) => navigate(APP_ROUTES.ADMIN.REPORT_DETAIL(reportId))}
                />
            </section>
        </AdminPageTransition>
    );
};
