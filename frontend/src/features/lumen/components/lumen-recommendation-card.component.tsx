import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE } from '../../../shared/components/motion';
import { LUMEN_RECOMMENDATION_STATUS, LUMEN_STATUS_LABELS } from '../constants/lumen.constants';
import type { LumenRecommendationDto, LumenRecommendationStatus } from '../types/lumen.types';
import styles from './lumen-recommendation-card.module.css';

interface LumenRecommendationCardProps {
    recommendation: LumenRecommendationDto;
    index?: number;
    onOpenDetail: (id: string) => void;
}

const STATUS_STYLE_MAP: Record<LumenRecommendationStatus, string> = {
    PENDING: styles.statusPending,
    APPROVED_AND_SENT: styles.statusApproved,
    DISCARDED: styles.statusDiscarded,
    EXPIRED: styles.statusExpired,
};

const formatCompactDate = (isoDate: string): string => {
    const parsed = new Date(isoDate);
    if (Number.isNaN(parsed.getTime())) {
        return isoDate;
    }
    return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

const formatCompactExpiry = (isoDate: string): string => {
    const parsed = new Date(isoDate);
    if (Number.isNaN(parsed.getTime())) {
        return isoDate;
    }
    const diffMs = parsed.getTime() - Date.now();
    if (diffMs <= 0) {
        return 'Expired';
    }
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    if (hours < 1) {
        return '< 1h left';
    }
    if (hours < 24) {
        return `${hours}h left`;
    }
    const days = Math.ceil(hours / 24);
    if (days <= 7) {
        return `${days}d left`;
    }
    return formatCompactDate(isoDate);
};

const formatFullDateTitle = (isoDate: string): string => {
    const parsed = new Date(isoDate);
    if (Number.isNaN(parsed.getTime())) {
        return isoDate;
    }
    return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export const LumenRecommendationCard: React.FC<LumenRecommendationCardProps> = ({
    recommendation,
    index = 0,
    onOpenDetail,
}) => {
    const shouldReduceMotion = useReducedMotion();
    const isPending = recommendation.status === LUMEN_RECOMMENDATION_STATUS.PENDING;
    const statusClass = STATUS_STYLE_MAP[recommendation.status];
    const candidate = recommendation.candidate;
    const displayName = candidate?.displayName ?? 'Curated Match';
    const locationLabel = [candidate?.city, candidate?.country].filter(Boolean).join(', ');

    return (
        <motion.article
            className={styles.card}
            onClick={() => onOpenDetail(recommendation.id)}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
                duration: shouldReduceMotion ? 0.01 : 0.38,
                delay: shouldReduceMotion ? 0 : Math.min(index * 0.04, 0.24),
                ease: EXPO_EASE,
            }}
            whileHover={shouldReduceMotion ? undefined : { y: -3 }}
        >
            <div className={styles.mediaWrap}>
                {candidate?.profilePhotoUrl ? (
                    <img src={candidate.profilePhotoUrl} alt={displayName} className={styles.photo} />
                ) : (
                    <div className={styles.photoFallback}>
                        <span className={styles.fallbackInitial}>{displayName.charAt(0).toUpperCase()}</span>
                    </div>
                )}
                <div className={styles.mediaGradient} />

                <div className={styles.topOverlay}>
                    <span className={styles.scoreBadge}>
                        <svg
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
                        </svg>
                        {Math.round(recommendation.matchScore)}% Match
                    </span>
                    <span className={`${styles.statusBadge} ${statusClass}`}>
                        {LUMEN_STATUS_LABELS[recommendation.status]}
                    </span>
                </div>

                <div className={styles.bottomOverlay}>
                    <h2 className={styles.candidateName}>
                        {displayName}
                        {candidate?.age ? `, ${candidate.age}` : ''}
                    </h2>
                    {locationLabel && <p className={styles.candidateLocation}>{locationLabel}</p>}
                </div>
            </div>

            <div className={styles.body}>
                {recommendation.isInstantMatch && (
                    <div className={styles.metaStrip}>
                        <span className={styles.matchBadge}>Instant Match</span>
                    </div>
                )}

                <p className={styles.assessment}>{recommendation.assessment}</p>

                {recommendation.compatibilityHighlights.length > 0 && (
                    <div className={styles.highlightChips}>
                        {recommendation.compatibilityHighlights.slice(0, 2).map((highlight, idx) => (
                            <span key={idx} className={styles.highlightChip}>
                                {highlight}
                            </span>
                        ))}
                    </div>
                )}

                <div className={styles.footer}>
                    <span
                        className={styles.timestamp}
                        title={
                            isPending
                                ? `Expires ${formatFullDateTitle(recommendation.expiresAt)}`
                                : recommendation.actedAt
                                  ? `Updated ${formatFullDateTitle(recommendation.actedAt)}`
                                  : recommendation.scheduledForLocalDate
                        }
                    >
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
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                        </svg>
                        {isPending
                            ? formatCompactExpiry(recommendation.expiresAt)
                            : recommendation.actedAt
                              ? formatCompactDate(recommendation.actedAt)
                              : recommendation.scheduledForLocalDate}
                    </span>
                    <motion.button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onOpenDetail(recommendation.id);
                        }}
                        whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
                        whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                        className={styles.actionButton}
                    >
                        <span>{isPending ? 'Review & Send' : 'View'}</span>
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
                            <path d="M5 12h14" />
                            <path d="m12 5 7 7-7 7" />
                        </svg>
                    </motion.button>
                </div>
            </div>
        </motion.article>
    );
};
