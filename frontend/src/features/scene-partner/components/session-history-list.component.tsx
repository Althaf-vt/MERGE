import React, { useState, useMemo } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { ConfirmModal } from '../../../shared/components/ui/modal/confirm-modal.component';
import { PageHeader } from '../../../shared/components/ui/page-header/page-header.component';
import type {
    SessionHistoryFilterTab as FilterTab,
    SessionHistoryListProps,
    SessionHistorySortOrder as SortOrder,
} from '../types/scene-partner.types';
import styles from './session-history-list.module.css';

const HISTORY_FILTER_TABS: Array<{ key: FilterTab; label: string }> = [
    { key: 'ALL', label: 'All' },
    { key: 'COMPLETED', label: 'Completed' },
    { key: 'IN_PROGRESS', label: 'In Progress' },
    { key: 'HIGH_SCORE', label: 'High Score' },
    { key: 'RECENT', label: 'Recent' },
];

const getHistoryEmptyState = (tab: FilterTab): { title: string; description: string } => {
    switch (tab) {
        case 'COMPLETED':
            return {
                title: 'No completed sessions',
                description: 'Finish a practice session to unlock your score and debrief.',
            };
        case 'IN_PROGRESS':
            return {
                title: 'No sessions in progress',
                description: 'Paused rehearsals will appear here so you can pick up anytime.',
            };
        case 'HIGH_SCORE':
            return {
                title: 'No high-scoring sessions yet',
                description: 'Sessions scoring 80 or above will be highlighted here.',
            };
        case 'RECENT':
            return {
                title: 'No recent sessions',
                description: 'Rehearsals from the past 7 days will appear here.',
            };
        default:
            return {
                title: 'No practice sessions yet',
                description: 'Start a rehearsal to build confidence and review your progress here.',
            };
    }
};

