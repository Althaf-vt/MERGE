import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import {
    evictCandidateFromDiscoveryCache,
    useGetRecommendationsQuery,
    usePassCandidateMutation,
} from '../api/discovery.api';
import {
    buildBaselineDiscoveryFilters,
    hasActiveDiscoveryFilterOverrides,
    sanitizeAppliedDiscoveryFilters,
} from '../utils/discovery-filter.util';
import type { DiscoveryFilters, GetRecommendationsQuery } from '../types/discovery.types';
import {
    useSendConnectionRequestMutation,
    useSendPriorityIntroMutation,
    useAddToPrivateListMutation,
} from '../../../shared/api/connections.api';
import { useGetUserSubscriptionQuery } from '../../billing';
import { usePublicSettings } from '../../../shared/hooks/use-public-settings.hook';
import { useGetProfileQuery } from '../../profile/api/profile.api';
import { getErrorMessage } from '../../../shared/utils/error.util';
import {
    advanceDiscoveryFeed,
    goToPreviousDiscoveryCard,
    incrementDiscoveryPage,
    resetDiscoveryFeed,
    resetDiscoveryFilters,
    setDiscoveryFilters,
    setDiscoveryGlobalFilter,
    setDiscoveryHasMorePages,
    setDiscoveryIndex,
} from '../slices/discovery.slice';

