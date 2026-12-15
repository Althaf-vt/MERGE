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
                    Back to Lumen Inbox
                </button>
            </div>

            {isLoading && <div className={styles.stateBox}>Loading recommendation details...</div>}
            {isError && <div className={styles.errorBox}>{getErrorMessage(error)}</div>}

            {recommendation && (
                <>
                    <section className={styles.detailCard}>
                        <div className={styles.candidateHeader}>
                            {candidate?.profilePhotoUrl ? (
                                <img
                                    src={candidate.profilePhotoUrl}
                                    alt={candidate.displayName}
                                    className={styles.avatar}
                                />
                            ) : (
                                <div className={styles.avatar}>
                                    {(candidate?.displayName ?? 'L').charAt(0).toUpperCase()}
                                </div>
                            )}
                            <div>
                                <h1 className={styles.sectionHeading}>
                                    {candidate?.displayName ?? 'Match Candidate'}
                                    {candidate?.age ? `, ${candidate.age}` : ''}
                                </h1>
                                <p className={styles.pageInfo}>
                                    {[candidate?.city, candidate?.country].filter(Boolean).join(', ') ||
                                        recommendation.recommendationCode}{' '}
                                    · {Math.round(recommendation.matchScore)}% Match ·{' '}
                                    {LUMEN_STATUS_LABELS[recommendation.status]}
                                </p>
                            </div>
                        </div>

                        <p>{recommendation.assessment}</p>

                        {recommendation.compatibilityHighlights.length > 0 && (
                            <div>
                                <h2 className={styles.sectionHeading}>Compatibility Highlights</h2>
                                <ul className={styles.bulletList}>
                                    {recommendation.compatibilityHighlights.map((item, idx) => (
                                        <li key={idx}>{item}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {recommendation.selectionReasons.length > 0 && (
                            <div>
                                <h2 className={styles.sectionHeading}>Why Lumen Selected This Match</h2>
                                <ul className={styles.bulletList}>
                                    {recommendation.selectionReasons.map((item, idx) => (
                                        <li key={idx}>{item}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {recommendation.alignmentAreas.length > 0 && (
                            <div>
                                <h2 className={styles.sectionHeading}>Alignment Areas</h2>
                                <ul className={styles.bulletList}>
                                    {recommendation.alignmentAreas.map((item, idx) => (
                                        <li key={idx}>{item}</li>
                                    ))}
                                </ul>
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
                </>
            )}
        </div>
    );
};
