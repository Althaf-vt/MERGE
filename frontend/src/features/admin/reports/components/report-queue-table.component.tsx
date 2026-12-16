import React from 'react';
import { AdminPagination } from '../../../../shared/admin/components/admin-pagination.component';
import { AdminTable } from '../../../../shared/admin/components/admin-table.component';
import type { AdminTableColumn } from '../../../../shared/admin/types/admin-ui.types';
import { REPORT_REASON_LABELS, REPORT_SOURCE_LABELS } from '../../../reports/constants/report.constants';
import {
    REPORT_AI_SIGNAL_LABELS,
    REPORT_CLAIM_STATUS_LABELS,
    REPORT_SEVERITY_LABELS,
    REPORT_STATUS_LABELS,
} from '../constants/admin-reports.constants';
import type { AdminReportQueueItemDto } from '../types/admin-reports.types';
import listStyles from '../../../../shared/admin/styles/admin-list-page.module.css';
import styles from '../pages/admin-reports-queue.module.css';

interface ReportQueueTableProps {
    items: readonly AdminReportQueueItemDto[];
    currentAdminId: string;
    total: number;
    page: number;
    limit: number;
    isLoading: boolean;
    isFetching: boolean;
    onPageChange: (page: number) => void;
    onSelectReport: (reportId: string) => void;
}

const formatTimestamp = (iso: string): string => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
        return iso;
    }
    return date.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

export const ReportQueueTable: React.FC<ReportQueueTableProps> = ({
    items,
    currentAdminId,
    total,
    page,
    limit,
    isLoading,
    isFetching,
    onPageChange,
    onSelectReport,
}) => {
    const columns: AdminTableColumn<AdminReportQueueItemDto>[] = [
        {
            id: 'report',
            header: 'REPORT',
            render: ({ report, isUrgentUnclaimed }) => (
                <div className={styles.cellStack}>
                    <span className={styles.primaryText}>{report.reportCode}</span>
                    {isUrgentUnclaimed && <span className={`${styles.badge} ${styles.urgentTag}`}>URGENT SLA</span>}
                </div>
            ),
        },
        {
            id: 'reportedUser',
            header: 'REPORTED USER',
            render: ({ report, openReportCount }) => (
                <div className={styles.cellStack}>
                    <span className={styles.primaryText}>{report.reportedUserId.slice(0, 10)}…</span>
                    {openReportCount > 0 && (
                        <span
                            className={openReportCount >= 3 ? `${styles.badge} ${styles.repeatBadge}` : styles.subText}
                        >
                            {openReportCount} OPEN REPORT{openReportCount === 1 ? '' : 'S'}
                        </span>
                    )}
                </div>
            ),
        },
        {
            id: 'reason',
            header: 'REASON & SOURCE',
            render: ({ report }) => (
                <div className={styles.cellStack}>
                    <span className={styles.primaryText}>{REPORT_REASON_LABELS[report.reason]}</span>
                    <span className={styles.subText}>
                        {REPORT_SOURCE_LABELS[report.source]}
                        {report.evidenceCount > 0 ? ` · ${report.evidenceCount} EVIDENCE` : ''}
                    </span>
                </div>
            ),
        },
        {
            id: 'severity',
            header: 'SEVERITY & SCORE',
            render: ({ report }) => (
                <div className={styles.cellStack}>
                    <span className={`${styles.badge} ${styles[`severity_${report.severityRank}`]}`}>
                        {REPORT_SEVERITY_LABELS[report.severityRank]}
                    </span>
                    <span className={styles.subText}>
                        SCORE {report.queuePriorityScore}
                        {report.aiSignal !== 'NOT_EVALUATED' ? ` · ${REPORT_AI_SIGNAL_LABELS[report.aiSignal]}` : ''}
                    </span>
                </div>
            ),
        },
        {
            id: 'claim',
            header: 'CLAIM STATE',
            render: ({ report }) => (
                <div className={styles.cellStack}>
                    <span className={`${styles.badge} ${styles[`claim_${report.claimDetails.status}`]}`}>
                        {REPORT_CLAIM_STATUS_LABELS[report.claimDetails.status]}
                    </span>
                    {report.claimDetails.status === 'CLAIMED' && report.claimDetails.claimedByAdminId && (
                        <span className={styles.subText}>
                            BY:{' '}
                            {report.claimDetails.claimedByAdminId === currentAdminId
                                ? 'YOU'
                                : report.claimDetails.claimedByAdminId.slice(0, 10)}
                        </span>
                    )}
                </div>
            ),
        },
        {
            id: 'status',
            header: 'STATUS',
            render: ({ report }) => (
                <span className={`${styles.badge} ${styles[`status_${report.status}`]}`}>
                    {REPORT_STATUS_LABELS[report.status]}
                </span>
            ),
        },
        {
            id: 'created',
            header: 'SUBMITTED',
            render: ({ report }) => <span className={styles.subText}>{formatTimestamp(report.createdAt)}</span>,
        },
        {
            id: 'actions',
            header: 'ACTIONS',
            render: ({ report }) => (
                <button
                    type="button"
                    className={listStyles.actionButton}
                    onClick={(e) => {
                        e.stopPropagation();
                        onSelectReport(report.id);
                    }}
                >
                    {report.status !== 'PENDING'
                        ? 'VIEW'
                        : report.claimDetails.status === 'UNCLAIMED'
                          ? 'CLAIM'
                          : 'REVIEW'}
                </button>
            ),
        },
    ];

    return (
        <>
            <AdminTable
                columns={columns}
                data={[...items]}
                keyExtractor={(item) => item.report.id}
                isLoading={isLoading}
                isFetching={isFetching}
                loadingMessage="LOADING REPORT MODERATION QUEUE..."
                emptyMessage="NO REPORTS MATCH THE CURRENT FILTERS."
                onRowClick={(item) => onSelectReport(item.report.id)}
            />

            <AdminPagination
                page={page}
                limit={limit}
                total={total}
                onPageChange={onPageChange}
                isLoading={isLoading}
            />
        </>
    );
};
