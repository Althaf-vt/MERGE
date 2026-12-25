import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { ConfirmModal } from '../../../shared/components/ui/modal/confirm-modal.component';
import { PageHeader } from '../../../shared/components/ui/page-header/page-header.component';
import { SkeletonList } from '../../../shared/components/ui/skeleton/skeleton-presets.component';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { toast } from '../../../shared/utils/toast.util';
import { useGetBlockedUsersQuery, useUnblockUserMutation } from '../api/profile.api';
import styles from './blocked-users.module.css';

type SortOrder = 'RECENT' | 'OLDEST';

const SORT_TABS: readonly { key: SortOrder; label: string }[] = [
    { key: 'RECENT', label: 'Recent' },
    { key: 'OLDEST', label: 'Oldest' },
];

export const BlockedUsersPage: React.FC = () => {
    const shouldReduceMotion = useReducedMotion();
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [sortBy, setSortBy] = useState<SortOrder>('RECENT');
    const [hoveredSort, setHoveredSort] = useState<SortOrder | null>(null);
    const [unblockTarget, setUnblockTarget] = useState<{ id: string; name: string } | null>(null);

    const { data: response, isLoading } = useGetBlockedUsersQuery({ search: debouncedSearch, sortBy });
    const [unblockUser, { isLoading: isUnblocking }] = useUnblockUserMutation();

    const blockedUsers = response?.data || [];

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearch(searchInput);
        }, 400);
        return () => clearTimeout(handler);
    }, [searchInput]);

    const handleUnblockConfirm = async () => {
        if (!unblockTarget) return;
        try {
            await unblockUser(unblockTarget.id).unwrap();
            toast.notify(`${unblockTarget.name} has been unblocked.`, 'info');
            setUnblockTarget(null);
        } catch (err: unknown) {
            toast.notify(getErrorMessage(err, 'Failed to unblock user.'), 'error');
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        });
    };

    const formatReason = (enumReason: string) => {
        return enumReason
            .replace(/_/g, ' ')
            .toLowerCase()
            .replace(/\b\w/g, (char) => char.toUpperCase());
    };

    return (
        <div className={styles.pageContainer}>
            <PageHeader
                title="Blocked Users"
                inlineActions
                actions={
                    <span className={styles.countBadge}>
                        <span className={styles.countDot} aria-hidden="true" />
                        <strong>{blockedUsers.length}</strong> Blocked
                    </span>
                }
            />

            <div className={styles.noticeCallout}>
                <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="16" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12.01" y2="8" />
                </svg>
                <span>Blocked users cannot view your profile or message you, and blocking is completely discreet.</span>
            </div>

            <div className={styles.controlsRow}>
                <div className={styles.searchBox}>
                    <svg
                        className={styles.searchIcon}
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        aria-hidden="true"
                    >
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <input
                        type="text"
                        className={styles.searchInput}
                        placeholder="Search blocked users..."
                        aria-label="Search blocked users"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                    />
                </div>

                <nav
                    className={styles.sortTabs}
                    role="tablist"
                    aria-label="Sort blocked users"
                    onMouseLeave={() => setHoveredSort(null)}
                >
                    {SORT_TABS.map((tab) => {
                        const isActive = sortBy === tab.key;
                        const isHovered = hoveredSort === tab.key;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => setSortBy(tab.key)}
                                onMouseEnter={() => setHoveredSort(tab.key)}
                                className={`${styles.tabButton} ${isActive ? styles.tabActive : ''}`}
                            >
                                {isHovered && !isActive && (
                                    <motion.span
                                        layoutId="blocked-hover-pill"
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
                                        layoutId="blocked-active-pill"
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
                {isLoading ? (
                    <motion.div
                        key="blocked-loading"
                        initial={shouldReduceMotion ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.2, ease: SILK_EASE }}
                    >
                        <SkeletonList count={4} tone="brand" />
                    </motion.div>
                ) : blockedUsers.length === 0 ? (
                    <motion.div
                        key="blocked-empty"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                        className={styles.emptyState}
                    >
                        <div className={styles.emptyIconBadge} aria-hidden="true">
                            <svg
                                width="22"
                                height="22"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                <path d="m9 12 2 2 4-4" />
                            </svg>
                        </div>
                        <h3 className={styles.emptyTitle}>
                            {searchInput ? 'No matching blocked users' : 'No blocked users'}
                        </h3>
                        <p className={styles.emptySubtitle}>
                            {searchInput
                                ? 'Try a different name or clear your search.'
                                : 'Profiles you block will appear here if you ever want to unblock them.'}
                        </p>
                    </motion.div>
                ) : (
                    <motion.div
                        key="blocked-list"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                        className={styles.userList}
                    >
                        <AnimatePresence mode="popLayout">
                            {blockedUsers.map((user, idx) => (
                                <motion.div
                                    layout
                                    key={user.blockedId}
                                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={
                                        shouldReduceMotion
                                            ? { opacity: 0 }
                                            : { opacity: 0, scale: 0.96, transition: { duration: 0.16 } }
                                    }
                                    transition={{
                                        duration: shouldReduceMotion ? 0.01 : 0.28,
                                        delay: shouldReduceMotion ? 0 : Math.min(idx * 0.04, 0.2),
                                        ease: EXPO_EASE,
                                    }}
                                    whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                                    className={`${styles.userCard} ${user.isDeleted ? styles.deleted : ''}`}
                                >
                                    <div className={styles.userInfoWrap}>
                                        {user.avatarUrl && !user.isDeleted ? (
                                            <img
                                                src={user.avatarUrl}
                                                alt={user.displayName}
                                                className={styles.avatar}
                                            />
                                        ) : (
                                            <div className={styles.avatarFallback} aria-hidden="true">
                                                <span>{user.displayName.trim().charAt(0).toUpperCase() || '?'}</span>
                                            </div>
                                        )}

                                        <div className={styles.userDetails}>
                                            <div className={styles.userNameRow}>
                                                <h4
                                                    className={`${styles.userName} ${
                                                        user.isDeleted ? styles.deletedName : ''
                                                    }`}
                                                >
                                                    {user.displayName}
                                                </h4>

                                                {!user.isDeleted && (user.genderIdentity || user.customLabel) && (
                                                    <div className={styles.pillWrap}>
                                                        {user.genderIdentity && (
                                                            <span className={styles.badgePill}>
                                                                {user.genderIdentity}
                                                            </span>
                                                        )}
                                                        {user.customLabel && (
                                                            <span className={styles.badgePill}>{user.customLabel}</span>
                                                        )}
                                                    </div>
                                                )}

                                                {user.isDeleted && (
                                                    <span className={`${styles.badgePill} ${styles.badgeGray}`}>
                                                        Account removed
                                                    </span>
                                                )}
                                            </div>

                                            {!user.isDeleted && user.location && (
                                                <div className={styles.locationText}>{user.location}</div>
                                            )}

                                            <div className={styles.metaRow}>
                                                <span>Blocked {formatDate(user.blockedAt)}</span>
                                                {user.reason && (
                                                    <>
                                                        <span aria-hidden="true">·</span>
                                                        <span className={styles.reasonText}>
                                                            {formatReason(user.reason)}
                                                        </span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <motion.button
                                        type="button"
                                        whileHover={shouldReduceMotion || isUnblocking ? undefined : { scale: 1.03 }}
                                        whileTap={shouldReduceMotion || isUnblocking ? undefined : { scale: 0.96 }}
                                        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                                        className={styles.unblockBtn}
                                        onClick={() => setUnblockTarget({ id: user.blockedId, name: user.displayName })}
                                        disabled={isUnblocking}
                                    >
                                        Unblock
                                    </motion.button>
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </motion.div>
                )}
            </AnimatePresence>

            <ConfirmModal
                isOpen={Boolean(unblockTarget)}
                title={`Unblock ${unblockTarget?.name ?? 'user'}?`}
                description="They will be able to view your profile and message you again."
                tone="primary"
                cancelLabel="Cancel"
                confirmLabel="Unblock"
                loadingLabel="Unblocking..."
                isConfirming={isUnblocking}
                onClose={() => !isUnblocking && setUnblockTarget(null)}
                onConfirm={handleUnblockConfirm}
            />
        </div>
    );
};
