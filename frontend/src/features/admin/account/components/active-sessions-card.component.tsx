import React, { useState } from 'react';
import { AdminModal } from '../../../../shared/admin/components/admin-modal.component';
import { getErrorMessage } from '../../../../shared/utils/error.util';
import {
    useGetOwnAdminSessionsQuery,
    useRevokeOtherOwnAdminSessionsMutation,
    useRevokeOwnAdminSessionMutation,
} from '../api/admin-account.api';
import type { AdminSessionItemDto } from '../types/admin-account.types';
import { formatAccountTimestamp, formatAdminUserAgent } from '../utils/admin-account.schemas';
import styles from './admin-account-cards.module.css';

type SessionConfirmTarget = { type: 'SINGLE'; session: AdminSessionItemDto } | { type: 'OTHER' } | null;

export const ActiveSessionsCard: React.FC = () => {
    const { data: sessionsResponse, isLoading, isFetching, isError, error, refetch } = useGetOwnAdminSessionsQuery();
    const [revokeOne, { isLoading: isRevokingOne }] = useRevokeOwnAdminSessionMutation();
    const [revokeOthers, { isLoading: isRevokingOthers }] = useRevokeOtherOwnAdminSessionsMutation();

    const [confirmTarget, setConfirmTarget] = useState<SessionConfirmTarget>(null);
    const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

    const sessions = sessionsResponse?.data ?? [];
    const otherSessionsCount = sessions.filter((item) => !item.isCurrent).length;
    const isMutating = isRevokingOne || isRevokingOthers;

    const handleConfirmAction = async () => {
        if (!confirmTarget) return;
        setFeedback(null);
        try {
            if (confirmTarget.type === 'OTHER') {
                await revokeOthers().unwrap();
                setFeedback({ type: 'success', message: 'Signed out all other active sessions.' });
            } else {
                await revokeOne(confirmTarget.session.sessionId).unwrap();
                setFeedback({ type: 'success', message: 'Session revoked successfully.' });
            }
            setConfirmTarget(null);
        } catch (err: unknown) {
            setConfirmTarget(null);
            setFeedback({ type: 'error', message: getErrorMessage(err, 'Failed to revoke administrator session.') });
        }
    };

    return (
        <section className={styles.card}>
            <div className={styles.cardHeader}>
                <div>
                    <h2 className={styles.cardTitle}>Active Sessions</h2>
                    <p className={styles.cardSubtitle}>
                        Review browsers and IP addresses signed in to your administrator account.
                    </p>
                </div>

                <div className={styles.actionRow}>
                    <button
                        type="button"
                        className={styles.btnSecondary}
                        disabled={isFetching || isMutating}
                        onClick={() => void refetch()}
                    >
                        {isFetching ? 'Refreshing...' : 'Refresh'}
                    </button>
                    <button
                        type="button"
                        className={styles.btnDanger}
                        disabled={otherSessionsCount === 0 || isMutating || isLoading}
                        onClick={() => setConfirmTarget({ type: 'OTHER' })}
                    >
                        Log Out Other Sessions
                    </button>
                </div>
            </div>

            {feedback && (
                <div className={feedback.type === 'error' ? styles.errorBanner : styles.successBanner}>
                    {feedback.message}
                </div>
            )}

            {isLoading ? (
                <span className={styles.helperText}>Loading active sessions...</span>
            ) : isError ? (
                <div className={styles.errorBanner}>{getErrorMessage(error, 'Failed to load active sessions.')}</div>
            ) : sessions.length === 0 ? (
                <span className={styles.helperText}>No active sessions found.</span>
            ) : (
                <div className={styles.sessionList}>
                    {sessions.map((session) => (
                        <div key={session.sessionId} className={styles.sessionItem}>
                            <div className={styles.sessionMeta}>
                                <div className={styles.sessionTitleRow}>
                                    <span className={styles.sessionDevice}>
                                        {formatAdminUserAgent(session.deviceInfo)}
                                    </span>
                                    {session.isCurrent && <span className={styles.currentBadge}>Current Session</span>}
                                </div>
                                <span className={styles.helperText}>
                                    IP: {session.ipAddress || 'Unknown'} · Last active:{' '}
                                    {formatAccountTimestamp(session.lastActive)} · Created:{' '}
                                    {formatAccountTimestamp(session.createdAt)}
                                </span>
                            </div>

                            {!session.isCurrent && (
                                <button
                                    type="button"
                                    className={styles.btnDanger}
                                    disabled={isMutating}
                                    onClick={() => setConfirmTarget({ type: 'SINGLE', session })}
                                >
                                    Revoke
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            )}

            <AdminModal
                isOpen={confirmTarget !== null}
                onClose={isMutating ? () => {} : () => setConfirmTarget(null)}
                title={confirmTarget?.type === 'OTHER' ? 'Log Out Other Sessions?' : 'Revoke Session?'}
                subtitle="ADMINISTRATOR SESSION SECURITY"
                size="sm"
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingTop: '4px' }}>
                    <div
                        style={{
                            padding: '12px 14px',
                            borderRadius: '6px',
                            backgroundColor: 'var(--admin-danger-bg)',
                            border: '1px solid var(--admin-danger-border)',
                            color: 'var(--admin-danger-text)',
                            fontSize: '12px',
                            lineHeight: 1.5,
                        }}
                    >
                        {confirmTarget?.type === 'OTHER'
                            ? `This will immediately terminate ${otherSessionsCount} other active session${otherSessionsCount === 1 ? '' : 's'} while keeping your current session signed in.`
                            : confirmTarget?.type === 'SINGLE'
                              ? `This will immediately terminate the session on ${formatAdminUserAgent(confirmTarget.session.deviceInfo)} (${confirmTarget.session.ipAddress || 'Unknown IP'}).`
                              : ''}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                        <button
                            type="button"
                            className={styles.btnSecondary}
                            disabled={isMutating}
                            onClick={() => setConfirmTarget(null)}
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            className={styles.btnDanger}
                            disabled={isMutating}
                            onClick={() => void handleConfirmAction()}
                        >
                            {isMutating ? 'Revoking...' : 'Confirm Revoke'}
                        </button>
                    </div>
                </div>
            </AdminModal>
        </section>
    );
};
