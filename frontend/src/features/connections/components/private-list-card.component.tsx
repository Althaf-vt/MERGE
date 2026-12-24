import React, { useState } from 'react';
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

    const isShortlist = item.listType === 'SHORTLIST';
    const isRequestPending = Boolean(item.hasPendingConnectionRequest);
    const hasIncoming = Boolean(item.hasIncomingConnectionRequest);
    const isIncomingMatch = hasIncoming && !isRequestPending;
    const initial = item.targetName?.trim()?.charAt(0)?.toUpperCase() || '?';

    const handleToggleList = () => {
        const nextType: PrivateListType = isShortlist ? 'REVIEW_LATER' : 'SHORTLIST';
        onMove(item.targetUserId, nextType);
    };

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

                {/* Primary Action Buttons */}
                <div className={styles.primaryActionRow}>
                    <button
                        type="button"
                        className={`${styles.connectButton} ${isRequestPending ? styles.connectButtonSent : ''} ${isIncomingMatch ? styles.connectButtonMatch : ''}`}
                        onClick={() => onConnect(item.targetUserId)}
                        disabled={disabled || isRequestPending || isConnecting || isMoving || isRemoving}
                        aria-label={
                            isRequestPending
                                ? `Connection request already sent to ${item.targetName}`
                                : isIncomingMatch
                                  ? `Accept connection request and match with ${item.targetName}`
                                  : `Send connection request to ${item.targetName}`
                        }
                    >
                        {isConnecting ? (
                            <>
                                <span className={styles.spinner} />
                                <span>{isIncomingMatch ? 'Matching...' : 'Connecting...'}</span>
                            </>
                        ) : isRequestPending ? (
                            <>
                                <svg
                                    width="15"
                                    height="15"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <polyline points="20 6 9 17 4 12" />
                                </svg>
                                <span>Request Sent</span>
                            </>
                        ) : isIncomingMatch ? (
                            <>
                                <svg
                                    width="15"
                                    height="15"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
                                </svg>
                                <span>Match!</span>
                            </>
                        ) : (
                            <>
                                <svg
                                    width="15"
                                    height="15"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <line x1="22" y1="2" x2="11" y2="13" />
                                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                                </svg>
                                <span>Connect</span>
                            </>
                        )}
                    </button>

                    {showPriorityIntro && (
                        <button
                            type="button"
                            className={styles.priorityIntroButton}
                            onClick={() => onPriorityIntro(item.targetUserId, item.targetName)}
                            disabled={disabled || isConnecting || isMoving || isRemoving}
                            title={`Send Priority Intro (${priorityIntroCreditCost} ${priorityIntroCreditCost === 1 ? 'Credit' : 'Credits'})`}
                            aria-label={`Send Priority Introduction to ${item.targetName}`}
                        >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                            </svg>
                        </button>
                    )}
                </div>

                {/* Secondary Actions & Move Switch */}
                <div className={styles.secondaryRow}>
                    {onViewProfile && (
                        <button
                            type="button"
                            className={styles.profileButton}
                            onClick={() => onViewProfile(item.targetUserId)}
                            disabled={disabled || isConnecting || isMoving || isRemoving}
                        >
                            Profile
                        </button>
                    )}

                    <button
                        type="button"
                        className={styles.moveButton}
                        onClick={handleToggleList}
                        disabled={disabled || isMoving || isConnecting || isRemoving}
                        title={isShortlist ? 'Move to Review Later' : 'Move to Shortlist'}
                    >
                        {isMoving ? (
                            <span className={styles.spinnerSmall} />
                        ) : isShortlist ? (
                            <>
                                <svg
                                    width="14"
                                    height="14"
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
                                <span>Review Later</span>
                            </>
                        ) : (
                            <>
                                <svg
                                    width="14"
                                    height="14"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
                                </svg>
                                <span>Shortlist</span>
                            </>
                        )}
                    </button>
                </div>

                {/* Bottom Destructive Remove Action */}
                <div className={styles.removeRow}>
                    <button
                        type="button"
                        className={styles.removeButton}
                        onClick={() => onRemove(item.targetUserId)}
                        disabled={disabled || isRemoving || isConnecting || isMoving}
                        aria-label={`Remove ${item.targetName} from list`}
                    >
                        {isRemoving ? 'Removing...' : 'Remove'}
                    </button>
                </div>
            </div>
        </article>
    );
};