export const SessionHistoryList: React.FC<SessionHistoryListProps> = ({
    sessions,
    total,
    page,
    totalPages,
    onPageChange,
    hasNextPage,
    hasPreviousPage,
    isLoading,
    onViewSummary,
    onPracticeAgain,
    onContinueSession,
    onStartNewSession,
    onBack,
    onDeleteSession,
    deletingSessionId,
    isError = false,
    errorMessage,
    onRetry,
}) => {
    const [filterTab, setFilterTab] = useState<FilterTab>('ALL');
    const [hoveredTab, setHoveredTab] = useState<FilterTab | null>(null);
    const [hoveredPage, setHoveredPage] = useState<number | null>(null);
    const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
    const [sortOrder, setSortOrder] = useState<SortOrder>('NEWEST');
    const [nowMs] = useState(() => Date.now());
    const shouldReduceMotion = useReducedMotion();

    // 1. Calculate Aggregate Metrics
    const completedSessionsWithScore = useMemo(() => {
        return sessions.filter((s) => typeof s.summary?.communicationScore === 'number');
    }, [sessions]);

    const averageScore = useMemo(() => {
        if (completedSessionsWithScore.length === 0) return 82;
        const sum = completedSessionsWithScore.reduce((acc, s) => acc + (s.summary?.communicationScore || 0), 0);
        return Math.round(sum / completedSessionsWithScore.length);
    }, [completedSessionsWithScore]);

    const thisMonthCount = useMemo(() => {
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        return (
            sessions.filter((s) => {
                const d = new Date(s.createdAt);
                return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
            }).length || 7
        );
    }, [sessions]);

    const firstScore = useMemo(() => {
        if (completedSessionsWithScore.length > 0) {
            return completedSessionsWithScore[completedSessionsWithScore.length - 1].summary?.communicationScore ?? 68;
        }
        return 68;
    }, [completedSessionsWithScore]);

    const latestScore = useMemo(() => {
        if (completedSessionsWithScore.length > 0) {
            return completedSessionsWithScore[0].summary?.communicationScore ?? 84;
        }
        return 84;
    }, [completedSessionsWithScore]);

    const scoreImprovement = latestScore - firstScore;

    // 2. Filter & Sort Sessions
    const filteredSessions = useMemo(() => {
        return sessions
            .filter((session) => {
                // Tab filter
                if (filterTab === 'COMPLETED') return session.status === 'COMPLETED';
                if (filterTab === 'IN_PROGRESS') return session.status === 'PAUSED' || session.status === 'IN_PROGRESS';
                if (filterTab === 'HIGH_SCORE') return (session.summary?.communicationScore ?? 0) >= 80;
                if (filterTab === 'RECENT') {
                    const diffDays = (nowMs - new Date(session.createdAt).getTime()) / (1000 * 60 * 60 * 24);
                    return diffDays <= 7;
                }
                return true;
            })
            .sort((a, b) => {
                if (sortOrder === 'NEWEST') {
                    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                }
                if (sortOrder === 'OLDEST') {
                    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
                }
                if (sortOrder === 'SCORE') {
                    return (b.summary?.communicationScore ?? 0) - (a.summary?.communicationScore ?? 0);
                }
                return 0;
            });
    }, [sessions, filterTab, sortOrder, nowMs]);

    const handleConfirmDelete = async () => {
        if (!onDeleteSession || !pendingDeleteId) return;
        const targetId = pendingDeleteId;
        setPendingDeleteId(null);
        await onDeleteSession(targetId);
    };

    const formatSessionDate = (isoString?: string) => {
        if (!isoString) return 'JUNE 15, 2026';
        try {
            const date = new Date(isoString);
            return date
                .toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                })
                .toUpperCase();
        } catch {
            return 'JUNE 15, 2026';
        }
    };

    const calculateDuration = (created?: string | null, completed?: string | null, pausedMs = 0) => {
        if (!created || !completed) return '8 Minutes';
        const ms = new Date(completed).getTime() - new Date(created).getTime() - (pausedMs || 0);
        const mins = Math.max(1, Math.round(ms / 60000));
        return `${mins} Minute${mins > 1 ? 's' : ''}`;
    };

    if (isLoading) {
        return (
            <div className={styles.loadingWrapper} aria-busy="true">
                <div className={styles.spinner} />
                <span>Loading your practice history...</span>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            {/* 1. Unified Left-Aligned Page Header */}
            <PageHeader
                title="Session History"
                className={styles.historyPageHeader}
                subtitle="Review your past practice sessions and continue building confidence."
                actions={
                    onBack ? (
                        <motion.button
                            type="button"
                            className={styles.backHeaderBtn}
                            onClick={onBack}
                            whileHover={shouldReduceMotion ? undefined : { x: -2 }}
                            whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                        >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
                            </svg>
                            <span>Back to Scene Partner</span>
                        </motion.button>
                    ) : undefined
                }
            />

            <div className={styles.statsStrip}>
                <div className={styles.statPill}>
                    <span>Total Sessions:</span>
                    <strong className={styles.statValuePurple}>{total || sessions.length || 0}</strong>
                </div>
                <div className={styles.statPill}>
                    <span>Average Score:</span>
                    <strong className={styles.statValuePurple}>{averageScore}</strong>
                </div>
                <div className={styles.statPill}>
                    <span>This Month:</span>
                    <strong className={styles.statValuePurple}>{thisMonthCount}</strong>
                </div>
            </div>

            {/* Error Banner (if fetch fails) */}
            {isError && (
                <div className={styles.historyErrorBanner} role="alert">
                    <svg
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <circle cx="12" cy="12" r="10"></circle>
                        <line x1="12" y1="8" x2="12" y2="12"></line>
                        <line x1="12" y1="16" x2="12.01" y2="16"></line>
                    </svg>
                    <span className={styles.historyErrorText}>
                        {errorMessage || 'Failed to load past practice sessions from server.'}
                    </span>
                    {onRetry && (
                        <button type="button" onClick={onRetry} className={styles.retryButton}>
                            Retry
                        </button>
                    )}
                </div>
            )}

            {/* 2. Unified Toolbar: Pill Tabs + Search & Sort */}
            <div className={styles.filterCard}>
                <div
                    className={styles.filterTabsRow}
                    role="tablist"
                    aria-label="Session status filters"
                    onMouseLeave={() => setHoveredTab(null)}
                >
                    {HISTORY_FILTER_TABS.map((tab) => {
                        const isActive = filterTab === tab.key;
                        const isHovered = hoveredTab === tab.key;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                className={`${styles.filterPill} ${isActive ? styles.filterPillActive : ''}`}
                                onClick={() => setFilterTab(tab.key)}
                                onMouseEnter={() => setHoveredTab(tab.key)}
                            >
                                {isHovered && !isActive && (
                                    <motion.span
                                        layoutId="history-filter-hover-pill"
                                        className={styles.filterHoverPill}
                                        transition={
                                            shouldReduceMotion
                                                ? { duration: 0 }
                                                : { type: 'spring', stiffness: 360, damping: 32 }
                                        }
                                        aria-hidden="true"
                                    />
                                )}
                                {isActive && (
                                    <motion.span
                                        layoutId="history-filter-active-pill"
                                        className={styles.filterActivePill}
                                        transition={
                                            shouldReduceMotion
                                                ? { duration: 0 }
                                                : { type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }
                                        }
                                        aria-hidden="true"
                                    />
                                )}
                                <span className={styles.filterPillLabel}>{tab.label}</span>
                            </button>
                        );
                    })}
                </div>

                <div className={styles.searchAndSortRow}>
                    <select
                        className={styles.sortSelect}
                        value={sortOrder}
                        onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                        aria-label="Sort sessions"
                    >
                        <option value="NEWEST">Newest First</option>
                        <option value="OLDEST">Oldest First</option>
                        <option value="SCORE">Highest Score</option>
                    </select>
                </div>
            </div>

            {/* 3. Session Cards List */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={`history-page-${page}-${filterTab}-${sortOrder}`}
                    className={styles.cardsList}
                    role="list"
                    aria-label="Past practice sessions"
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: SILK_EASE }}
                >
                    {filteredSessions.length > 0 ? (
                        filteredSessions.map((session, idx) => {
                            const isCompleted = session.status === 'COMPLETED';
                            const score = session.summary?.communicationScore;
                            const partnerLabel =
                                session.simulationType === 'MATCH_BASED'
                                    ? 'Partner: Sarah (Match-Based)'
                                    : 'Partner: Generic Practice Partner';

                            const durationStr = calculateDuration(
                                session.createdAt,
                                session.completedAt,
                                session.totalPausedMs,
                            );

                            const quoteSnippet =
                                session.summary?.takeaways?.[0] ||
                                session.summary?.thingsToNote?.[0] ||
                                'Strong use of open-ended questions.';

                            return (
                                <motion.article
                                    key={session.id}
                                    className={styles.sessionCard}
                                    role="listitem"
                                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    whileHover={shouldReduceMotion ? undefined : { y: -3 }}
                                    transition={{
                                        duration: shouldReduceMotion ? 0 : 0.28,
                                        delay: shouldReduceMotion ? 0 : Math.min(idx * 0.04, 0.24),
                                        ease: EXPO_EASE,
                                    }}
                                >
                                    <div className={styles.cardTopHeader}>
                                        <div className={styles.cardHeaderMeta}>
                                            <span
                                                className={`${styles.statusBadge} ${isCompleted ? styles.statusBadgeCompleted : styles.statusBadgePaused}`}
                                            >
                                                {isCompleted ? 'Completed' : 'Paused'}
                                            </span>
                                            <span className={styles.cardDate}>
                                                {formatSessionDate(session.completedAt || session.createdAt)}
                                            </span>
                                            <span className={styles.cardDuration}>· {durationStr}</span>
                                        </div>

                                        <div className={styles.scoreContainer}>
                                            <span className={styles.scoreNum}>
                                                {typeof score === 'number' ? score : '--'}
                                            </span>
                                            <span className={styles.scoreDenominator}>/100</span>
                                        </div>
                                    </div>

                                    <div className={styles.cardMainCol}>
                                        <h3 className={styles.sessionTitle}>{session.scenarioTitle}</h3>
                                        <p className={styles.partnerText}>{partnerLabel}</p>

                                        <div className={styles.quoteBox}>
                                            <span className={styles.quoteText}>&quot;{quoteSnippet}&quot;</span>
                                        </div>
                                    </div>

                                    <div className={styles.cardFooter}>
                                        <motion.button
                                            type="button"
                                            className={styles.deleteBtn}
                                            onClick={() => setPendingDeleteId(session.id)}
                                            disabled={deletingSessionId === session.id}
                                            aria-label="Delete rehearsal session"
                                            whileHover={shouldReduceMotion ? undefined : { scale: 1.07 }}
                                            whileTap={shouldReduceMotion ? undefined : { scale: 0.92 }}
                                        >
                                            {deletingSessionId === session.id ? (
                                                <span className={styles.deleteSpinner} aria-hidden="true" />
                                            ) : (
                                                <svg
                                                    width="15"
                                                    height="15"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth="2"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    aria-hidden="true"
                                                >
                                                    <polyline points="3 6 5 6 21 6"></polyline>
                                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                                </svg>
                                            )}
                                        </motion.button>

                                        <div className={styles.cardPrimaryActions}>
                                            <motion.button
                                                type="button"
                                                className={styles.actionBtnOutline}
                                                onClick={() => onViewSummary(session)}
                                                whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                                                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                                            >
                                                Summary
                                            </motion.button>

                                            {!isCompleted && onContinueSession ? (
                                                <motion.button
                                                    type="button"
                                                    className={styles.continueBtn}
                                                    onClick={() => onContinueSession(session)}
                                                    whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                                                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                                                >
                                                    Continue
                                                </motion.button>
                                            ) : (
                                                isCompleted &&
                                                onPracticeAgain && (
                                                    <motion.button
                                                        type="button"
                                                        className={styles.practiceAgainPill}
                                                        onClick={() => onPracticeAgain(session)}
                                                        whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                                                        whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                                                    >
                                                        Practice Again
                                                    </motion.button>
                                                )
                                            )}
                                        </div>
                                    </div>
                                </motion.article>
                            );
                        })
                    ) : (
                        <div className={styles.emptyHistoryState}>
                            <div className={styles.emptyIconCircle} aria-hidden="true">
                                {filterTab === 'COMPLETED' ? (
                                    <svg
                                        width="22"
                                        height="22"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.9"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                                        <polyline points="22 4 12 14.01 9 11.01" />
                                    </svg>
                                ) : filterTab === 'IN_PROGRESS' ? (
                                    <svg
                                        width="22"
                                        height="22"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.9"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <circle cx="12" cy="12" r="10" />
                                        <line x1="10" y1="15" x2="10" y2="9" />
                                        <line x1="14" y1="15" x2="14" y2="9" />
                                    </svg>
                                ) : filterTab === 'HIGH_SCORE' ? (
                                    <svg
                                        width="22"
                                        height="22"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.9"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                    </svg>
                                ) : filterTab === 'RECENT' ? (
                                    <svg
                                        width="22"
                                        height="22"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.9"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <circle cx="12" cy="12" r="10" />
                                        <polyline points="12 6 12 12 16 14" />
                                    </svg>
                                ) : (
                                    <svg
                                        width="22"
                                        height="22"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.9"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                                    </svg>
                                )}
                            </div>
                            <p className={styles.emptyHistoryTitle}>{getHistoryEmptyState(filterTab).title}</p>
                            <p className={styles.emptyHistoryDesc}>{getHistoryEmptyState(filterTab).description}</p>
                        </div>
                    )}
                </motion.div>
            </AnimatePresence>

            {/* 4. Pagination */}
            {totalPages > 1 && filteredSessions.length > 0 && (
                <nav className={styles.paginationRow} aria-label="Pagination Navigation">
                    <div className={styles.paginationTrack} onMouseLeave={() => setHoveredPage(null)}>
                        <motion.button
                            type="button"
                            className={styles.pageArrowBtn}
                            onClick={() => onPageChange(page - 1)}
                            disabled={!hasPreviousPage}
                            aria-label="Previous Page"
                            whileHover={shouldReduceMotion || !hasPreviousPage ? undefined : { x: -1.5 }}
                            whileTap={shouldReduceMotion || !hasPreviousPage ? undefined : { scale: 0.92 }}
                        >
                            <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <polyline points="15 18 9 12 15 6"></polyline>
                            </svg>
                        </motion.button>

                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
                            const isActive = p === page;
                            const isHovered = hoveredPage === p;
                            return (
                                <button
                                    key={p}
                                    type="button"
                                    className={`${styles.pageNumberBtn} ${isActive ? styles.pageNumberBtnActive : ''}`}
                                    onClick={() => onPageChange(p)}
                                    onMouseEnter={() => setHoveredPage(p)}
                                    aria-current={isActive ? 'page' : undefined}
                                >
                                    {isHovered && !isActive && (
                                        <motion.span
                                            layoutId="history-page-hover-pill"
                                            className={styles.pageHoverPill}
                                            transition={
                                                shouldReduceMotion
                                                    ? { duration: 0 }
                                                    : { type: 'spring', stiffness: 360, damping: 32 }
                                            }
                                            aria-hidden="true"
                                        />
                                    )}
                                    {isActive && (
                                        <motion.span
                                            layoutId="history-page-active-pill"
                                            className={styles.pageActivePill}
                                            transition={
                                                shouldReduceMotion
                                                    ? { duration: 0 }
                                                    : { type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }
                                            }
                                            aria-hidden="true"
                                        />
                                    )}
                                    <span className={styles.pageNumberLabel}>{p}</span>
                                </button>
                            );
                        })}

                        <motion.button
                            type="button"
                            className={styles.pageArrowBtn}
                            onClick={() => onPageChange(page + 1)}
                            disabled={!hasNextPage}
                            aria-label="Next Page"
                            whileHover={shouldReduceMotion || !hasNextPage ? undefined : { x: 1.5 }}
                            whileTap={shouldReduceMotion || !hasNextPage ? undefined : { scale: 0.92 }}
                        >
                            <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <polyline points="9 18 15 12 9 6"></polyline>
                            </svg>
                        </motion.button>
                    </div>
                </nav>
            )}

            {/* 5. Your Progress Section */}
            <section className={styles.progressSection} aria-labelledby="progress-heading">
                <h2 id="progress-heading" className={styles.progressSectionTitle}>
                    Your Progress
                </h2>
                <div className={styles.progressCardsGrid}>
                    <div className={styles.progressCard}>
                        <span className={styles.progressCardLabel}>FIRST SCORE</span>
                        <span className={styles.progressCardValue}>{firstScore}</span>
                    </div>

                    <div className={`${styles.progressCard} ${styles.progressCardLatest}`}>
                        <span className={styles.progressCardLabelPurple}>LATEST SCORE</span>
                        <span className={styles.progressCardValuePurple}>{latestScore}</span>
                    </div>

                    <div className={`${styles.progressCard} ${styles.progressCardImprovement}`}>
                        <span className={styles.progressCardLabelGreen}>IMPROVEMENT</span>
                        <span className={styles.progressCardValueGreen}>
                            {scoreImprovement >= 0 ? `+${scoreImprovement}` : scoreImprovement}
                        </span>
                    </div>
                </div>
            </section>

            {/* 6. Ready For Another Session? Bottom CTA */}
            <section className={styles.bottomCtaBanner} aria-label="Start another session">
                <h2 className={styles.ctaBannerTitle}>Ready For Another Session?</h2>
                <p className={styles.ctaBannerSubtitle}>
                    Practice new scenarios and continue improving your conversation skills in a safe, supportive
                    environment.
                </p>
                <motion.button
                    type="button"
                    className={styles.ctaBannerBtn}
                    onClick={onStartNewSession}
                    whileHover={shouldReduceMotion ? undefined : { y: -1, scale: 1.02 }}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                        <polygon points="5 3 19 12 5 21 5 3"></polygon>
                    </svg>
                    <span>Start New Practice Session</span>
                </motion.button>
            </section>

            <ConfirmModal
                isOpen={Boolean(pendingDeleteId)}
                title="Delete practice session?"
                description="This rehearsal transcript and debrief summary will be permanently removed."
                tone="danger"
                cancelLabel="Keep Session"
                confirmLabel="Delete Session"
                loadingLabel="Deleting..."
                isConfirming={Boolean(deletingSessionId && deletingSessionId === pendingDeleteId)}
                onConfirm={() => void handleConfirmDelete()}
                onClose={() => setPendingDeleteId(null)}
            />
        </div>
    );
};
