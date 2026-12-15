import React from 'react';
import type { LumenQuotaStatusDto } from '../types/lumen.types';
import styles from './lumen-quota-header.module.css';

interface LumenQuotaHeaderProps {
    quota?: LumenQuotaStatusDto;
    isToggling: boolean;
    onToggle: (enabled: boolean) => void;
}

export const LumenQuotaHeader: React.FC<LumenQuotaHeaderProps> = ({ quota, isToggling, onToggle }) => {
    const isEnabled = quota?.lumenEnabled ?? false;

    return (
        <header className={styles.header}>
            <div className={styles.titleBlock}>
                <div className={styles.eyebrow}>
                    <svg
                        width="15"
                        height="15"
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
                    <span>Lumen AI Concierge</span>
                </div>
                <h1 className={styles.title}>Daily Curated Matches</h1>
                <p className={styles.subtitle}>
                    Thoughtful compatibility recommendations with personalized icebreakers you review before sending.
                </p>
            </div>

            <div className={styles.controls}>
                {quota && (
                    <div className={styles.metrics}>
                        <span className={styles.metricPill}>
                            Today: <strong>{quota.generatedToday}</strong>/{quota.dailyQuota}
                        </span>
                        <span className={styles.metricPill}>
                            Pending: <strong>{quota.pendingCount}</strong>/{quota.maxPendingBacklog}
                        </span>
                    </div>
                )}

                <button
                    type="button"
                    role="switch"
                    aria-checked={isEnabled}
                    disabled={isToggling || !quota}
                    onClick={() => onToggle(!isEnabled)}
                    className={`${styles.toggleButton} ${isEnabled ? styles.toggleActive : styles.toggleInactive}`}
                >
                    <span className={styles.toggleTrack}>
                        <span className={styles.toggleThumb} />
                    </span>
                    <span>{isToggling ? 'Updating...' : isEnabled ? 'Lumen Active' : 'Lumen Paused'}</span>
                </button>
            </div>
        </header>
    );
};
