import { createApi } from "@reduxjs/toolkit/query/react";
import type { AppDispatch, RootState } from "../../../app/store";
import { baseQueryWithReauth } from "../../../shared/api/base-api";
import { API_ENDPOINTS } from "../../../shared/constants/api-endpoints.constant";
import type { ApiResponse } from "../../../shared/types/api-response.types";
import type { DiscoveryCandidateProfileDto, DiscoveryRecommendationDto, GetRecommendationsQuery, PassCandidatePayload } from "../types/discovery.types";
import { buildDiscoveryQueryParams, serializeDiscoveryFilterArgs } from "../utils/discovery-filter.util";

export const discoveryApi = createApi({
    reducerPath: 'discoveryApi',
    baseQuery: baseQueryWithReauth,
    tagTypes: ['DiscoveryFeed', 'CandidateProfile'],
    endpoints: (builder) => ({
        getRecommendations: builder.query<ApiResponse<DiscoveryRecommendationDto[]>, GetRecommendationsQuery>({
            query: (params) => ({
                url: API_ENDPOINTS.DISCOVERY.RECOMMENDATIONS,
                method: 'GET',
                params: buildDiscoveryQueryParams(params),
            }),
            serializeQueryArgs: ({ endpointName, queryArgs }) => {
                return `${endpointName}-${serializeDiscoveryFilterArgs(queryArgs)}`;
            },
            merge: (currentCache, newItems, { arg }) => {
                if (!currentCache || arg.page === 1 || !currentCache.data) {
                    return newItems;
                }
                const newCandidates = newItems.data || [];
                const existingIds = new Set(currentCache.data.map((item) => item.id));
                const uniqueNewItems = newCandidates.filter((item) => !existingIds.has(item.id));
                currentCache.data.push(...uniqueNewItems);
                currentCache.meta = newItems.meta;
            },
            forceRefetch({ currentArg, previousArg }) {
                return (
                    currentArg?.page !== previousArg?.page ||
                    serializeDiscoveryFilterArgs(currentArg) !== serializeDiscoveryFilterArgs(previousArg)
                );
            },
            providesTags: ['DiscoveryFeed'],
        }),
        getCandidateProfile: builder.query<ApiResponse<DiscoveryCandidateProfileDto>, string>({
            query: (candidateId) => ({
                url: API_ENDPOINTS.DISCOVERY.CANDIDATE_BY_ID(candidateId),
                method: 'GET',
            }),
            providesTags: (_result, _error, candidateId) => [
                { type: 'CandidateProfile', id: candidateId },
            ],
        }),
        passCandidate: builder.mutation<ApiResponse<void>, PassCandidatePayload>({
            query: (body) => ({
                url: API_ENDPOINTS.DISCOVERY.PASS,
                method: 'POST',
                body,
            }),
        }),
    }),
});

export const evictCandidateFromDiscoveryCache = (
    dispatch: AppDispatch,
    candidateId: string,
) => {
    dispatch((thunkDispatch, getState) => {
        const state = getState() as RootState;
        const entries = discoveryApi.util.selectInvalidatedBy(state, [{ type: 'DiscoveryFeed' }]);
        const seenCacheKeys = new Set<string>();

        for (const entry of entries) {
            if (entry.endpointName !== 'getRecommendations' || seenCacheKeys.has(entry.queryCacheKey)) {
                continue;
            }
            seenCacheKeys.add(entry.queryCacheKey);

            thunkDispatch(
                discoveryApi.util.updateQueryData(
                    'getRecommendations',
                    entry.originalArgs as GetRecommendationsQuery,
                    (draft) => {
                        if (draft?.data) {
                            draft.data = draft.data.filter((item) => item.id !== candidateId);
                        }
                    },
                ),
            );
        }
    });
};

export const {
    useGetRecommendationsQuery,
    useGetCandidateProfileQuery,
    usePassCandidateMutation,
} = discoveryApi;
