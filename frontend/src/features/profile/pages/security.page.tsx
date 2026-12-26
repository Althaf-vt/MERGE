import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { ConfirmModal } from '../../../shared/components/ui/modal/confirm-modal.component';
import { PageHeader } from '../../../shared/components/ui/page-header/page-header.component';
import { SkeletonList } from '../../../shared/components/ui/skeleton/skeleton-presets.component';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { toast } from '../../../shared/utils/toast.util';
import { logout } from '../../auth/slices/auth.slice';
import {
    useDeactivateAccountMutation,
    useDeleteAccountMutation,
    useGetActiveSessionsQuery,
    useRevokeOtherSessionsMutation,
    useRevokeSessionMutation,
} from '../api/profile.api';
import { EmailChangeModal } from '../components/email-change-modal.component';
import { PasswordChangeModal } from '../components/password-change-modal.component';
import styles from './security.module.css';

type SecurityTabKey = 'account' | 'sessions' | 'management';

const SECURITY_TABS: readonly { key: SecurityTabKey; label: string }[] = [
    { key: 'account', label: 'Account' },
    { key: 'sessions', label: 'Sessions' },
    { key: 'management', label: 'Manage Account' },
];

const parseDeviceInfo = (userAgent: string) => {
    if (!userAgent || userAgent === 'unknown device') return 'Unknown Device';

    let browser = 'Unknown Browser';
    if (userAgent.includes('Edg')) browser = 'Edge';
    else if (userAgent.includes('Chrome')) browser = 'Chrome';
    else if (userAgent.includes('Firefox')) browser = 'Firefox';
    else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) browser = 'Safari';

    let os = 'Unknown OS';
    if (userAgent.includes('Windows')) os = 'Windows';
    else if (userAgent.includes('Mac OS') && !userAgent.includes('iPhone') && !userAgent.includes('iPad')) os = 'macOS';
    else if (userAgent.includes('iPhone') || userAgent.includes('iPad')) os = 'iOS';
    else if (userAgent.includes('Android')) os = 'Android';
    else if (userAgent.includes('Linux')) os = 'Linux';

    if (browser === 'Unknown Browser' && os === 'Unknown OS') {
        return userAgent.length > 30 ? `${userAgent.substring(0, 30)}...` : userAgent;
    }

    return `${browser} on ${os}`;
};

const formatIp = (ip: string) => {
    if (ip === '::1' || ip === '127.0.0.1') return 'Localhost';
    if (ip.startsWith('::ffff:')) return ip.replace('::ffff:', '');
    return ip;
};

