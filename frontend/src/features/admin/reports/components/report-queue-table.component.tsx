import React from 'react';
import { REPORT_REASON_LABELS, REPORT_SOURCE_LABELS } from '../../../reports/constants/report.constants';
import {
    REPORT_AI_SIGNAL_LABELS,
    REPORT_CLAIM_STATUS_LABELS,
    REPORT_SEVERITY_LABELS,
    REPORT_STATUS_LABELS,
} from '../constants/admin-reports.constants';
import type { AdminReportQueueItemDto } from '../types/admin-reports.types';
import styles from '../pages/admin-reports-queue.module.css';

interface ReportQueueTableProps {
    items: readonly AdminReportQueueItemDto[];
    total: number;
    page: number;
    totalPages: number;
    isLoading: boolean;
    onPageChange: (page: number) => void;
    onSelectReport: (reportId: string) => void;
}

const formatTimestamp = (iso: string): string => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
        return iso;
    }
    return date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

export const ReportQueueTable: React.FC<ReportQueueTableProps> = ({
    items,
    total,
    page,
    totalPages,
    isLoading,
    onPageChange,
    onSelectReport,
}) => {
    return (
        <div>
            <div className={styles.tableWrapper}>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>Report</th>
                            <th>Reported User</th>
                            <th>Reason &amp; Source</th>
                            <th>Severity &amp; Score</th>
                            <th>Claim</th>
                            <th>Status</th>
                            <th>Submitted</th>
                            <th />
                        </tr>
                    </thead>
                    <tbody>
                        {isLoading ? (
                            <tr>
                                <td colSpan={8} className={styles.emptyCell}>
                                    Loading report moderation queue...
                                </td>
                            </tr>
                        ) : items.length === 0 ? (
                            <tr>
                                <td colSpan={8} className={styles.emptyCell}>
                                    No reports match the current filters.
                                </td>
                            </tr>
                        ) : (
                            items.map((item) => {
                                const { report, openReportCount, isUrgentUnclaimed } = item;
                                return (
                                    <tr
                                        key={report.id}
                                        className={`${styles.row} ${isUrgentUnclaimed ? styles.urgentRow : ''}`}
                                        onClick={() => onSelectReport(report.id)}
                                    >
                                        <td>
                                            <div className={styles.reportCode}>{report.reportCode}</div>
                                            {isUrgentUnclaimed && <span className={styles.urgentTag}>URGENT SLA</span>}
                                        </td>
                                        <td>
                                            <div className={styles.primaryText}>
                                                {report.reportedUserId.slice(0, 8)}…
                                            </div>
                                            {openReportCount > 0 && (
                                                <span
                                                    className={
                                                        openReportCount >= 3 ? styles.repeatBadge : styles.metaText
                                                    }
                                                >
                                                    {openReportCount} open report{openReportCount === 1 ? '' : 's'}
                                                </span>
                                            )}
                                        </td>
                                        <td>
                                            <div className={styles.primaryText}>
                                                {REPORT_REASON_LABELS[report.reason]}
                                            </div>
                                            <div className={styles.metaText}>
                                                {REPORT_SOURCE_LABELS[report.source]}
                                                {report.evidenceCount > 0 ? ` · ${report.evidenceCount} evidence` : ''}
                                            </div>
                                        </td>
                                        <td>
                                            <span
                                                className={`${styles.badge} ${styles[`severity${report.severityRank}`]}`}
                                            >
                                                {REPORT_SEVERITY_LABELS[report.severityRank]}
                                            </span>
                                            <div className={styles.metaText}>
                                                Score {report.queuePriorityScore}
                                                {report.aiSignal !== 'NOT_EVALUATED'
                                                    ? ` · ${REPORT_AI_SIGNAL_LABELS[report.aiSignal]}`
                                                    : ''}
                                            </div>
                                        </td>
                                        <td>
                                            <span className={styles.badge}>
                                                {REPORT_CLAIM_STATUS_LABELS[report.claimDetails.status]}
                                            </span>
                                            {report.claimDetails.claimedByAdminId && (
                                                <div className={styles.metaText}>
                                                    Admin {report.claimDetails.claimedByAdminId.slice(0, 8)}…
                                                </div>
                                            )}
                                        </td>
                                        <td>
                                            <span className={styles.badge}>{REPORT_STATUS_LABELS[report.status]}</span>
                                        </td>
                                        <td className={styles.metaText}>{formatTimestamp(report.createdAt)}</td>
                                        <td>
                                            <button
                                                type="button"
                                                className={styles.openBtn}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onSelectReport(report.id);
                                                }}
                                            >
                                                Inspect
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            <div className={styles.pagination}>
                <span className={styles.metaText}>
                    Showing page {page} of {Math.max(1, totalPages)} ({total} reports)
                </span>
                <div className={styles.pageButtons}>
                    <button
                        type="button"
                        className={styles.pageBtn}
                        disabled={page <= 1}
                        onClick={() => onPageChange(page - 1)}
                    >
                        Previous
                    </button>
                    <button
                        type="button"
                        className={styles.pageBtn}
                        disabled={page >= totalPages}
                        onClick={() => onPageChange(page + 1)}
                    >
                        Next
                    </button>
                </div>
            </div>
        </div>
    );
};
