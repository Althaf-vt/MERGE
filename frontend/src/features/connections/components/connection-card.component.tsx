import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { ConnectionCardProps } from '../types/connections.types';
import { formatRelativeTimestamp } from '../utils/relative-time.util';
import styles from './connection-card.module.css';

export const ConnectionCard: React.FC<ConnectionCardProps> = ({
    connection,
    onMessage,
    onRevoke,
    onViewProfile,
    disabled = false,
}) => {
    const [imageError, setImageError] = useState(false);
    const [nowMs] = useState(() => Date.now());
    const shouldReduceMotion = useReducedMotion();

    const initial = connection.partnerName?.trim()?.charAt(0)?.toUpperCase() || '?';

    return (
        <article className={styles.card} aria-label={`Connection with ${connection.partnerName}`}>
            {/* Media Container */}
            <div className={styles.imageContainer}>
                {connection.partnerPhotoUrl && !imageError ? (
                    <img
                        src={connection.partnerPhotoUrl}
                        alt={connection.partnerName}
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
            </div>

            {/* Information Body */}
            <div className={styles.cardBody}>
                <div className={styles.metaRow}>
                    <h3 className={styles.partnerName} title={connection.partnerName}>
                        {connection.partnerName}
                    </h3>
                    <span className={styles.matchedTimestamp}>
                        Matched {formatRelativeTimestamp(connection.createdAt, nowMs)}
                    </span>
                </div>

                {/* Action Buttons */}
                <div className={styles.actionsRow}>
                    <div className={styles.revokeWrapper}>
                        <motion.button
                            type="button"
                            className={styles.revokeButton}
                            onClick={() => onRevoke(connection.id, connection.partnerName)}
                            disabled={disabled}
                            aria-label={`Revoke match with ${connection.partnerName}`}
                            whileHover={disabled || shouldReduceMotion ? undefined : { scale: 1.07, y: -1 }}
                            whileTap={disabled || shouldReduceMotion ? undefined : { scale: 0.92 }}
                            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                        >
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
                                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                                <circle cx="9" cy="7" r="4" />
                                <line x1="17" y1="8" x2="22" y2="13" />
                                <line x1="22" y1="8" x2="17" y2="13" />
                            </svg>
                        </motion.button>
                        <span className={styles.revokeTooltip} aria-hidden="true">
                            Revoke match
                        </span>
                    </div>

                    {onViewProfile && (
                        <button
                            type="button"
                            className={styles.profileButton}
                            onClick={() => onViewProfile(connection.partnerId)}
                            disabled={disabled}
                        >
                            Profile
                        </button>
                    )}

                    <button
                        type="button"
                        className={styles.messageButton}
                        onClick={() => onMessage(connection.partnerId, connection.partnerName)}
                        disabled={disabled}
                        aria-label={`Message ${connection.partnerName}`}
                        title="Message"
                    >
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
                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                        </svg>
                    </button>
                </div>
            </div>
        </article>
    );
};
