import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useNavigate, useParams } from 'react-router-dom';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { ConfirmModal } from '../../../shared/components/ui/modal/confirm-modal.component';
import { SkeletonDetailLayout } from '../../../shared/components/ui/skeleton/skeleton-presets.component';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { toast } from '../../../shared/utils/toast.util';
import {
    useApproveLumenRecommendationMutation,
    useDiscardLumenRecommendationMutation,
    useGetUserLumenRecommendationDetailQuery,
} from '../api/lumen.api';
import { LumenDraftEditor } from '../components/lumen-draft-editor.component';
import { LUMEN_RECOMMENDATION_STATUS, LUMEN_STATUS_LABELS } from '../constants/lumen.constants';
import styles from './lumen-inbox.module.css';

type InsightTabKey = 'highlights' | 'reasons' | 'alignment';

const formatCompactDetailTiming = (isoDate: string, isPending: boolean): string => {
    const parsed = new Date(isoDate);
    if (Number.isNaN(parsed.getTime())) {
        return isoDate;
    }
    if (!isPending) {
        return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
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
    return `${days}d left`;
};

export const LumenDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const shouldReduceMotion = useReducedMotion();
    const [activeInsightTab, setActiveInsightTab] = useState<InsightTabKey>('highlights');
    const [hoveredInsightTab, setHoveredInsightTab] = useState<InsightTabKey | null>(null);
    const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);

    const {
        data: response,
        isLoading,
        isError,
        error,
    } = useGetUserLumenRecommendationDetailQuery(id ?? '', {
        skip: !id,
    });
    const [approveRecommendation, { isLoading: isApproving }] = useApproveLumenRecommendationMutation();
    const [discardRecommendation, { isLoading: isDiscarding }] = useDiscardLumenRecommendationMutation();

    const detail = response?.data;
    const recommendation = detail?.recommendation;
    const candidate = detail?.candidate;
    const displayName = candidate?.displayName ?? 'Match Candidate';
    const locationLabel = [candidate?.city, candidate?.country].filter(Boolean).join(', ');
    const isPending = recommendation?.status === LUMEN_RECOMMENDATION_STATUS.PENDING;

    const insightTabs = useMemo(() => {
        if (!recommendation) return [];
        const tabs: { key: InsightTabKey; label: string; items: string[] }[] = [];
        if (recommendation.compatibilityHighlights.length > 0) {
            tabs.push({ key: 'highlights', label: 'Highlights', items: recommendation.compatibilityHighlights });
        }
        if (recommendation.selectionReasons.length > 0) {
            tabs.push({ key: 'reasons', label: 'Why You Match', items: recommendation.selectionReasons });
        }
        if (recommendation.alignmentAreas.length > 0) {
            tabs.push({ key: 'alignment', label: 'Alignment', items: recommendation.alignmentAreas });
        }
        return tabs;
    }, [recommendation]);

    const resolvedInsightTab = insightTabs.find((tab) => tab.key === activeInsightTab) ?? insightTabs[0] ?? null;

    const handleApprove = async (editedMessage?: string) => {
        if (!recommendation) return;
        try {
            const result = await approveRecommendation({ id: recommendation.id, editedMessage }).unwrap();
            toast.notify(
                result.data?.isMatch
                    ? "It's a mutual match! Your connection is now active."
                    : 'Recommendation approved and icebreaker sent!',
                'success',
            );
        } catch (err: unknown) {
            toast.notify(getErrorMessage(err), 'error');
        }
    };

    const handleConfirmDiscard = async () => {
        if (!recommendation) return;
        try {
            await discardRecommendation(recommendation.id).unwrap();
            setIsDiscardModalOpen(false);
            toast.notify('Recommendation discarded.', 'info');
        } catch (err: unknown) {
            toast.notify(getErrorMessage(err), 'error');
        }
    };

    const statusPillClass =
        recommendation?.status === LUMEN_RECOMMENDATION_STATUS.PENDING
            ? styles.heroStatusPending
            : recommendation?.status === LUMEN_RECOMMENDATION_STATUS.APPROVED_AND_SENT
              ? styles.heroStatusApproved
              : recommendation?.status === LUMEN_RECOMMENDATION_STATUS.EXPIRED
                ? styles.heroStatusExpired
                : styles.heroStatusDiscarded;

    return (
        <div className={styles.container}>
            <div className={styles.topActionBar}>
                <motion.button
                    type="button"
                    onClick={() => navigate(APP_ROUTES.APP.LUMEN)}
                    whileHover={shouldReduceMotion ? undefined : { x: -2 }}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                    className={styles.pageButton}
                >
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
                        <path d="m15 18-6-6 6-6" />
                    </svg>
                    <span>Back to Lumen Inbox</span>
                </motion.button>

                {recommendation && (
                    <span className={styles.detailMetaPill}>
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
                        <span>
                            {isPending
                                ? formatCompactDetailTiming(recommendation.expiresAt, true)
                                : recommendation.actedAt
                                  ? formatCompactDetailTiming(recommendation.actedAt, false)
                                  : recommendation.scheduledForLocalDate}
                        </span>
                    </span>
                )}
            </div>

            <AnimatePresence mode="wait">
                {isLoading && (
                    <motion.div
                        key="lumen-detail-loading"
                        initial={shouldReduceMotion ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.2, ease: SILK_EASE }}
                    >
                        <SkeletonDetailLayout tone="brand" />
                    </motion.div>
                )}

                {isError && (
                    <motion.div
                        key="lumen-detail-error"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.22, ease: SILK_EASE }}
                        className={styles.errorBox}
                    >
                        {getErrorMessage(error)}
                    </motion.div>
                )}

                {!isLoading && !isError && recommendation && (
                    <motion.div
                        key={recommendation.id}
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.28, ease: SILK_EASE }}
                        className={styles.detailGrid}
                    >
                        <motion.aside
                            initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: shouldReduceMotion ? 0.01 : 0.34, ease: EXPO_EASE }}
                            className={styles.heroCard}
                        >
                            {candidate?.profilePhotoUrl ? (
                                <img src={candidate.profilePhotoUrl} alt={displayName} className={styles.heroPhoto} />
                            ) : (
                                <div className={styles.heroFallback}>{displayName.charAt(0).toUpperCase()}</div>
                            )}
                            <div className={styles.heroGradient} />

                            <div className={styles.heroTopBadges}>
                                <span className={styles.heroScorePill}>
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
                                <span className={`${styles.heroStatusPill} ${statusPillClass}`}>
                                    {LUMEN_STATUS_LABELS[recommendation.status]}
                                </span>
                            </div>

                            <div className={styles.heroBottom}>
                                <h1 className={styles.heroName}>
                                    {displayName}
                                    {candidate?.age ? `, ${candidate.age}` : ''}
                                </h1>
                                {locationLabel && <p className={styles.heroLocation}>{locationLabel}</p>}

                                <div className={styles.heroTrustRow}>
                                    {candidate?.isKycVerified && (
                                        <span className={styles.trustBadge}>KYC Verified</span>
                                    )}
                                    {candidate?.isPhotoVerified && (
                                        <span className={styles.trustBadge}>Photo Verified</span>
                                    )}
                                    {recommendation.isInstantMatch && (
                                        <span className={styles.trustBadge}>Instant Match</span>
                                    )}
                                </div>
                            </div>
                        </motion.aside>

                        <div className={styles.detailColumn}>
                            <motion.section
                                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: shouldReduceMotion ? 0.01 : 0.36,
                                    delay: 0.04,
                                    ease: EXPO_EASE,
                                }}
                                className={styles.detailCard}
                            >
                                <div className={styles.assessmentCallout}>
                                    <div className={styles.assessmentEyebrow}>
                                        <svg
                                            width="13"
                                            height="13"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2.2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            aria-hidden="true"
                                        >
                                            <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
                                        </svg>
                                        <span>AI Assessment</span>
                                    </div>
                                    <p className={styles.assessmentText}>{recommendation.assessment}</p>
                                </div>

                                {insightTabs.length > 0 && resolvedInsightTab && (
                                    <div className={styles.insightTabsSection}>
                                        <div
                                            className={styles.insightTabs}
                                            role="tablist"
                                            aria-label="Compatibility insights"
                                            onMouseLeave={() => setHoveredInsightTab(null)}
                                        >
                                            {insightTabs.map((tab) => {
                                                const isActive = resolvedInsightTab.key === tab.key;
                                                const isHovered = hoveredInsightTab === tab.key;
                                                return (
                                                    <button
                                                        key={tab.key}
                                                        type="button"
                                                        role="tab"
                                                        aria-selected={isActive}
                                                        onClick={() => setActiveInsightTab(tab.key)}
                                                        onMouseEnter={() => setHoveredInsightTab(tab.key)}
                                                        className={`${styles.insightTabButton} ${isActive ? styles.insightTabActive : ''}`}
                                                    >
                                                        {isHovered && !isActive && (
                                                            <motion.span
                                                                layoutId="lumen-detail-hover-pill"
                                                                className={styles.tabHoverPill}
                                                                transition={
                                                                    shouldReduceMotion
                                                                        ? { duration: 0.01 }
                                                                        : {
                                                                              type: 'spring',
                                                                              stiffness: 360,
                                                                              damping: 32,
                                                                          }
                                                                }
                                                            />
                                                        )}
                                                        {isActive && (
                                                            <motion.span
                                                                layoutId="lumen-detail-active-pill"
                                                                className={styles.tabActivePill}
                                                                transition={
                                                                    shouldReduceMotion
                                                                        ? { duration: 0.01 }
                                                                        : {
                                                                              type: 'spring',
                                                                              stiffness: 320,
                                                                              damping: 26,
                                                                              mass: 0.9,
                                                                          }
                                                                }
                                                            />
                                                        )}
                                                        <span className={styles.tabLabel}>{tab.label}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        <AnimatePresence mode="wait">
                                            <motion.div
                                                key={resolvedInsightTab.key}
                                                role="tabpanel"
                                                initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                                                transition={{
                                                    duration: shouldReduceMotion ? 0.01 : 0.2,
                                                    ease: SILK_EASE,
                                                }}
                                                className={styles.insightList}
                                            >
                                                {resolvedInsightTab.items.map((item, idx) => (
                                                    <motion.div
                                                        key={item}
                                                        initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                                                        animate={{ opacity: 1, y: 0 }}
                                                        transition={{
                                                            duration: shouldReduceMotion ? 0.01 : 0.24,
                                                            delay: shouldReduceMotion ? 0 : Math.min(idx * 0.035, 0.18),
                                                            ease: EXPO_EASE,
                                                        }}
                                                        className={styles.insightChip}
                                                    >
                                                        <span className={styles.insightDot} aria-hidden="true" />
                                                        <span>{item}</span>
                                                    </motion.div>
                                                ))}
                                            </motion.div>
                                        </AnimatePresence>
                                    </div>
                                )}
                            </motion.section>

                            <LumenDraftEditor
                                key={recommendation.id}
                                initialDraft={recommendation.initialDraftMessage}
                                finalSentMessage={recommendation.finalSentMessage}
                                draftEdited={recommendation.draftEdited}
                                status={recommendation.status}
                                isSubmitting={isApproving || isDiscarding}
                                onApprove={handleApprove}
                                onDiscard={() => setIsDiscardModalOpen(true)}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <ConfirmModal
                isOpen={isDiscardModalOpen}
                title="Discard recommendation?"
                description="This match and its draft icebreaker will be moved to Discarded."
                tone="danger"
                cancelLabel="Keep Reviewing"
                confirmLabel="Discard"
                loadingLabel="Discarding..."
                isConfirming={isDiscarding}
                onConfirm={handleConfirmDiscard}
                onClose={() => !isDiscarding && setIsDiscardModalOpen(false)}
            />
        </div>
    );
};
