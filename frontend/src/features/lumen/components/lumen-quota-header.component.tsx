import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { PageHeader } from '../../../shared/components/ui/page-header/page-header.component';
import type { LumenQuotaStatusDto } from '../types/lumen.types';
import styles from './lumen-quota-header.module.css';

interface LumenQuotaHeaderProps {
    quota?: LumenQuotaStatusDto;
    isToggling: boolean;
    onToggle: (enabled: boolean) => void;
}

export const LumenQuotaHeader: React.FC<LumenQuotaHeaderProps> = ({ quota, isToggling, onToggle }) => {
    const shouldReduceMotion = useReducedMotion();
    const isEnabled = quota?.lumenEnabled ?? false;

    return (
        <PageHeader
            title="Lumen"
            subtitle="Handpicked matches with icebreakers you approve first."
            className={styles.quotaPageHeader}
            badge={
                <span className={styles.eyebrow}>
                    <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
                    </svg>
                    <span>AI Matchmaker</span>
                </span>
            }
            actions={
                <div className={styles.controls}>
                    {quota && (
                        <div className={styles.metrics}>
                            <span className={styles.metricPill}>
                                <span className={styles.metricDotToday} aria-hidden="true" />
                                <span className={styles.metricLabel}>Today</span>
                                <strong className={styles.metricValue}>
                                    {quota.generatedToday}/{quota.dailyQuota}
                                </strong>
                            </span>
                            <span className={styles.metricPill}>
                                <span className={styles.metricDotPending} aria-hidden="true" />
                                <span className={styles.metricLabel}>Pending</span>
                                <strong className={styles.metricValue}>
                                    {quota.pendingCount}/{quota.maxPendingBacklog}
                                </strong>
                            </span>
                        </div>
                    )}

                    <div className={`${styles.toggleCard} ${isEnabled ? styles.toggleCardActive : ''}`}>
                        <span className={styles.toggleStatusText}>{isEnabled ? 'Lumen Active' : 'Lumen Paused'}</span>
                        <motion.button
                            type="button"
                            role="switch"
                            aria-checked={isEnabled}
                            aria-busy={isToggling}
                            aria-label={`Toggle Lumen recommendations. Currently ${isEnabled ? 'active' : 'paused'}`}
                            disabled={!quota}
                            onClick={() => {
                                if (isToggling || !quota) return;
                                onToggle(!isEnabled);
                            }}
                            className={`${styles.toggleSwitch} ${isEnabled ? styles.toggleSwitchActive : ''}`}
                        >
                            <motion.span
                                className={styles.toggleKnob}
                                initial={false}
                                animate={{ x: isEnabled ? 18 : 0 }}
                                transition={
                                    shouldReduceMotion
                                        ? { duration: 0.01 }
                                        : { type: 'spring', stiffness: 400, damping: 34 }
                                }
                                aria-hidden="true"
                            />
                        </motion.button>
                    </div>
                </div>
            }
        />
    );
};
