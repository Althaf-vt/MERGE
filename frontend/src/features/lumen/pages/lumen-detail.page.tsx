import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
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
                <button type="button" onClick={() => navigate(APP_ROUTES.APP.LUMEN)} className={styles.pageButton}>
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
                </button>
            </div>

            {isLoading && <div className={styles.stateBox}>Loading recommendation details...</div>}
            {isError && <div className={styles.errorBox}>{getErrorMessage(error)}</div>}

            {recommendation && (
                <div className={styles.detailGrid}>
                    <aside className={styles.heroCard}>
                        {candidate?.profilePhotoUrl ? (
                            <img src={candidate.profilePhotoUrl} alt={displayName} className={styles.heroPhoto} />
                        ) : (
                            <div className={styles.heroFallback}>{displayName.charAt(0).toUpperCase()}</div>
                        )}
                        <div className={styles.heroGradient} />

                        <div className={styles.heroTopBadges}>
                            <span className={styles.heroScorePill}>{Math.round(recommendation.matchScore)}% Match</span>
                            <span className={styles.heroStatusPill}>{LUMEN_STATUS_LABELS[recommendation.status]}</span>
                        </div>

                        <div className={styles.heroBottom}>
                            <h1 className={styles.heroName}>
                                {displayName}
                                {candidate?.age ? `, ${candidate.age}` : ''}
                            </h1>
                            {locationLabel && <p className={styles.heroLocation}>{locationLabel}</p>}

                            <div className={styles.heroTrustRow}>
                                {candidate?.isKycVerified && <span className={styles.trustBadge}>KYC Verified</span>}
                                {candidate?.isPhotoVerified && (
                                    <span className={styles.trustBadge}>Photo Verified</span>
                                )}
                                {recommendation.isInstantMatch && (
                                    <span className={styles.trustBadge}>Instant Match</span>
                                )}
                            </div>
                        </div>
                    </aside>

                    <div className={styles.detailColumn}>
                        <section className={styles.detailCard}>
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
                        </section>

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
                </div>
            )}
        </div>
    );
};
