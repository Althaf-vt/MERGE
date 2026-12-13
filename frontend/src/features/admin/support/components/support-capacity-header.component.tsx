import React from 'react';
import { formatDurationMs } from '../utils/admin-support.utils';
import type { SupportAgentWorkloadSummaryDto, SupportOperationalMetricsDto } from '../types/admin-support.types';
import styles from './support-queue-components.module.css';

interface SupportCapacityHeaderProps {
    workload: SupportAgentWorkloadSummaryDto[];
    isWorkloadLoading: boolean;
    metrics?: SupportOperationalMetricsDto;
    isMetricsLoading: boolean;
    metricsDays: number;
    onMetricsDaysChange: (days: number) => void;
    currentAdminId?: string;
}

export const SupportCapacityHeader: React.FC<SupportCapacityHeaderProps> = ({
    workload,
    isWorkloadLoading,
    metrics,
    isMetricsLoading,
    metricsDays,
    onMetricsDaysChange,
    currentAdminId,
}) => {
    const onDutyCount = workload.filter((agent) => agent.isAvailableForSupport).length;
    const totalActive = workload.reduce((sum, agent) => sum + agent.activeCount, 0);
    const totalCapacity = workload.reduce((sum, agent) => sum + agent.maxCapacity, 0);

    return (
        <section className={styles.headerSection} aria-label="Support capacity and operational metrics">
            <div className={styles.capacityCard}>
                <div className={styles.cardTopRow}>
                    <div>
                        <h2 className={styles.cardTitle}>Agent Capacity &amp; Duty Roster</h2>
                        <p className={styles.cardSubtitle}>
                            {isWorkloadLoading
                                ? 'Loading roster...'
                                : `${onDutyCount} of ${workload.length} agents on duty · ${totalActive} / ${totalCapacity} active slots`}
                        </p>
                    </div>
                </div>
                {!isWorkloadLoading && workload.length > 0 && (
                    <div className={styles.agentChips}>
                        {workload.map((agent) => {
                            const isSelf = currentAdminId === agent.adminId;
                            const isFull = agent.activeCount >= agent.maxCapacity;
                            return (
                                <div
                                    key={agent.adminId}
                                    className={`${styles.agentChip} ${agent.isAvailableForSupport ? styles.agentOnDuty : styles.agentOffDuty}`}
                                >
                                    <span className={styles.agentDot} />
                                    <span className={styles.agentIdText}>
                                        {isSelf ? 'You' : `${agent.adminId.slice(0, 8)}…`}
                                    </span>
                                    <span className={`${styles.agentLoad} ${isFull ? styles.agentLoadFull : ''}`}>
                                        {agent.activeCount}/{agent.maxCapacity}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <div className={styles.metricsCard}>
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
