import { createApi } from "@reduxjs/toolkit/query/react";
import type { ThunkDispatch, UnknownAction } from "@reduxjs/toolkit";
import { baseQueryWithReauth } from "../../../shared/api/base-api";
import type { ApiResponse } from "../../../shared/types/api-response.types";
import type {
    DiscoveryCandidateProfileDto,
    DiscoveryRecommendationDto,
    GetRecommendationsQuery,
    PassCandidatePayload,
} from "../types/discovery.types";
import { API_ENDPOINTS } from "../../../shared/constants/api-endpoints.constant";

export const discoveryApi = createApi({
    reducerPath: 'discoveryApi',
    baseQuery: baseQueryWithReauth,
    tagTypes: ['DiscoveryFeed', 'CandidateProfile'],
    endpoints: (builder) => ({
        getRecommendations: builder.query<ApiResponse<DiscoveryRecommendationDto[]>, GetRecommendationsQuery>({
            query: (params) => ({
                url: API_ENDPOINTS.DISCOVERY.RECOMMENDATIONS,
                method: 'GET',
                params,
            }),
            serializeQueryArgs: ({ endpointName, queryArgs }) => {
                return `${endpointName}-${Boolean(queryArgs.isGlobal)}`;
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
                return currentArg?.page !== previousArg?.page || currentArg?.isGlobal !== previousArg?.isGlobal;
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
    dispatch: ThunkDispatch<unknown, unknown, UnknownAction>,
    candidateId: string,
) => {
    for (const isGlobal of [false, true]) {
        dispatch(
            discoveryApi.util.updateQueryData('getRecommendations', { isGlobal }, (draft) => {
                if (draft?.data) {
                    draft.data = draft.data.filter((item) => item.id !== candidateId);
                }
            }),
        );
    }
};

export const {
    useGetRecommendationsQuery,
    useGetCandidateProfileQuery,
    usePassCandidateMutation,
} = discoveryApi;