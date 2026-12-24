import React, { useState } from 'react';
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
                        className={styles.revokeButton}
                        onClick={() => onRevoke(connection.id, connection.partnerName)}
                        disabled={disabled}
                        aria-label={`Revoke match with ${connection.partnerName}`}
                        title="Revoke Match"
                    >
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>
            </div>
        </article>
    );
};
