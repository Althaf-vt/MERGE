import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useNavigate, useParams } from 'react-router-dom';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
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
import { LUMEN_STATUS_LABELS } from '../constants/lumen.constants';
import styles from './lumen-inbox.module.css';

export const LumenDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const shouldReduceMotion = useReducedMotion();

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

    const handleDiscard = async () => {
        if (!recommendation) return;
        try {
            await discardRecommendation(recommendation.id).unwrap();
            toast.notify('Recommendation discarded.', 'info');
        } catch (err: unknown) {
            toast.notify(getErrorMessage(err), 'error');
        }
    };

    return (
        <div className={styles.container}>
            <div>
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
                                    {Math.round(recommendation.matchScore)}% Match
                                </span>
                                <span className={styles.heroStatusPill}>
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
                                <p className={styles.assessmentText}>{recommendation.assessment}</p>

                                {recommendation.compatibilityHighlights.length > 0 && (
                                    <div className={styles.insightGroup}>
                                        <h2 className={styles.sectionHeading}>Compatibility Highlights</h2>
                                        <div className={styles.chipGrid}>
                                            {recommendation.compatibilityHighlights.map((item, idx) => (
                                                <span key={idx} className={styles.insightChip}>
                                                    {item}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {recommendation.selectionReasons.length > 0 && (
                                    <div className={styles.insightGroup}>
                                        <h2 className={styles.sectionHeading}>Why You Match</h2>
                                        <div className={styles.chipGrid}>
                                            {recommendation.selectionReasons.map((item, idx) => (
                                                <span key={idx} className={styles.insightChip}>
                                                    {item}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {recommendation.alignmentAreas.length > 0 && (
                                    <div className={styles.insightGroup}>
                                        <h2 className={styles.sectionHeading}>Alignment Areas</h2>
                                        <div className={styles.chipGrid}>
                                            {recommendation.alignmentAreas.map((item, idx) => (
                                                <span key={idx} className={styles.insightChip}>
                                                    {item}
                                                </span>
                                            ))}
                                        </div>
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
                                onDiscard={handleDiscard}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
