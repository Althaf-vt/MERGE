import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { PendingCardProps } from '../types/connections.types';
import { formatRelativeTimestamp } from '../utils/relative-time.util';
import styles from './pending-card.module.css';

export const PendingCard: React.FC<PendingCardProps> = ({
    request,
    onAccept,
    onDecline,
    onCancel,
    onViewProfile,
    isAccepting = false,
    isDeclining = false,
    isCancelling = false,
    disabled = false,
}) => {
    const [imageError, setImageError] = useState(false);
    const [nowMs] = useState(() => Date.now());
    const shouldReduceMotion = useReducedMotion();

    const isIncoming = !request.isRequester;
    const initial = request.partnerName?.trim()?.charAt(0)?.toUpperCase() || '?';

    return (
        <article className={styles.card} aria-label={`Pending request from ${request.partnerName}`}>
            {/* Media Container */}
            <div className={styles.imageContainer}>
                {request.partnerPhotoUrl && !imageError ? (
                    <img
                        src={request.partnerPhotoUrl}
                        alt={request.partnerName}
                        className={styles.avatarImage}
                        onError={() => setImageError(true)}
                        loading="lazy"
                    />
                ) : (
                    <div className={styles.fallbackAvatar}>
                        <span className={styles.avatarInitialCircle}>
                            <span className={styles.avatarInitial}>{initial}</span>
                        </span>
                    </div>
                )}

                {/* Direction Badge */}
                <div className={styles.topBadges}>
                    <span
                        className={`${styles.directionBadge} ${isIncoming ? styles.badgeIncoming : styles.badgeOutgoing}`}
                    >
                        {isIncoming ? 'Received' : 'Sent'}
                    </span>
                </div>
            </div>

            {/* Information & Action Body */}
            <div className={styles.cardBody}>
                <div className={styles.metaRow}>
                    <h3 className={styles.partnerName} title={request.partnerName}>
                        {request.partnerName}
                    </h3>
                    <span className={styles.timestamp}>
                        {isIncoming ? 'Received' : 'Sent'} {formatRelativeTimestamp(request.createdAt, nowMs)}
                    </span>
                </div>

                {/* Action Buttons based on Direction */}
                <div className={styles.actionsContainer}>
                    {isIncoming ? (
                        <>
                            {/* Primary Accept */}
                            <button
                                type="button"
                                className={styles.acceptButton}
                                onClick={() => onAccept(request.id)}
                                disabled={disabled || isAccepting || isDeclining}
                            >
                                {isAccepting ? (
                                    <>
                                        <span className={styles.spinner} />
                                        <span>Accepting...</span>
                                    </>
                                ) : (
                                    <span>Accept</span>
                                )}
                            </button>

                            {/* Secondary Row (Profile + Decline) */}
                            <div className={styles.secondaryRow}>
                                {onViewProfile && (
                                    <button
                                        type="button"
                                        className={styles.profileButton}
                                        onClick={() => onViewProfile(request.partnerId)}
                                        disabled={disabled}
                                    >
                                        Profile
                                    </button>
                                )}
                                <button
                                    type="button"
                                    className={styles.declineButton}
                                    onClick={() => onDecline(request.id)}
                                    disabled={disabled || isAccepting || isDeclining}
                                >
                                    {isDeclining ? 'Declining...' : 'Decline'}
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className={styles.sentActionsRow}>
                            <div className={styles.cancelWrapper}>
                                <motion.button
                                    type="button"
                                    className={styles.cancelButton}
                                    onClick={() => onCancel(request.id)}
                                    disabled={disabled || isCancelling}
                                    aria-label={`Cancel request to ${request.partnerName}`}
                                    whileHover={
                                        disabled || isCancelling || shouldReduceMotion
                                            ? undefined
                                            : { scale: 1.07, y: -1 }
                                    }
                                    whileTap={
                                        disabled || isCancelling || shouldReduceMotion ? undefined : { scale: 0.92 }
                                    }
                                    transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                                >
                                    {isCancelling ? (
                                        <span className={styles.spinnerDanger} />
                                    ) : (
                                        <svg
                                            width="17"
                                            height="17"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        >
                                            <path d="M9 14 4 9l5-5" />
                                            <path d="M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11" />
                                        </svg>
                                    )}
                                </motion.button>
                                <span className={styles.cancelTooltip} aria-hidden="true">
                                    Cancel request
                                </span>
                            </div>

                            {onViewProfile && (
                                <button
                                    type="button"
                                    className={styles.profileButton}
                                    onClick={() => onViewProfile(request.partnerId)}
                                    disabled={disabled}
                                >
                                    Profile
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </article>
    );
};
