import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, type Variants } from 'motion/react';
import { useDiscoveryFeed } from '../hooks/use-discovery-feed.hook';
import { DEFAULT_DISCOVERY_QUERY } from '../constants/discovery.constants';
import type { DiscoveryRecommendationDto, ExitDirection } from '../types/discovery.types';
import { DiscoveryCard } from '../components/discovery-card.component';
import { SwipeableDiscoveryCard } from '../components/swipeable-discovery-card.component';
import { DiscoveryEmpty } from '../components/discovery-empty.component';
import { DiscoveryActions } from '../components/discovery-actions.component';
import { PriorityIntroModal } from '../components/priority-intro-modal.component';
import { DiscoveryFilterDrawer } from '../components/discovery-filter-drawer.component';
import { useGetUserCreditBalanceQuery } from '../../billing';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import styles from './discovery.module.css';

const emptyStateVariants: Variants = {
    enter: {
        opacity: 0,
        scale: 0.96,
    },
    center: {
        opacity: 1,
        scale: 1,
        transition: {
            duration: 0.28,
            ease: 'easeOut',
        },
    },
    exit: {
        opacity: 0,
        scale: 0.96,
        transition: {
            duration: 0.2,
            ease: 'easeIn',
        },
    },
};

export const DiscoveryPage: React.FC = () => {
    const navigate = useNavigate();

    const [isPriorityIntroOpen, setIsPriorityIntroOpen] = useState(false);
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const [exitDirection, setExitDirection] = useState<ExitDirection>('right');

    const { data: balanceResponse, isLoading: isCreditLoading } = useGetUserCreditBalanceQuery();
    const availableCredits = balanceResponse?.data?.balance ?? 0;

    const {
        activeProfile,
        nextProfile,
        isGlobal,
        hasMore,
        isLoading,
        isFetching,
        isError,
        isActionLoading,
        actionError,
        clearActionError,
        setGlobalFilter,
        refetch,
        handleRefresh,
        actions,
    } = useDiscoveryFeed({ limit: DEFAULT_DISCOVERY_QUERY.limit });

    const isGestureBlocked =
        isPriorityIntroOpen || isFilterOpen || isFetching || isActionLoading;

    // --- Action Handlers with Directional Card Exit ---
    const handlePass = useCallback(async () => {
        setExitDirection('left');
        await actions.handlePass();
    }, [actions]);

    const handlePassClick = useCallback(async () => {
        try {
            await handlePass();
        } catch {
            // Handled and surfaced via actionError in feed hook; candidate card remains intact
        }
    }, [handlePass]);

    const handleConnect = useCallback(async () => {
        setExitDirection('right');
        await actions.handleConnect();
    }, [actions]);

    const handleConnectClick = useCallback(async () => {
        try {
            await handleConnect();
        } catch {
            // Handled and surfaced via actionError in feed hook; candidate card remains intact
        }
    }, [handleConnect]);

    const handleReviewLater = useCallback(async () => {
        setExitDirection('up');
        try {
            await actions.handleReviewLater();
        } catch {
            // Handled and surfaced via actionError in feed hook; candidate card remains intact
        }
    }, [actions]);

    const handleShortlist = useCallback(async () => {
        setExitDirection('up');
        try {
            await actions.handleShortlist();
        } catch {
            // Handled and surfaced via actionError in feed hook; candidate card remains intact
        }
    }, [actions]);

    const handleConfirmPriorityIntro = async (message: string) => {
        setExitDirection('up');
        try {
            await actions.handlePriorityIntro(message);
            setIsPriorityIntroOpen(false);
        } catch {
            // Handled and surfaced via actionError in feed hook; keep modal open so user message is preserved
        }
    };

    // --- Keyboard Shortcuts (ArrowLeft = Pass, ArrowRight = Connect) ---
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (isGestureBlocked || !activeProfile || !hasMore) return;

            const target = e.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
                return;
            }

            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                void handlePassClick();
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                void handleConnectClick();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isGestureBlocked, activeProfile, hasMore, handlePassClick, handleConnectClick]);

    const handleApplyFilters = (filters: { isGlobal?: boolean }) => {
        setGlobalFilter(Boolean(filters.isGlobal));
    };

    const handleViewProfile = useCallback((profile: DiscoveryRecommendationDto) => {
        navigate(APP_ROUTES.APP.DISCOVERY_PROFILE(profile.id), {
            state: {
                matchScore: profile.matchScore,
                distanceKm: profile.distanceKm,
            },
        });
    }, [navigate]);

    const isFilterActive = Boolean(isGlobal);

    return (
        <div className={styles.pageContainer}>
            <div className={styles.deckWrapper}>
                <header className={styles.headerBar}>
                    <h1 className={styles.title}>Discover</h1>
                    <button
                        type="button"
                        aria-label="Filter recommendations"
                        className={`${styles.filterButton} ${isFilterActive ? styles.filterButtonActive : ''}`}
                        onClick={() => setIsFilterOpen(true)}
                    >
                        <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <line x1="4" y1="21" x2="4" y2="14" />
                            <line x1="4" y1="10" x2="4" y2="3" />
                            <line x1="12" y1="21" x2="12" y2="12" />
                            <line x1="12" y1="8" x2="12" y2="3" />
                            <line x1="20" y1="21" x2="20" y2="16" />
                            <line x1="20" y1="12" x2="20" y2="3" />
                            <line x1="1" y1="14" x2="7" y2="14" />
                            <line x1="9" y1="8" x2="15" y2="8" />
                            <line x1="17" y1="16" x2="23" y2="16" />
                        </svg>
                        {isFilterActive && <span className={styles.activeDot} />}
                    </button>
                </header>

                {actionError && (
                    <div className={styles.actionErrorBanner} role="alert">
                        <span className={styles.actionErrorText}>{actionError}</span>
                        <button
                            type="button"
                            className={styles.actionErrorClose}
                            onClick={clearActionError}
                            aria-label="Dismiss error"
                        >
                            &times;
                        </button>
                    </div>
                )}

                <main className={styles.stage}>
                    <div className={styles.cardFrame}>
                        {isLoading ? (
                            <div className={styles.skeletonCard} aria-busy="true">
                                <div className={styles.loadingSpinner} />
                                <p className={styles.loadingText}>Finding compatible souls...</p>
                            </div>
                        ) : isError ? (
                            <div className={styles.errorCard} role="alert">
                                <div className={styles.errorIconWrapper}>
                                    <svg
                                        width="26"
                                        height="26"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <circle cx="12" cy="12" r="10" />
                                        <line x1="12" y1="8" x2="12" y2="12" />
                                        <line x1="12" y1="16" x2="12.01" y2="16" />
                                    </svg>
                                </div>
                                <h2 className={styles.errorTitle}>Connection Error</h2>
                                <p className={styles.errorText}>
                                    Unable to load new profiles right now. Please try again.
                                </p>
                                <button
                                    type="button"
                                    className={styles.retryButton}
                                    onClick={() => refetch()}
                                >
                                    Try Again
                                </button>
                            </div>
                        ) : (
                            <>
                                {activeProfile && hasMore && nextProfile && (
                                    <div
                                        key={`next-${nextProfile.id}`}
                                        className={styles.nextCardBackdrop}
                                        aria-hidden="true"
                                    >
                                        <DiscoveryCard profile={nextProfile} />
                                    </div>
                                )}

                                <AnimatePresence custom={exitDirection}>
                                    {activeProfile && hasMore ? (
                                        <SwipeableDiscoveryCard
                                            key={activeProfile.id}
                                            profile={activeProfile}
                                            isDragDisabled={isGestureBlocked}
                                            exitDirection={exitDirection}
                                            onSwipeLeft={handlePass}
                                            onSwipeRight={handleConnect}
                                            onViewProfile={handleViewProfile}
                                        >
                                            <DiscoveryActions
                                                onPass={handlePassClick}
                                                onReviewLater={handleReviewLater}
                                                onShortlist={handleShortlist}
                                                onConnect={handleConnectClick}
                                                onOpenPriorityIntro={() => setIsPriorityIntroOpen(true)}
                                                disabled={isFetching || isActionLoading}
                                            />
                                        </SwipeableDiscoveryCard>
                                    ) : (
                                        <motion.div
                                            key="feed-empty"
                                            variants={emptyStateVariants}
                                            initial="enter"
                                            animate="center"
                                            exit="exit"
                                            style={{
                                                width: '100%',
                                                height: '100%',
                                                position: 'absolute',
                                                inset: 0,
                                            }}
                                        >
                                            <DiscoveryEmpty
                                                onRefresh={handleRefresh}
                                                onOpenFilters={() => setIsFilterOpen(true)}
                                                onResetFilters={() => handleApplyFilters({ isGlobal: false })}
                                                isRefreshing={isFetching}
                                                isFilterActive={isFilterActive}
                                            />
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </>
                        )}
                    </div>
                </main>

                {activeProfile && hasMore && !isLoading && !isError && (
                    <p className={styles.swipeHint} aria-hidden="true">
                        Swipe left to pass &middot; Swipe right to connect
                    </p>
                )}
            </div>

            {activeProfile && (
                <PriorityIntroModal
                    isOpen={isPriorityIntroOpen}
                    recipientName={activeProfile.displayName}
                    recipientPhotoUrl={activeProfile.primaryPhotoUrl}
                    onClose={() => setIsPriorityIntroOpen(false)}
                    onConfirm={handleConfirmPriorityIntro}
                    isSubmitting={isActionLoading}
                    availableCredits={availableCredits}
                    isCreditLoading={isCreditLoading}
                    onBuyCredits={() => {
                        setIsPriorityIntroOpen(false);
                        navigate(APP_ROUTES.PROFILE.BILLING);
                    }}
                />
            )}

            <DiscoveryFilterDrawer
                isOpen={isFilterOpen}
                onClose={() => setIsFilterOpen(false)}
                currentFilters={{ isGlobal }}
                onApplyFilters={handleApplyFilters}
            />
        </div>
    );
};