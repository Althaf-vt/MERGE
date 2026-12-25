import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { SILK_EASE } from '../../../shared/components/motion';
import { SkeletonCardGrid } from '../../../shared/components/ui/skeleton/skeleton-presets.component';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { toast } from '../../../shared/utils/toast.util';
import { useGetUserLumenFeedQuery, useToggleUserLumenMutation } from '../api/lumen.api';
import { LumenQuotaHeader } from '../components/lumen-quota-header.component';
import { LumenRecommendationCard } from '../components/lumen-recommendation-card.component';
import { LUMEN_INBOX_TABS, LUMEN_PAGINATION, LUMEN_RECOMMENDATION_STATUS } from '../constants/lumen.constants';
import type { LumenRecommendationStatus } from '../types/lumen.types';
import styles from './lumen-inbox.module.css';

export const LumenInboxPage: React.FC = () => {
    const navigate = useNavigate();
    const shouldReduceMotion = useReducedMotion();
    const [activeStatus, setActiveStatus] = useState<LumenRecommendationStatus>(LUMEN_RECOMMENDATION_STATUS.PENDING);
    const [hoveredTab, setHoveredTab] = useState<LumenRecommendationStatus | null>(null);
    const [page, setPage] = useState<number>(LUMEN_PAGINATION.DEFAULT_PAGE);

    const {
        data: response,
        isLoading,
        isError,
        error,
    } = useGetUserLumenFeedQuery({
        page,
        limit: LUMEN_PAGINATION.DEFAULT_LIMIT,
        status: activeStatus,
    });

    const [toggleLumen, { isLoading: isToggling }] = useToggleUserLumenMutation();

    const feed = response?.data;
    const quota = feed?.quota;
    const items = feed?.items ?? [];
    const totalPages = feed?.totalPages ?? 1;

    const handleToggle = async (enabled: boolean) => {
        try {
            await toggleLumen({ enabled }).unwrap();
            toast.notify(enabled ? 'Lumen daily recommendations enabled.' : 'Lumen recommendations paused.', 'success');
        } catch (err: unknown) {
            toast.notify(getErrorMessage(err), 'error');
        }
    };

    const handleTabChange = (status: LumenRecommendationStatus) => {
        setActiveStatus(status);
        setPage(LUMEN_PAGINATION.DEFAULT_PAGE);
    };

    return (
        <div className={styles.container}>
            <LumenQuotaHeader quota={quota} isToggling={isToggling} onToggle={handleToggle} />

            <div className={styles.tabsRow}>
                <nav
                    className={styles.tabs}
                    aria-label="Recommendation status filter"
                    onMouseLeave={() => setHoveredTab(null)}
                >
                    {LUMEN_INBOX_TABS.map((tab) => {
                        const isActive = activeStatus === tab.key;
                        const isHovered = hoveredTab === tab.key;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => handleTabChange(tab.key)}
                                onMouseEnter={() => setHoveredTab(tab.key)}
                                className={`${styles.tabButton} ${isActive ? styles.tabActive : ''}`}
                            >
                                {isHovered && !isActive && (
                                    <motion.span
                                        layoutId="lumen-hover-pill"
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
                                        layoutId="lumen-active-pill"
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
                <motion.div
                    key={`${activeStatus}-${isLoading ? 'loading' : isError ? 'error' : items.length === 0 ? 'empty' : 'list'}`}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                    transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                >
                    {isLoading && <SkeletonCardGrid count={6} tone="brand" />}
                    {isError && <div className={styles.errorBox}>{getErrorMessage(error)}</div>}

                    {!isLoading && !isError && items.length === 0 && (
                        <div className={styles.emptyState}>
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
                                    <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
                                </svg>
                            </div>
                            <h3 className={styles.emptyTitle}>No recommendations here yet</h3>
                            <p className={styles.emptySubtitle}>
                                Curated introductions for this status will appear here automatically.
                            </p>
                        </div>
                    )}

                    {!isLoading && !isError && items.length > 0 && (
                        <div className={styles.list}>
                            {items.map((item, idx) => (
                                <LumenRecommendationCard
                                    key={item.id}
                                    recommendation={item}
                                    index={idx}
                                    onOpenDetail={(id) => navigate(APP_ROUTES.APP.LUMEN_DETAIL(id))}
                                />
                            ))}
                        </div>
                    )}
                </motion.div>
            </AnimatePresence>

            {!isLoading && !isError && items.length > 0 && totalPages > 1 && (
                <div className={styles.pagination}>
                    <motion.button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        whileHover={shouldReduceMotion || page <= 1 ? undefined : { scale: 1.02 }}
                        whileTap={shouldReduceMotion || page <= 1 ? undefined : { scale: 0.97 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                        className={styles.pageButton}
                    >
                        Previous
                    </motion.button>
                    <span className={styles.pageInfo}>
                        Page {page} of {totalPages}
                    </span>
                    <motion.button
                        type="button"
                        disabled={page >= totalPages}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        whileHover={shouldReduceMotion || page >= totalPages ? undefined : { scale: 1.02 }}
                        whileTap={shouldReduceMotion || page >= totalPages ? undefined : { scale: 0.97 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                        className={styles.pageButton}
                    >
                        Next
                    </motion.button>
                </div>
            )}
        </div>
    );
};