export const useDiscoveryFeed = (queryParams?: GetRecommendationsQuery) => {
    const dispatch = useAppDispatch();
    const authUser = useAppSelector((state) => state.auth.user);
    const { page, currentIndex, hasMorePages, hasAppliedCustomFilters, filters } = useAppSelector(
        (state) => state.discovery,
    );

    const { data: profileResponse } = useGetProfileQuery();
    const { publicSettings } = usePublicSettings();
    const subscriptionsEnabled = publicSettings?.subscriptionsEnabled ?? true;
    const { data: subscriptionResponse, isLoading: isSubscriptionLoading } = useGetUserSubscriptionQuery();
    const subscription = subscriptionResponse?.data;
    const hasAdvancedFilters = Boolean(
        subscriptionsEnabled &&
        subscription?.isActive &&
        subscription.entitlements.includes('ADVANCED_DISCOVERY_FILTERS'),
    );

    const savedPreference =
        profileResponse?.data?.preference ?? profileResponse?.data?.preferences ?? authUser?.preference;

    const baselineFilters = useMemo(() => buildBaselineDiscoveryFilters(savedPreference), [savedPreference]);

    const rawActiveFilters: DiscoveryFilters = hasAppliedCustomFilters ? filters : baselineFilters;
    const activeFilters = useMemo(
        () => sanitizeAppliedDiscoveryFilters(rawActiveFilters, hasAdvancedFilters),
        [rawActiveFilters, hasAdvancedFilters],
    );
    const isGlobal = Boolean(activeFilters.isGlobal);

    const effectiveQueryParams = useMemo<GetRecommendationsQuery>(
        () => ({
            ...activeFilters,
            ...queryParams,
            isGlobal: queryParams?.isGlobal ?? activeFilters.isGlobal,
            page,
        }),
        [activeFilters, queryParams, page],
    );

    const {
        data: response,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetRecommendationsQuery(effectiveQueryParams);

    const [passCandidate, { isLoading: isPassingCandidate }] = usePassCandidateMutation();
    const [sendConnectionRequest, { isLoading: isSendingConnect }] = useSendConnectionRequestMutation();
    const [sendPriorityIntro, { isLoading: isSendingIntro }] = useSendPriorityIntroMutation();
    const [addToPrivateList, { isLoading: isUpdatingList }] = useAddToPrivateListMutation();

    const isActionLoading = isPassingCandidate || isSendingConnect || isSendingIntro || isUpdatingList;

    const [actionError, setActionError] = useState<string | null>(null);
    const [prevQueryIsGlobal, setPrevQueryIsGlobal] = useState(queryParams?.isGlobal);

    if (queryParams?.isGlobal !== prevQueryIsGlobal) {
        setPrevQueryIsGlobal(queryParams?.isGlobal);
        if (queryParams?.isGlobal !== undefined && queryParams.isGlobal !== isGlobal) {
            setActionError(null);
        }
    }

    useEffect(() => {
        if (isSubscriptionLoading || hasAdvancedFilters || !hasAppliedCustomFilters) return;
        const hasPremiumOverride =
            filters.openToAdoption !== undefined ||
            filters.immigrationReady !== undefined ||
            filters.educationLevels !== undefined ||
            filters.occupation !== undefined ||
            filters.incomeRanges !== undefined ||
            filters.heightMinCm !== undefined ||
            filters.heightMaxCm !== undefined ||
            filters.diets !== undefined ||
            filters.smokingHabits !== undefined ||
            filters.drinkingHabits !== undefined;
        if (hasPremiumOverride) {
            dispatch(setDiscoveryFilters(sanitizeAppliedDiscoveryFilters(filters, false)));
        }
    }, [isSubscriptionLoading, hasAdvancedFilters, hasAppliedCustomFilters, filters, dispatch]);

    useEffect(() => {
        if (queryParams?.isGlobal !== undefined && queryParams.isGlobal !== isGlobal) {
            dispatch(setDiscoveryGlobalFilter(Boolean(queryParams.isGlobal)));
        }
    }, [queryParams?.isGlobal, isGlobal, dispatch]);

    useEffect(() => {
        if (!actionError) return;
        const timer = setTimeout(() => {
            setActionError(null);
        }, 5000);
        return () => clearTimeout(timer);
    }, [actionError]);

    const recommendations = useMemo(() => response?.data || [], [response?.data]);
    const totalAvailable = response?.meta?.total || 0;
    const totalLoaded = recommendations.length;
    const limit = queryParams?.limit ?? 20;

    useEffect(() => {
        if (currentIndex > recommendations.length) {
            dispatch(setDiscoveryIndex(recommendations.length));
        }
    }, [currentIndex, recommendations.length, dispatch]);

    useEffect(() => {
        if (response?.data) {
            const nextHasMore =
                response.meta?.hasMore !== undefined
                    ? response.meta.hasMore
                    : (response.meta?.total ?? response.data.length) >= limit;
            if (nextHasMore !== hasMorePages) {
                dispatch(setDiscoveryHasMorePages(nextHasMore));
            }
        }
    }, [response, limit, hasMorePages, dispatch]);

    useEffect(() => {
        const remainingInBatch = recommendations.length - currentIndex;
        if (remainingInBatch <= 3 && hasMorePages && !isFetching && !isLoading && recommendations.length > 0) {
            dispatch(incrementDiscoveryPage());
        }
    }, [currentIndex, recommendations.length, hasMorePages, isFetching, isLoading, dispatch]);

    const activeProfile = useMemo(() => {
        if (recommendations.length === 0 || currentIndex >= recommendations.length) {
            return null;
        }
        return recommendations[currentIndex];
    }, [recommendations, currentIndex]);

    const nextProfile = useMemo(() => {
        if (recommendations.length === 0 || currentIndex + 1 >= recommendations.length) {
            return null;
        }
        return recommendations[currentIndex + 1];
    }, [recommendations, currentIndex]);

    const hasMore = currentIndex < recommendations.length;
    const hasPrevious = currentIndex > 0;
    const skippedCount = Math.min(currentIndex, recommendations.length);
    const isFilterActive = useMemo(
        () => hasActiveDiscoveryFilterOverrides(activeFilters, baselineFilters),
        [activeFilters, baselineFilters],
    );

    const clearActionError = useCallback(() => {
        setActionError(null);
    }, []);

    const goToNext = useCallback(() => {
        if (currentIndex < recommendations.length) {
            setActionError(null);
            dispatch(advanceDiscoveryFeed());
        }
    }, [currentIndex, recommendations.length, dispatch]);

    const goToPrevious = useCallback(() => {
        if (currentIndex > 0) {
            setActionError(null);
            dispatch(goToPreviousDiscoveryCard());
        }
    }, [currentIndex, dispatch]);

    const reviewSkipped = useCallback(() => {
        setActionError(null);
        dispatch(setDiscoveryIndex(0));
    }, [dispatch]);

    const handleRefresh = useCallback(() => {
        dispatch(resetDiscoveryFeed());
        refetch();
    }, [dispatch, refetch]);

    const setGlobalFilter = useCallback(
        (nextIsGlobal: boolean) => {
            dispatch(setDiscoveryGlobalFilter(nextIsGlobal));
            setActionError(null);
        },
        [dispatch],
    );

    const applyFilters = useCallback(
        (nextFilters: DiscoveryFilters) => {
            dispatch(setDiscoveryFilters(sanitizeAppliedDiscoveryFilters(nextFilters, hasAdvancedFilters)));
            setActionError(null);
        },
        [dispatch, hasAdvancedFilters],
    );

    const resetFilters = useCallback(() => {
        dispatch(resetDiscoveryFilters(baselineFilters));
        setActionError(null);
    }, [dispatch, baselineFilters]);

    const executeCandidateAction = useCallback(
        async (actionFn: (targetUserId: string) => Promise<unknown>, fallbackErrorMessage: string) => {
            if (!activeProfile) return;
            const targetId = activeProfile.id;
            setActionError(null);
            try {
                await actionFn(targetId);
                evictCandidateFromDiscoveryCache(dispatch, targetId);
            } catch (err: unknown) {
                const message = getErrorMessage(err, fallbackErrorMessage);
                console.error(fallbackErrorMessage, err);
                setActionError(message);
                throw err;
            }
        },
        [activeProfile, dispatch],
    );

    const handlePass = useCallback(async () => {
        await executeCandidateAction(
            (targetUserId) => passCandidate({ targetUserId }).unwrap(),
            'Failed to pass profile.',
        );
    }, [executeCandidateAction, passCandidate]);

    const handleShortlist = useCallback(async () => {
        await executeCandidateAction(
            (targetUserId) => addToPrivateList({ targetUserId, listType: 'SHORTLIST' }).unwrap(),
            'Failed to add profile to shortlist.',
        );
    }, [executeCandidateAction, addToPrivateList]);

    const handleReviewLater = useCallback(async () => {
        await executeCandidateAction(
            (targetUserId) => addToPrivateList({ targetUserId, listType: 'REVIEW_LATER' }).unwrap(),
            'Failed to save profile for review later.',
        );
    }, [executeCandidateAction, addToPrivateList]);

    const handleConnect = useCallback(async () => {
        await executeCandidateAction(
            (targetUserId) => sendConnectionRequest({ targetUserId }).unwrap(),
            'Failed to send connection request.',
        );
    }, [executeCandidateAction, sendConnectionRequest]);

    const handlePriorityIntro = useCallback(
        async (message?: string) => {
            await executeCandidateAction(
                (targetUserId) => sendPriorityIntro({ targetUserId, icebreakerMessage: message || '' }).unwrap(),
                'Failed to send priority introduction.',
            );
        },
        [executeCandidateAction, sendPriorityIntro],
    );

    return {
        // State
        activeProfile,
        nextProfile,
        currentIndex,
        totalLoaded,
        skippedCount,
        isGlobal,
        filters: activeFilters,
        baselineFilters,
        isFilterActive,
        hasMore,
        hasPrevious,
        totalAvailable,
        actionError,

        // Navigation & Filters
        goToNext,
        goToPrevious,
        reviewSkipped,
        setGlobalFilter,
        applyFilters,
        resetFilters,

        // Load & Error indicators
        isLoading,
        isFetching,
        isError,
        isActionLoading,
        error,

        // Actions
        refetch,
        handleRefresh,
        clearActionError,
        actions: {
            handlePass,
            handleShortlist,
            handleReviewLater,
            handleConnect,
            handlePriorityIntro,
        },
    };
};
