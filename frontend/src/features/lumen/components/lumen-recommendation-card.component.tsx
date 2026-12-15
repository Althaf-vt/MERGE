import React from 'react';
import { LUMEN_RECOMMENDATION_STATUS, LUMEN_STATUS_LABELS } from '../constants/lumen.constants';
import type { LumenRecommendationDto, LumenRecommendationStatus } from '../types/lumen.types';
import styles from './lumen-recommendation-card.module.css';

interface LumenRecommendationCardProps {
    recommendation: LumenRecommendationDto;
    onOpenDetail: (id: string) => void;
}

const STATUS_STYLE_MAP: Record<LumenRecommendationStatus, string> = {
    PENDING: styles.statusPending,
    APPROVED_AND_SENT: styles.statusApproved,
    DISCARDED: styles.statusDiscarded,
    EXPIRED: styles.statusExpired,
};

const formatDateLabel = (isoDate: string): string => {
    const parsed = new Date(isoDate);
    if (Number.isNaN(parsed.getTime())) {
        return isoDate;
    }
    return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export const LumenRecommendationCard: React.FC<LumenRecommendationCardProps> = ({ recommendation, onOpenDetail }) => {
    const isPending = recommendation.status === LUMEN_RECOMMENDATION_STATUS.PENDING;
    const statusClass = STATUS_STYLE_MAP[recommendation.status];

    return (
        <article className={styles.card}>
            <div className={styles.topRow}>
                <div className={styles.badges}>
                    <span className={styles.codeBadge}>{recommendation.recommendationCode}</span>
                    <span className={`${styles.statusBadge} ${statusClass}`}>
                        {LUMEN_STATUS_LABELS[recommendation.status]}
                    </span>
                    {recommendation.isInstantMatch && <span className={styles.matchBadge}>Instant Match</span>}
                </div>
                <span className={styles.scoreBadge}>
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
                    {Math.round(recommendation.matchScore)}% Match
                </span>
            </div>

            <p className={styles.assessment}>{recommendation.assessment}</p>

            {recommendation.compatibilityHighlights.length > 0 && (
                <ul className={styles.highlights}>
                    {recommendation.compatibilityHighlights.slice(0, 3).map((highlight, idx) => (
                        <li key={idx} className={styles.highlightItem}>
                            {highlight}
                        </li>
                    ))}
                </ul>
            )}

            <div className={styles.footer}>
                <span className={styles.timestamp}>
                    <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <circle cx="12" cy="12" r="10" />
                        <polyline points="12 6 12 12 16 14" />
                    </svg>
                    {isPending
                        ? `Expires ${formatDateLabel(recommendation.expiresAt)}`
                        : recommendation.actedAt
                          ? `Updated ${formatDateLabel(recommendation.actedAt)}`
                          : `Scheduled ${recommendation.scheduledForLocalDate}`}
                </span>
                <button type="button" onClick={() => onOpenDetail(recommendation.id)} className={styles.actionButton}>
                    <span>{isPending ? 'Review & Send' : 'View Details'}</span>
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
                        <path d="M5 12h14" />
                        <path d="m12 5 7 7-7 7" />
                    </svg>
                </button>
            </div>
        </article>
    );
};
