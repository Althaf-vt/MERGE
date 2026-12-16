import React from 'react';
import { DISCOVERY_ACTION_LABELS, PRIORITY_INTRO_CONSTANTS } from '../../constants/discovery.constants';
import type { CandidateDetailActionsProps } from '../../types/discovery.types';
import styles from './candidate-detail-actions.module.css';

export const CandidateDetailActions: React.FC<CandidateDetailActionsProps> = ({
    onPass,
    onReviewLater,
    onShortlist,
    onConnect,
    onOpenPriorityIntro,
    showPriorityIntro = true,
    priorityIntroCreditCost = PRIORITY_INTRO_CONSTANTS.CREDIT_COST,
    completedAction = null,
    disabled = false,
}) => {
    const isFinalized = completedAction === 'CONNECTED' || completedAction === 'MATCHED';
    const isReviewLaterDone = completedAction === 'REVIEW_LATER';
    const isShortlistedDone = completedAction === 'SHORTLISTED';
    const isPriorityIntroDone = completedAction === 'PRIORITY_INTRO_SENT';

    const connectLabel =
        completedAction === 'MATCHED'
            ? 'Matched!'
            : completedAction === 'CONNECTED'
              ? 'Request Sent'
              : 'Express Interest';

    return (
        <div className={styles.stickyDock} role="region" aria-label="Candidate profile actions">
            <div className={styles.actionsInner}>
                <div className={styles.circleGroup}>
                    {/* Pass */}
                    <button
                        type="button"
                        className={styles.actionItem}
                        onClick={onPass}
                        disabled={disabled || isFinalized}
                        aria-label="Pass on this profile"
                    >
                        <span className={`${styles.circleBtn} ${styles.passBtn}`}>
                            <svg
                                width="20"
                                height="20"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <line x1="18" y1="6" x2="6" y2="18" />
                                <line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                        </span>
                        <span className={styles.label}>{DISCOVERY_ACTION_LABELS.PASS}</span>
                    </button>

                    {/* Review Later */}
                    <button
                        type="button"
                        className={styles.actionItem}
                        onClick={onReviewLater}
                        disabled={disabled || isFinalized || isReviewLaterDone}
                        aria-label="Save profile to review later"
                    >
                        <span
                            className={`${styles.circleBtn} ${styles.neutralBtn} ${
                                isReviewLaterDone ? styles.neutralBtnActive : ''
                            }`}
                        >
                            <svg
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill={isReviewLaterDone ? 'currentColor' : 'none'}
                                stroke="currentColor"
                                strokeWidth="2.1"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                            </svg>
                        </span>
                        <span className={styles.label}>
                            {isReviewLaterDone ? 'Saved' : DISCOVERY_ACTION_LABELS.REVIEW_LATER}
                        </span>
                    </button>

                    {/* Shortlist */}
                    <button
                        type="button"
                        className={styles.actionItem}
                        onClick={onShortlist}
                        disabled={disabled || isFinalized || isShortlistedDone}
                        aria-label="Shortlist profile"
                    >
                        <span
                            className={`${styles.circleBtn} ${styles.shortlistBtn} ${
                                isShortlistedDone ? styles.shortlistBtnActive : ''
                            }`}
                        >
                            <svg
                                width="19"
                                height="19"
                                viewBox="0 0 24 24"
                                fill={isShortlistedDone ? 'currentColor' : 'none'}
                                stroke="currentColor"
                                strokeWidth="2.1"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                            </svg>
                        </span>
                        <span className={styles.label}>
                            {isShortlistedDone ? 'Shortlisted' : DISCOVERY_ACTION_LABELS.SHORTLIST}
                        </span>
                    </button>

                    {/* Express Interest / Connect */}
                    <button
                        type="button"
                        className={styles.actionItem}
                        onClick={onConnect}
                        disabled={disabled || isFinalized}
                        aria-label="Express interest and send connection request"
                    >
                        <span
                            className={`${styles.circleBtn} ${styles.connectBtn} ${
                                completedAction === 'CONNECTED' || completedAction === 'MATCHED'
                                    ? styles.connectBtnDone
                                    : ''
                            }`}
                        >
                            {completedAction === 'CONNECTED' || completedAction === 'MATCHED' ? (
                                <svg
                                    width="22"
                                    height="22"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <polyline points="20 6 9 17 4 12" />
                                </svg>
                            ) : (
                                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                                </svg>
                            )}
                        </span>
                        <span className={`${styles.label} ${styles.connectLabel}`}>{connectLabel}</span>
                    </button>
                </div>

                {/* Priority Intro (Verified Backend Feature) */}
                {showPriorityIntro && (
                    <button
                        type="button"
                        className={`${styles.priorityIntroBtn} ${isPriorityIntroDone ? styles.priorityIntroBtnDone : ''}`}
                        onClick={onOpenPriorityIntro}
                        disabled={disabled || isFinalized || isPriorityIntroDone}
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                        </svg>
                        <span>{isPriorityIntroDone ? 'Intro Sent' : DISCOVERY_ACTION_LABELS.PRIORITY_INTRO}</span>
                        {!isPriorityIntroDone && (
                            <span className={styles.creditBadge}>
                                {priorityIntroCreditCost} {priorityIntroCreditCost === 1 ? 'Credit' : 'Credits'}
                            </span>
                        )}
                    </button>
                )}
            </div>
        </div>
    );
};