const formatTimeAgo = (dateString: string) => {
    const diff = Date.now() - new Date(dateString).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Active just now';
    if (mins < 60) return `Active ${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `Active ${hours}h ago`;
    return `Active ${Math.floor(hours / 24)}d ago`;
};

export const SecurityPage: React.FC = () => {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const shouldReduceMotion = useReducedMotion();

    const { user } = useAppSelector((state) => state.auth);
    const isGoogleAuth = user?.authProvider === 'GOOGLE';
    const displayEmail = user?.email || 'Loading...';

    const { data: sessionsResponse, isLoading: isLoadingSessions } = useGetActiveSessionsQuery();
    const [revokeSession, { isLoading: isRevokingSingle }] = useRevokeSessionMutation();
    const [revokeOtherSessions, { isLoading: isRevokingAll }] = useRevokeOtherSessionsMutation();
    const [deactivateAccount, { isLoading: isDeactivating }] = useDeactivateAccountMutation();
    const [deleteAccount, { isLoading: isDeleting }] = useDeleteAccountMutation();

    const activeSessions = sessionsResponse?.data || [];

    const [activeTab, setActiveTab] = useState<SecurityTabKey>('account');
    const [hoveredTab, setHoveredTab] = useState<SecurityTabKey | null>(null);
    const [isPasswordModalOpen, setPasswordModalOpen] = useState(false);
    const [isEmailModalOpen, setEmailModalOpen] = useState(false);

    const [confirmModal, setConfirmModal] = useState<{
        isOpen: boolean;
        type: 'DEACTIVATE' | 'DELETE' | 'REVOKE' | 'REVOKE_ALL';
        sessionId?: string;
    }>({ isOpen: false, type: 'DEACTIVATE' });

    const handleLogoutSequence = () => {
        dispatch(logout());
        navigate('/login', { replace: true });
    };

    const handleConfirmAction = async () => {
        try {
            switch (confirmModal.type) {
                case 'DEACTIVATE':
                    await deactivateAccount().unwrap();
                    handleLogoutSequence();
                    break;
                case 'DELETE':
                    await deleteAccount().unwrap();
                    handleLogoutSequence();
                    break;
                case 'REVOKE':
                    if (confirmModal.sessionId) {
                        await revokeSession(confirmModal.sessionId).unwrap();
                    }
                    setConfirmModal({ isOpen: false, type: 'REVOKE' });
                    toast.notify('Device signed out.', 'info');
                    break;
                case 'REVOKE_ALL':
                    await revokeOtherSessions().unwrap();
                    setConfirmModal({ isOpen: false, type: 'REVOKE_ALL' });
                    toast.notify('All other devices signed out.', 'info');
                    break;
            }
        } catch (err: unknown) {
            toast.notify(getErrorMessage(err, 'Action failed. Please try again.'), 'error');
        }
    };

    const isConfirming = isDeactivating || isDeleting || isRevokingSingle || isRevokingAll;

    return (
        <div className={styles.pageContainer}>
            <PageHeader
                title="Security"
                actions={
                    <div className={styles.statusRow}>
                        <span className={`${styles.statusBadge} ${styles.badgeSuccess}`}>
                            <span className={styles.dotSuccess} aria-hidden="true" />
                            Email Verified
                        </span>
                        {!isGoogleAuth && (
                            <span className={`${styles.statusBadge} ${styles.badgeSuccess}`}>
                                <span className={styles.dotSuccess} aria-hidden="true" />
                                Password Protected
                            </span>
                        )}
                        <span className={`${styles.statusBadge} ${styles.badgeInfo}`}>
                            <span className={styles.dotInfo} aria-hidden="true" />
                            {activeSessions.length} {activeSessions.length === 1 ? 'Session' : 'Sessions'}
                        </span>
                    </div>
                }
            />

            <div className={styles.tabsRow}>
                <nav
                    className={styles.tabs}
                    role="tablist"
                    aria-label="Security sections"
                    onMouseLeave={() => setHoveredTab(null)}
                >
                    {SECURITY_TABS.map((tab) => {
                        const isActive = activeTab === tab.key;
                        const isHovered = hoveredTab === tab.key;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => setActiveTab(tab.key)}
                                onMouseEnter={() => setHoveredTab(tab.key)}
                                className={`${styles.tabButton} ${isActive ? styles.tabActive : ''}`}
                            >
                                {isHovered && !isActive && (
                                    <motion.span
                                        layoutId="security-hover-pill"
                                        className={styles.tabHoverPill}
                                        transition={
                                            shouldReduceMotion
                                                ? { duration: 0.01 }
                                                : { type: 'spring', stiffness: 360, damping: 32 }
                                        }
                                    />
                                )}
                                {isActive && (
                                    <motion.span
                                        layoutId="security-active-pill"
                                        className={styles.tabActivePill}
                                        transition={
                                            shouldReduceMotion
                                                ? { duration: 0.01 }
                                                : { type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }
                                        }
                                    />
                                )}
                                <span className={styles.tabLabel}>{tab.label}</span>
                            </button>
                        );
                    })}
                </nav>
            </div>

            <AnimatePresence mode="wait">
                {activeTab === 'account' && (
                    <motion.section
                        key="account"
                        role="tabpanel"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                        className={styles.card}
                    >
                        <div className={styles.cardHeader}>
                            <div className={styles.cardHeaderLeft}>
                                <div className={styles.iconWrap} aria-hidden="true">
                                    <svg
                                        width="18"
                                        height="18"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                    >
                                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                        <circle cx="12" cy="7" r="4" />
                                    </svg>
                                </div>
                                <h2 className={styles.cardTitle}>Account Credentials</h2>
                            </div>
                        </div>

                        <div className={styles.infoRow}>
                            <label className={styles.infoLabel}>Email Address</label>
                            <div className={styles.infoValueBox}>
                                <div className={styles.infoValue}>
                                    <span>{displayEmail}</span>
                                    <span className={styles.verifiedCheck} title="Verified" aria-hidden="true">
                                        ✓
                                    </span>
                                </div>
                                {!isGoogleAuth && (
                                    <motion.button
                                        type="button"
                                        whileHover={shouldReduceMotion ? undefined : { scale: 1.03 }}
                                        whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                                        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                                        className={styles.pillActionBtn}
                                        onClick={() => setEmailModalOpen(true)}
                                    >
                                        Change
                                    </motion.button>
                                )}
                            </div>
                        </div>

                        {!isGoogleAuth && (
                            <div className={styles.infoRow}>
                                <label className={styles.infoLabel}>Password</label>
                                <div className={styles.infoValueBox}>
                                    <div className={styles.passwordMask}>••••••••••••</div>
                                    <motion.button
                                        type="button"
                                        whileHover={shouldReduceMotion ? undefined : { scale: 1.03 }}
                                        whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                                        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                                        className={styles.pillActionBtn}
                                        onClick={() => setPasswordModalOpen(true)}
                                    >
                                        Update
                                    </motion.button>
                                </div>
                            </div>
                        )}
                    </motion.section>
                )}

                {activeTab === 'sessions' && (
                    <motion.section
                        key="sessions"
                        role="tabpanel"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                        className={styles.card}
                    >
                        <div className={styles.cardHeader}>
                            <div className={styles.cardHeaderLeft}>
                                <div className={styles.iconWrap} aria-hidden="true">
                                    <svg
                                        width="18"
                                        height="18"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                    >
                                        <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                                        <line x1="8" y1="21" x2="16" y2="21" />
                                        <line x1="12" y1="17" x2="12" y2="21" />
                                    </svg>
                                </div>
                                <h2 className={styles.cardTitle}>Active Sessions</h2>
                            </div>
                            {activeSessions.length > 1 && (
                                <motion.button
                                    type="button"
                                    whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
                                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                                    className={styles.revokeAllBtn}
                                    onClick={() => setConfirmModal({ isOpen: true, type: 'REVOKE_ALL' })}
                                >
                                    Sign Out Other Devices
                                </motion.button>
                            )}
                        </div>

                        <div className={styles.sessionList}>
                            {isLoadingSessions ? (
                                <SkeletonList count={3} tone="brand" showAvatar={false} />
                            ) : (
                                <AnimatePresence mode="popLayout">
                                    {activeSessions.map((session, idx) => {
                                        const isCurrent = session.isCurrentSession;
                                        const isMobile =
                                            session.deviceInfo.toLowerCase().includes('mobile') ||
                                            session.deviceInfo.toLowerCase().includes('iphone');
                                        return (
                                            <motion.div
                                                layout
                                                initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={
                                                    shouldReduceMotion
                                                        ? { opacity: 0 }
                                                        : { opacity: 0, scale: 0.96, transition: { duration: 0.16 } }
                                                }
                                                transition={{
                                                    duration: shouldReduceMotion ? 0.01 : 0.28,
                                                    delay: shouldReduceMotion ? 0 : Math.min(idx * 0.04, 0.16),
                                                    ease: EXPO_EASE,
                                                }}
                                                key={session.sessionId}
                                                className={`${styles.sessionItem} ${
                                                    isCurrent ? styles.sessionItemCurrent : ''
                                                }`}
                                            >
                                                <div className={styles.sessionDetails}>
                                                    <div className={styles.deviceIconBox} aria-hidden="true">
                                                        {isMobile ? (
                                                            <svg
                                                                width="18"
                                                                height="18"
                                                                viewBox="0 0 24 24"
                                                                fill="none"
                                                                stroke="currentColor"
                                                                strokeWidth="2"
                                                            >
                                                                <rect
                                                                    x="5"
                                                                    y="2"
                                                                    width="14"
                                                                    height="20"
                                                                    rx="2"
                                                                    ry="2"
                                                                />
                                                                <line x1="12" y1="18" x2="12.01" y2="18" />
                                                            </svg>
                                                        ) : (
                                                            <svg
                                                                width="18"
                                                                height="18"
                                                                viewBox="0 0 24 24"
                                                                fill="none"
                                                                stroke="currentColor"
                                                                strokeWidth="2"
                                                            >
                                                                <rect
                                                                    x="2"
                                                                    y="3"
                                                                    width="20"
                                                                    height="14"
                                                                    rx="2"
                                                                    ry="2"
                                                                />
                                                                <line x1="8" y1="21" x2="16" y2="21" />
                                                                <line x1="12" y1="17" x2="12" y2="21" />
                                                            </svg>
                                                        )}
                                                    </div>
                                                    <div className={styles.sessionMeta}>
                                                        <div className={styles.deviceName}>
                                                            <span>{parseDeviceInfo(session.deviceInfo)}</span>
                                                            {isCurrent && (
                                                                <span className={styles.currentBadge}>Current</span>
                                                            )}
                                                        </div>
                                                        <div className={styles.sessionLocation}>
                                                            <span>{formatIp(session.ipAddress)}</span>
                                                            <span aria-hidden="true">·</span>
                                                            <span>
                                                                {isCurrent
                                                                    ? 'Active now'
                                                                    : formatTimeAgo(
                                                                          session.createdAt ||
                                                                              session.lastActive ||
                                                                              new Date().toISOString(),
                                                                      )}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                                {!isCurrent && (
                                                    <motion.button
                                                        type="button"
                                                        className={styles.revokeBtn}
                                                        title="Sign out device"
                                                        aria-label="Sign out device"
                                                        whileHover={shouldReduceMotion ? undefined : { scale: 1.06 }}
                                                        whileTap={shouldReduceMotion ? undefined : { scale: 0.94 }}
                                                        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                                                        onClick={() =>
                                                            setConfirmModal({
                                                                isOpen: true,
                                                                type: 'REVOKE',
                                                                sessionId: session.sessionId,
                                                            })
                                                        }
                                                    >
                                                        <svg
                                                            width="16"
                                                            height="16"
                                                            viewBox="0 0 24 24"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth="2"
                                                        >
                                                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                                                            <polyline points="16 17 21 12 16 7" />
                                                            <line x1="21" y1="12" x2="9" y2="12" />
                                                        </svg>
                                                    </motion.button>
                                                )}
                                            </motion.div>
                                        );
                                    })}
                                </AnimatePresence>
                            )}
                        </div>
                    </motion.section>
                )}

                {activeTab === 'management' && (
                    <motion.section
                        key="management"
                        role="tabpanel"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                        className={styles.managementGrid}
                    >
                        <div className={styles.managementCard}>
                            <div>
                                <h3 className={styles.managementTitle}>Deactivate Account</h3>
                                <p className={styles.managementDesc}>
                                    Temporarily hide your profile from discovery while keeping your matches and
                                    messages.
                                </p>
                            </div>
                            <motion.button
                                type="button"
                                whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                                className={styles.btnOutline}
                                onClick={() => setConfirmModal({ isOpen: true, type: 'DEACTIVATE' })}
                            >
                                Deactivate Profile
                            </motion.button>
                        </div>

                        <div className={`${styles.managementCard} ${styles.danger}`}>
                            <div>
                                <h3 className={`${styles.managementTitle} ${styles.danger}`}>Delete Account</h3>
                                <p className={styles.managementDesc}>
                                    Permanently remove your account and all associated data. This cannot be undone.
                                </p>
                                <div className={styles.dangerList}>
                                    <span>• Profile, photos, and preferences removed</span>
                                    <span>• Matches and message history deleted</span>
                                    <span>• Active subscriptions cancelled</span>
                                </div>
                            </div>
                            <motion.button
                                type="button"
                                whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                                className={`${styles.btnOutline} ${styles.btnOutlineDanger}`}
                                onClick={() => setConfirmModal({ isOpen: true, type: 'DELETE' })}
                            >
                                Delete Account
                            </motion.button>
                        </div>
                    </motion.section>
                )}
            </AnimatePresence>

            <PasswordChangeModal
                isOpen={isPasswordModalOpen}
                onClose={() => setPasswordModalOpen(false)}
                onSuccess={handleLogoutSequence}
            />

            <EmailChangeModal
                isOpen={isEmailModalOpen}
                onClose={() => setEmailModalOpen(false)}
                onSuccess={handleLogoutSequence}
            />

            <ConfirmModal
                isOpen={confirmModal.isOpen}
                title={
                    confirmModal.type === 'DELETE'
                        ? 'Delete account?'
                        : confirmModal.type === 'DEACTIVATE'
                          ? 'Deactivate account?'
                          : confirmModal.type === 'REVOKE_ALL'
                            ? 'Sign out all other devices?'
                            : 'Sign out device?'
                }
                description={
                    confirmModal.type === 'DELETE'
                        ? 'Your profile, matches, messages, and subscriptions will be permanently removed.'
                        : confirmModal.type === 'DEACTIVATE'
                          ? 'Your profile will be hidden from discovery and you will be signed out immediately.'
                          : confirmModal.type === 'REVOKE_ALL'
                            ? 'All other active sessions except this device will be signed out immediately.'
                            : 'This device will be signed out of your account.'
                }
                tone={confirmModal.type === 'DELETE' || confirmModal.type === 'REVOKE_ALL' ? 'danger' : 'warning'}
                cancelLabel="Cancel"
                confirmLabel={
                    confirmModal.type === 'DELETE'
                        ? 'Delete Account'
                        : confirmModal.type === 'DEACTIVATE'
                          ? 'Deactivate'
                          : 'Sign Out'
                }
                loadingLabel="Processing..."
                isConfirming={isConfirming}
                onConfirm={handleConfirmAction}
                onClose={() => !isConfirming && setConfirmModal({ isOpen: false, type: 'DEACTIVATE' })}
            />
        </div>
    );
};
