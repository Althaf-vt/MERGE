import React from 'react';
import { formatDurationMs } from '../utils/admin-support.utils';
import type { SupportOperationalMetricsDto } from '../types/admin-support.types';
import styles from './support-queue-components.module.css';

interface SupportCapacityHeaderProps {
    metrics?: SupportOperationalMetricsDto;
    isMetricsLoading: boolean;
    metricsDays: number;
    onMetricsDaysChange: (days: number) => void;
}

export const SupportCapacityHeader: React.FC<SupportCapacityHeaderProps> = ({
    metrics,
    isMetricsLoading,
    metricsDays,
    onMetricsDaysChange,
}) => {
    return (
        <section className={styles.headerSection} aria-label="Support operational metrics">
            <div className={styles.kpiSection}>
                <div className={styles.cardTopRow}>
                    <h2 className={styles.cardTitle}>Operational Snapshot</h2>
                    <select
                        className={styles.rangeSelect}
                        value={metricsDays}
                        onChange={(e) => onMetricsDaysChange(Number(e.target.value))}
                        aria-label="Operational metrics time window"
                    >
                        <option value={1}>Last 24h</option>
                        <option value={7}>Last 7 days</option>
                        <option value={30}>Last 30 days</option>
                    </select>
                </div>
                {isMetricsLoading || !metrics ? (
                    <p className={styles.cardSubtitle}>Loading metrics...</p>
                ) : (
                    <div className={styles.kpiGrid}>
                        <div className={styles.kpiItem}>
                            <span className={styles.kpiLabel}>Total</span>
                            <span className={styles.kpiValue}>{metrics.totalTicketCount}</span>
                        </div>
                        <div className={styles.kpiItem}>
                            <span className={styles.kpiLabel}>Needs Triage</span>
                            <span className={styles.kpiValue}>{metrics.manualTriageCount}</span>
                        </div>
                        <div className={styles.kpiItem}>
                            <span className={styles.kpiLabel}>Unassigned</span>
                            <span className={styles.kpiValue}>{metrics.unassignedBacklogCount}</span>
                        </div>
                        <div className={styles.kpiItem}>
                            <span className={styles.kpiLabel}>SLA Breached</span>
                            <span
                                className={`${styles.kpiValue} ${metrics.slaBreachCount > 0 ? styles.kpiDanger : ''}`}
                            >
                                {metrics.slaBreachCount}
                            </span>
                        </div>
                        <div className={styles.kpiItem}>
                            <span className={styles.kpiLabel}>Safety Escalations</span>
                            <span
                                className={`${styles.kpiValue} ${metrics.activeEscalationCount > 0 ? styles.kpiDanger : ''}`}
                            >
                                {metrics.activeEscalationCount}
                            </span>
                        </div>
                        <div className={styles.kpiItem}>
                            <span className={styles.kpiLabel}>Oldest Waiting</span>
                            <span className={styles.kpiValue}>
                                {formatDurationMs(metrics.oldestWaitingTicketAgeMs)}
                            </span>
                        </div>
                    </div>
                )}
            </div>
        </section>
    );
};
