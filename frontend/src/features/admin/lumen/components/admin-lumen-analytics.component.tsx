import React from 'react';
import { getErrorMessage } from '../../../../shared/utils/error.util';
import { LUMEN_ACTIVITY_EVENT_LABELS } from '../constants/admin-lumen.constants';
import type { AdminLumenAnalyticsResponseDto } from '../types/admin-lumen.types';
import styles from './admin-lumen-analytics.module.css';

interface AdminLumenAnalyticsProps {
    analytics?: AdminLumenAnalyticsResponseDto;
    isLoading: boolean;
    isError: boolean;
    error?: unknown;
}

export const AdminLumenAnalytics: React.FC<AdminLumenAnalyticsProps> = ({ analytics, isLoading, isError, error }) => {
    if (isLoading) {
        return <div className={styles.stateBox}>Loading Lumen analytics...</div>;
    }

    if (isError) {
        return <div className={styles.errorBox}>{getErrorMessage(error)}</div>;
    }

    if (!analytics) {
        return <div className={styles.stateBox}>No analytics data available.</div>;
    }

    const kpis = [
        { label: 'Total Recommendations', value: analytics.totalRecommendations },
        { label: 'Approval Rate', value: `${analytics.approvalRate}%` },
        { label: 'Avg Match Score', value: `${analytics.averageMatchScore}%` },
        { label: 'Pending', value: analytics.pendingCount },
        { label: 'Approved & Sent', value: analytics.approvedCount },
        { label: 'Discarded', value: analytics.discardedCount },
        { label: 'Expired', value: analytics.expiredCount },
        { label: 'Instant Matches', value: analytics.instantMatchCount },
        { label: 'Drafts Edited', value: analytics.draftEditedCount },
        { label: 'AI Fallbacks', value: analytics.aiFallbackCount },
    ];

    return (
        <div className={styles.wrapper}>
            <div className={styles.kpiGrid}>
                {kpis.map((kpi) => (
                    <div key={kpi.label} className={styles.kpiCard}>
                        <span className={styles.kpiLabel}>{kpi.label}</span>
                        <strong className={styles.kpiValue}>{kpi.value}</strong>
                    </div>
                ))}
            </div>

            <section className={styles.panel}>
                <h2 className={styles.panelTitle}>Activity Event Breakdown</h2>
                {analytics.eventBreakdown.length === 0 ? (
                    <p className={styles.muted}>No activity events recorded yet.</p>
                ) : (
                    <ul className={styles.eventList}>
                        {analytics.eventBreakdown.map((item) => (
                            <li key={item.eventType} className={styles.eventRow}>
                                <span>{LUMEN_ACTIVITY_EVENT_LABELS[item.eventType] ?? item.eventType}</span>
                                <strong>{item.count}</strong>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
};
