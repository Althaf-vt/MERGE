import { useCallback, useEffect, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "../../../app/hooks";
import { useGetRecommendationsQuery, usePassCandidateMutation } from "../api/discovery.api";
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
    const limit = queryParams?.limit ?? 20;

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

    const _advanceFeed = useCallback(() => {
        dispatch(advanceDiscoveryFeed());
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

    const handlePass = useCallback(async () => {
        if (!activeProfile) return;
        setActionError(null);
        try {
            await passCandidate({ targetUserId: activeProfile.id }).unwrap();
            _advanceFeed();
        } catch (err: unknown) {
            const message = getErrorMessage(err, 'Failed to pass profile.');
            console.error('Failed to pass profile:', err);
            setActionError(message);
            throw err;
        }
    }, [activeProfile, passCandidate, _advanceFeed]);

    const handleShortlist = useCallback(async () => {
        if (!activeProfile) return;
        setActionError(null);
        try {
            await addToPrivateList({ targetUserId: activeProfile.id, listType: 'SHORTLIST' }).unwrap();
            _advanceFeed();
        } catch (err: unknown) {
            const message = getErrorMessage(err, 'Failed to add profile to shortlist.');
            console.error('Failed to shortlist profile:', err);
            setActionError(message);
            throw err;
        }
    }, [activeProfile, addToPrivateList, _advanceFeed]);

    const handleReviewLater = useCallback(async () => {
        if (!activeProfile) return;
        setActionError(null);
        try {
            await addToPrivateList({ targetUserId: activeProfile.id, listType: 'REVIEW_LATER' }).unwrap();
            _advanceFeed();
        } catch (err: unknown) {
            const message = getErrorMessage(err, 'Failed to save profile for review later.');
            console.error('Failed to save profile for review later:', err);
            setActionError(message);
            throw err;
        }
    }, [activeProfile, addToPrivateList, _advanceFeed]);

    const handleConnect = useCallback(async () => {
        if (!activeProfile) return;
        setActionError(null);
        try {
            await sendConnectionRequest({ targetUserId: activeProfile.id }).unwrap();
            _advanceFeed();
        } catch (err: unknown) {
            const message = getErrorMessage(err, 'Failed to send connection request.');
            console.error('Failed to send connection request:', err);
            setActionError(message);
            throw err;
        }
    }, [activeProfile, sendConnectionRequest, _advanceFeed]);

    const handlePriorityIntro = useCallback(async (message?: string) => {
        if (!activeProfile) return;
        setActionError(null);
        try {
            await sendPriorityIntro({
                targetUserId: activeProfile.id,
                icebreakerMessage: message || '',
            }).unwrap();
            _advanceFeed();
        } catch (err: unknown) {
            const messageText = getErrorMessage(err, 'Failed to send priority introduction.');
            console.error('Failed to send priority intro:', err);
            setActionError(messageText);
            throw err;
        }
    }, [activeProfile, sendPriorityIntro, _advanceFeed]);

    return {
        // State
        activeProfile,
        nextProfile,
        currentIndex,
        isGlobal,
        hasMore,
        hasPrevious,
        totalAvailable,
        actionError,

        // Navigation
        goToNext,
        goToPrevious,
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