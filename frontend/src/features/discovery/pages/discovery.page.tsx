import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, type Variants } from 'motion/react';
import { useDiscoveryFeed } from '../hooks/use-discovery-feed.hook';
import { DEFAULT_DISCOVERY_QUERY, PRIORITY_INTRO_CONSTANTS, SCROLL_CONFIG } from '../constants/discovery.constants';
import type { DiscoveryRecommendationDto, ExitDirection } from '../types/discovery.types';
import { DiscoveryCard } from '../components/discovery-card.component';
import { SwipeableDiscoveryCard } from '../components/swipeable-discovery-card.component';
import { DiscoveryEmpty } from '../components/discovery-empty.component';
import { DiscoveryActions } from '../components/discovery-actions.component';
import { PriorityIntroModal } from '../components/priority-intro-modal.component';
import { DiscoveryFilterDrawer } from '../components/discovery-filter-drawer.component';
import { useGetUserCreditBalanceQuery, useGetUserSubscriptionQuery } from '../../billing';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { usePublicSettings } from '../../../shared/hooks/use-public-settings.hook';
import { PageHeader } from '../../../shared/components/ui/page-header/page-header.component';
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

    const { publicSettings } = usePublicSettings();
    const subscriptionsEnabled = publicSettings?.subscriptionsEnabled ?? true;
    const priorityCreditsEnabled = publicSettings?.priorityCreditsEnabled ?? true;
    const allowCreditPurchases = publicSettings?.allowCreditPurchases ?? true;
    const canPurchaseCredits = priorityCreditsEnabled && allowCreditPurchases;
    const priorityIntroCreditCost = publicSettings?.priorityIntroCreditCost ?? PRIORITY_INTRO_CONSTANTS.CREDIT_COST;

    const { data: balanceResponse, isLoading: isCreditLoading } = useGetUserCreditBalanceQuery(undefined, {
        skip: !priorityCreditsEnabled,
    });
    const availableCredits = balanceResponse?.data?.balance ?? 0;

    const { data: subscriptionResponse } = useGetUserSubscriptionQuery();
    const subscription = subscriptionResponse?.data;
    const hasAdvancedFilters = Boolean(
        subscriptionsEnabled &&
        subscription?.isActive &&
        subscription.entitlements.includes('ADVANCED_DISCOVERY_FILTERS'),
    );

    const wheelAccumulatorRef = useRef<number>(0);
    const wheelLockedUntilRef = useRef<number>(0);

    const {
        activeProfile,
        nextProfile,
        totalLoaded,
        skippedCount,
        filters,
        baselineFilters,
        isFilterActive,
        hasMore,
        hasPrevious,
        isLoading,
        isFetching,
        isError,
        isActionLoading,
        actionError,
        clearActionError,
        goToNext,
        goToPrevious,
        reviewSkipped,
        applyFilters,
        resetFilters,
        refetch,
        handleRefresh,
        actions,
    } = useDiscoveryFeed({ limit: DEFAULT_DISCOVERY_QUERY.limit });

    const isGestureBlocked = isPriorityIntroOpen || isFilterOpen || isFetching || isActionLoading;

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

    useEffect(() => {
        if (!priorityCreditsEnabled && isPriorityIntroOpen) {
            setIsPriorityIntroOpen(false);
        }
    }, [priorityCreditsEnabled, isPriorityIntroOpen]);

    const handleConfirmPriorityIntro = async (message: string) => {
        if (!priorityCreditsEnabled) return;
        setExitDirection('up');
        try {
            await actions.handlePriorityIntro(message);
            setIsPriorityIntroOpen(false);
        } catch {
            // Handled and surfaced via actionError in feed hook; keep modal open so user message is preserved
        }
    };

    const handleBrowseNext = useCallback(() => {
        if (!hasMore || isGestureBlocked) return;
        setExitDirection('up');
        goToNext();
    }, [hasMore, isGestureBlocked, goToNext]);

    const handleBrowsePrevious = useCallback(() => {
        if (!hasPrevious || isGestureBlocked) return;
        setExitDirection('down');
        goToPrevious();
    }, [hasPrevious, isGestureBlocked, goToPrevious]);

    const handleReviewSkipped = useCallback(() => {
        setExitDirection('down');
        reviewSkipped();
    }, [reviewSkipped]);

    const handleWheel = useCallback(
        (e: React.WheelEvent<HTMLDivElement>) => {
            if (isGestureBlocked || isLoading || isError) return;
            if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;

            const now = Date.now();
            if (now < wheelLockedUntilRef.current) {
                wheelAccumulatorRef.current = 0;
                return;
            }

            wheelAccumulatorRef.current += e.deltaY;

            if (wheelAccumulatorRef.current >= SCROLL_CONFIG.WHEEL_DELTA_THRESHOLD) {
                wheelAccumulatorRef.current = 0;
                wheelLockedUntilRef.current = now + SCROLL_CONFIG.WHEEL_COOLDOWN_MS;
                handleBrowseNext();
            } else if (wheelAccumulatorRef.current <= -SCROLL_CONFIG.WHEEL_DELTA_THRESHOLD) {
                wheelAccumulatorRef.current = 0;
                wheelLockedUntilRef.current = now + SCROLL_CONFIG.WHEEL_COOLDOWN_MS;
                handleBrowsePrevious();
            }
        },
        [isGestureBlocked, isLoading, isError, handleBrowseNext, handleBrowsePrevious],
    );

    // --- Keyboard Shortcuts (ArrowLeft = Pass, ArrowRight = Connect, ArrowUp/Down = Browse) ---
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (isGestureBlocked || isLoading || isError) return;

            const target = e.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
                return;
            }

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                handleBrowseNext();
                return;
            }
            if (e.key === 'ArrowUp') {
                e.preventDefault();
                handleBrowsePrevious();
                return;
            }

            if (!activeProfile || !hasMore) return;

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
    }, [
        isGestureBlocked,
        isLoading,
        isError,
        activeProfile,
        hasMore,
        handleBrowseNext,
        handleBrowsePrevious,
        handlePassClick,
        handleConnectClick,
    ]);

    const handleViewProfile = useCallback(
        (profile: DiscoveryRecommendationDto) => {
            navigate(APP_ROUTES.APP.DISCOVERY_PROFILE(profile.id), {
                state: {
                    matchScore: profile.matchScore,
                    distanceKm: profile.distanceKm,
                },
            });
        },
        [navigate],
    );

    return (
        <div className={styles.pageContainer} onWheel={handleWheel}>
            <div className={styles.headerWrapper}>
                <PageHeader
                    title="Discover"
                    subtitle="Browse compatible profiles curated for your preferences."
                    actions={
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
                    }
                />
            </div>

            <div className={styles.deckWrapper}>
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
                                <button type="button" className={styles.retryButton} onClick={() => refetch()}>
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
                                                onOpenPriorityIntro={() => {
                                                    if (priorityCreditsEnabled) {
                                                        setIsPriorityIntroOpen(true);
                                                    }
                                                }}
                                                showPriorityIntro={priorityCreditsEnabled}
                                                priorityIntroCreditCost={priorityIntroCreditCost}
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
                                                onResetFilters={resetFilters}
                                                onReviewSkipped={handleReviewSkipped}
                                                skippedCount={skippedCount}
                                                isRefreshing={isFetching}
                                                isFilterActive={isFilterActive}
                                            />
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </>
                        )}
                    </div>

                    {!isLoading && !isError && totalLoaded > 0 && (
                        <nav className={styles.browseControls} aria-label="Scroll through profiles">
                            <button
                                type="button"
                                className={styles.browseBtn}
                                onClick={handleBrowsePrevious}
                                disabled={!hasPrevious || isGestureBlocked}
                                aria-label="Previous profile"
                                title="Previous profile (Scroll Up)"
                            >
                                <svg
                                    width="18"
                                    height="18"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.4"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <polyline points="18 15 12 9 6 15" />
                                </svg>
                            </button>
                            <button
                                type="button"
                                className={styles.browseBtn}
                                onClick={handleBrowseNext}
                                disabled={!hasMore || isGestureBlocked}
                                aria-label="Skip to next profile without deciding"
                                title="Next profile (Scroll Down)"
                            >
                                <svg
                                    width="18"
                                    height="18"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.4"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <polyline points="6 9 12 15 18 9" />
                                </svg>
                            </button>
                        </nav>
                    )}
                </main>

                {activeProfile && hasMore && !isLoading && !isError && (
                    <p className={styles.swipeHint} aria-hidden="true">
                        {SCROLL_CONFIG.BROWSE_HINT_TEXT}
                    </p>
                )}
            </div>

            {activeProfile && (
                <PriorityIntroModal
                    isOpen={isPriorityIntroOpen && priorityCreditsEnabled}
                    recipientName={activeProfile.displayName}
                    recipientPhotoUrl={activeProfile.blurPhotos ? null : activeProfile.primaryPhotoUrl}
                    onClose={() => setIsPriorityIntroOpen(false)}
                    onConfirm={handleConfirmPriorityIntro}
                    isSubmitting={isActionLoading}
                    availableCredits={availableCredits}
                    isCreditLoading={isCreditLoading}
                    creditCost={priorityIntroCreditCost}
                    canBuyCredits={canPurchaseCredits}
                    onBuyCredits={
                        canPurchaseCredits
                            ? () => {
                                  setIsPriorityIntroOpen(false);
                                  navigate(APP_ROUTES.PROFILE.BILLING);
                              }
                            : undefined
                    }
                />
            )}

            <DiscoveryFilterDrawer
                isOpen={isFilterOpen}
                onClose={() => setIsFilterOpen(false)}
                currentFilters={filters}
                baselineFilters={baselineFilters}
                hasAdvancedFilters={hasAdvancedFilters}
                onApplyFilters={applyFilters}
            />
        </div>
    );
};
