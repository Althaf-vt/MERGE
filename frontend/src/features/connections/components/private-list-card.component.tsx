import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { PrivateListType } from '../../../shared/types/connections.types';
import type { PrivateListCardProps } from '../types/connections.types';
import { PRIORITY_INTRO_LIMITS } from '../constants/connections.constants';
import { formatRelativeTimestamp } from '../utils/relative-time.util';
import styles from './private-list-card.module.css';

export const PrivateListCard: React.FC<PrivateListCardProps> = ({
    item,
    onConnect,
    onPriorityIntro,
    onMove,
    onRemove,
    onViewProfile,
    showPriorityIntro = true,
    priorityIntroCreditCost = PRIORITY_INTRO_LIMITS.CREDIT_COST,
    isConnecting = false,
    isMoving = false,
    isRemoving = false,
    disabled = false,
}) => {
    const [imageError, setImageError] = useState(false);
    const [nowMs] = useState(() => Date.now());
    const shouldReduceMotion = useReducedMotion();

    const isShortlist = item.listType === 'SHORTLIST';
    const isRequestPending = Boolean(item.hasPendingConnectionRequest);
    const hasIncoming = Boolean(item.hasIncomingConnectionRequest);
    const isIncomingMatch = hasIncoming && !isRequestPending;
    const initial = item.targetName?.trim()?.charAt(0)?.toUpperCase() || '?';

    const handleToggleList = () => {
        const nextType: PrivateListType = isShortlist ? 'REVIEW_LATER' : 'SHORTLIST';
        onMove(item.targetUserId, nextType);
    };

    const connectDisabled = disabled || isRequestPending || isConnecting || isMoving || isRemoving;
    const priorityDisabled = disabled || isConnecting || isMoving || isRemoving;
    const moveDisabled = disabled || isMoving || isConnecting || isRemoving;
    const removeDisabled = disabled || isRemoving || isConnecting || isMoving;

    const connectLabel = isRequestPending ? 'Request sent' : isIncomingMatch ? 'Accept & match' : 'Connect';
    const moveLabel = isShortlist ? 'Move to review later' : 'Move to shortlist';
    const priorityLabel = `Priority intro (${priorityIntroCreditCost} ${priorityIntroCreditCost === 1 ? 'credit' : 'credits'})`;

    return (
        <article
            className={styles.card}
            aria-label={`${isShortlist ? 'Shortlisted' : 'Saved'} profile: ${item.targetName}`}
        >
            {/* Media Container */}
            <div className={styles.imageContainer}>
                {item.targetPhotoUrl && !imageError ? (
                    <img
                        src={item.targetPhotoUrl}
                        alt={item.targetName}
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

                {/* Status Tag Pill */}
                <span className={styles.statusBadge}>{isShortlist ? 'Shortlisted' : 'Review Later'}</span>
            </div>

            {/* Information & Action Body */}
            <div className={styles.cardBody}>
                <div className={styles.metaRow}>
                    <h3 className={styles.partnerName} title={item.targetName}>
                        {item.targetName}
                    </h3>
                    <span className={styles.timestamp}>
                        {isShortlist ? 'Shortlisted' : 'Saved'} {formatRelativeTimestamp(item.createdAt, nowMs)}
                    </span>
                </div>

                {/* Single Horizontal Icon Action Row */}
                <div className={styles.actionsRow}>
                    {/* 1. Connect / Match / Sent */}
                    <div className={styles.connectWrapper}>
                        <motion.button
                            type="button"
                            className={`${styles.connectButton} ${isRequestPending ? styles.connectButtonSent : ''} ${isIncomingMatch ? styles.connectButtonMatch : ''}`}
                            onClick={() => onConnect(item.targetUserId)}
                            disabled={connectDisabled}
                            aria-label={
                                isRequestPending
                                    ? `Connection request already sent to ${item.targetName}`
                                    : isIncomingMatch
                                      ? `Accept connection request and match with ${item.targetName}`
                                      : `Send connection request to ${item.targetName}`
                            }
                            whileHover={connectDisabled || shouldReduceMotion ? undefined : { y: -1 }}
                            whileTap={connectDisabled || shouldReduceMotion ? undefined : { scale: 0.96 }}
                            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                        >
                            {isConnecting ? (
                                <span className={styles.spinner} />
                            ) : isRequestPending ? (
                                <svg
                                    width="17"
                                    height="17"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <polyline points="20 6 9 17 4 12" />
                                </svg>
                            ) : isIncomingMatch ? (
                                <svg
                                    width="17"
                                    height="17"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.1"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
                                </svg>
                            ) : (
                                <svg
                                    width="17"
                                    height="17"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.1"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <line x1="22" y1="2" x2="11" y2="13" />
                                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                                </svg>
                            )}
                        </motion.button>
                        <span className={`${styles.tooltip} ${styles.tooltipLeft}`} aria-hidden="true">
                            {connectLabel}
                        </span>
                    </div>

                    {/* 2. Priority Intro */}
                    {showPriorityIntro && (
                        <div className={styles.iconActionWrapper}>
                            <motion.button
                                type="button"
                                className={styles.priorityIntroButton}
                                onClick={() => onPriorityIntro(item.targetUserId, item.targetName)}
                                disabled={priorityDisabled}
                                aria-label={`Send Priority Introduction to ${item.targetName}`}
                                whileHover={priorityDisabled || shouldReduceMotion ? undefined : { scale: 1.07, y: -1 }}
                                whileTap={priorityDisabled || shouldReduceMotion ? undefined : { scale: 0.92 }}
                                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                </svg>
                            </motion.button>
                            <span className={styles.tooltip} aria-hidden="true">
                                {priorityLabel}
                            </span>
                        </div>
                    )}

                    {/* Optional Profile View */}
                    {onViewProfile && (
                        <div className={styles.iconActionWrapper}>
                            <motion.button
                                type="button"
                                className={styles.profileButton}
                                onClick={() => onViewProfile(item.targetUserId)}
                                disabled={disabled || isConnecting || isMoving || isRemoving}
                                aria-label={`View ${item.targetName}'s profile`}
                                whileHover={disabled || shouldReduceMotion ? undefined : { scale: 1.07, y: -1 }}
                                whileTap={disabled || shouldReduceMotion ? undefined : { scale: 0.92 }}
                                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                            >
                                <svg
                                    width="16"
                                    height="16"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                                    <circle cx="12" cy="7" r="4" />
                                </svg>
                            </motion.button>
                            <span className={styles.tooltip} aria-hidden="true">
                                View profile
                            </span>
                        </div>
                    )}

                    {/* 3. Move between Shortlist & Review Later */}
                    <div className={styles.iconActionWrapper}>
                        <motion.button
                            type="button"
                            className={styles.moveButton}
                            onClick={handleToggleList}
                            disabled={moveDisabled}
                            aria-label={moveLabel}
                            whileHover={moveDisabled || shouldReduceMotion ? undefined : { scale: 1.07, y: -1 }}
                            whileTap={moveDisabled || shouldReduceMotion ? undefined : { scale: 0.92 }}
                            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                        >
                            {isMoving ? (
                                <span className={styles.spinnerSmall} />
                            ) : isShortlist ? (
                                <svg
                                    width="16"
                                    height="16"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <circle cx="12" cy="12" r="10" />
                                    <polyline points="12 6 12 12 16 14" />
                                </svg>
                            ) : (
                                <svg
                                    width="16"
                                    height="16"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
                                </svg>
                            )}
                        </motion.button>
                        <span className={styles.tooltip} aria-hidden="true">
                            {moveLabel}
                        </span>
                    </div>

                    {/* 4. Remove from list */}
                    <div className={styles.iconActionWrapper}>
                        <motion.button
                            type="button"
                            className={styles.removeButton}
                            onClick={() => onRemove(item.targetUserId)}
                            disabled={removeDisabled}
                            aria-label={`Remove ${item.targetName} from list`}
                            whileHover={removeDisabled || shouldReduceMotion ? undefined : { scale: 1.07, y: -1 }}
                            whileTap={removeDisabled || shouldReduceMotion ? undefined : { scale: 0.92 }}
                            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                        >
                            {isRemoving ? (
                                <span className={styles.spinnerDanger} />
                            ) : (
                                <svg
                                    width="16"
                                    height="16"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <polyline points="3 6 5 6 21 6" />
                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                </svg>
                            )}
                        </motion.button>
                        <span className={`${styles.tooltip} ${styles.tooltipRight}`} aria-hidden="true">
                            Remove
                        </span>
                    </div>
                </div>
            </div>
        </article>
    );
};
