import { useCallback, useEffect, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "../../../app/hooks";
import {
    evictCandidateFromDiscoveryCache,
    useGetRecommendationsQuery,
    usePassCandidateMutation,
} from "../api/discovery.api";
import type { GetRecommendationsQuery } from "../types/discovery.types";
import {
    useSendConnectionRequestMutation,
    useSendPriorityIntroMutation,
    useAddToPrivateListMutation,
} from "../../../shared/api/connections.api";
import { getErrorMessage } from "../../../shared/utils/error.util";
import {
    advanceDiscoveryFeed,
    goToPreviousDiscoveryCard,
    incrementDiscoveryPage,
    resetDiscoveryFeed,
    setDiscoveryGlobalFilter,
    setDiscoveryHasMorePages,
    setDiscoveryIndex,
} from "../slices/discovery.slice";

export const useDiscoveryFeed = (queryParams?: GetRecommendationsQuery) => {
    const dispatch = useAppDispatch();
    const { page, currentIndex, hasMorePages, isGlobal } = useAppSelector((state) => state.discovery);

    const effectiveQueryParams = useMemo(() => ({
        ...queryParams,
        isGlobal: queryParams?.isGlobal ?? isGlobal,
        page,
    }), [queryParams, isGlobal, page]);

    const {
        data: response,
        isLoading,
        isFetching,
        isError,
        error,
        refetch,
    } = useGetRecommendationsQuery(effectiveQueryParams);

    // Shared mutations
    const [passCandidate, { isLoading: isPassingCandidate }] = usePassCandidateMutation();
    const [sendConnectionRequest, { isLoading: isSendingConnect }] = useSendConnectionRequestMutation();
    const [sendPriorityIntro, { isLoading: isSendingIntro }] = useSendPriorityIntroMutation();
    const [addToPrivateList, { isLoading: isUpdatingList }] = useAddToPrivateListMutation();

    const isActionLoading = isPassingCandidate || isSendingConnect || isSendingIntro || isUpdatingList;

    // Action error state for user feedback
    const [actionError, setActionError] = useState<string | null>(null);

    // Sync filter changes only when isGlobal actually changes (preserving currentIndex across route navigation)
    useEffect(() => {
        if (queryParams?.isGlobal !== undefined && queryParams.isGlobal !== isGlobal) {
            dispatch(setDiscoveryGlobalFilter(Boolean(queryParams.isGlobal)));
            setActionError(null);
        }
    }, [queryParams?.isGlobal, isGlobal, dispatch]);

    // Auto-dismiss action error after 5 seconds
    useEffect(() => {
        if (!actionError) return;
        const timer = setTimeout(() => {
            setActionError(null);
        }, 5000);
        return () => clearTimeout(timer);
    }, [actionError]);

    const recommendations = response?.data || [];
    const totalAvailable = response?.meta?.total || 0;
    const totalLoaded = recommendations.length;
    const limit = queryParams?.limit ?? 20;

    // Keep index clamped if cache shrank externally (e.g. eviction from details page)
    useEffect(() => {
        if (currentIndex > recommendations.length) {
            dispatch(setDiscoveryIndex(recommendations.length));
        }
    }, [currentIndex, recommendations.length, dispatch]);

    // Monitor batch completeness to determine if more pages exist
    useEffect(() => {
        if (response?.data) {
            const isLastPage = (response.meta?.total ?? response.data.length) < limit;
            if (isLastPage && hasMorePages) {
                dispatch(setDiscoveryHasMorePages(false));
            }
        }
    }, [response, limit, hasMorePages, dispatch]);

    // Prefetch next page when user is within 3 items from the end of the loaded batch
    useEffect(() => {
        const remainingInBatch = recommendations.length - currentIndex;
        if (
            remainingInBatch <= 3 &&
            hasMorePages &&
            !isFetching &&
            !isLoading &&
            recommendations.length > 0
        ) {
            dispatch(incrementDiscoveryPage());
        }
    }, [currentIndex, recommendations.length, hasMorePages, isFetching, isLoading, dispatch]);

    // Dynamically derive the active and next profiles from the backend data array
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

    const setGlobalFilter = useCallback((nextIsGlobal: boolean) => {
        dispatch(setDiscoveryGlobalFilter(nextIsGlobal));
        setActionError(null);
    }, [dispatch]);

    // --- Action Handlers Wired to Shared Connections API & Discovery Pass ---

    const executeCandidateAction = useCallback(async (
        actionFn: (targetUserId: string) => Promise<unknown>,
        fallbackErrorMessage: string,
    ) => {
        if (!activeProfile) return;
        const targetId = activeProfile.id;
        setActionError(null);
        try {
            await actionFn(targetId);
            // Evict acted-on candidate from cache so scrolling back only visits un-acted profiles
            evictCandidateFromDiscoveryCache(dispatch, targetId);
        } catch (err: unknown) {
            const message = getErrorMessage(err, fallbackErrorMessage);
            console.error(fallbackErrorMessage, err);
            setActionError(message);
            throw err;
        }
    }, [activeProfile, dispatch]);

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

    const handlePriorityIntro = useCallback(async (message?: string) => {
        await executeCandidateAction(
            (targetUserId) => sendPriorityIntro({ targetUserId, icebreakerMessage: message || '' }).unwrap(),
            'Failed to send priority introduction.',
        );
    }, [executeCandidateAction, sendPriorityIntro]);

    return {
        // State
        activeProfile,
        nextProfile,
        currentIndex,
        totalLoaded,
        skippedCount,
        isGlobal,
        hasMore,
        hasPrevious,
        totalAvailable,
        actionError,

        // Navigation
        goToNext,
        goToPrevious,
        reviewSkipped,
        setGlobalFilter,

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