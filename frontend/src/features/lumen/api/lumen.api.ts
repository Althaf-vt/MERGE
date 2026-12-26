import { rootApi } from '../../../shared/api/base-api';
import { API_ENDPOINTS } from '../../../shared/constants/api-endpoints.constant';
import type { ApiResponse } from '../../../shared/types/api-response.types';
import type {
    ApproveLumenRecommendationPayload,
    ApproveLumenRecommendationResponseDto,
    DiscardLumenRecommendationResponseDto,
    GetUserLumenFeedQuery,
    ToggleUserLumenPayload,
    ToggleUserLumenResponseDto,
    UserLumenFeedResponseDto,
    UserLumenRecommendationDetailResponseDto,
} from '../types/lumen.types';

export const lumenApi = rootApi.injectEndpoints({
    endpoints: (builder) => ({
        getUserLumenFeed: builder.query<ApiResponse<UserLumenFeedResponseDto>, GetUserLumenFeedQuery | void>({
            query: (query) => ({
                url: API_ENDPOINTS.LUMEN.RECOMMENDATIONS,
                method: 'GET',
                params: query ?? undefined,
            }),
            providesTags: ['Lumen'],
        }),

        getUserLumenRecommendationDetail: builder.query<ApiResponse<UserLumenRecommendationDetailResponseDto>, string>({
            query: (id) => ({
                url: API_ENDPOINTS.LUMEN.RECOMMENDATION_BY_ID(id),
                method: 'GET',
            }),
            providesTags: (_result, _error, id) => [{ type: 'Lumen', id }],
        }),

        toggleUserLumen: builder.mutation<ApiResponse<ToggleUserLumenResponseDto>, ToggleUserLumenPayload>({
            query: (body) => ({
                url: API_ENDPOINTS.LUMEN.TOGGLE,
                method: 'PUT',
                body,
            }),
            async onQueryStarted({ enabled }, { dispatch, getState, queryFulfilled }) {
                const patches = lumenApi.util
                    .selectInvalidatedBy(getState(), ['Lumen'])
                    .filter((entry) => entry.endpointName === 'getUserLumenFeed')
                    .map((entry) =>
                        dispatch(
                            lumenApi.util.updateQueryData(
                                'getUserLumenFeed',
                                entry.originalArgs as GetUserLumenFeedQuery | void,
                                (draft) => {
                                    if (draft?.data?.quota) {
                                        draft.data.quota.lumenEnabled = enabled;
                                    }
                                },
                            ),
                        ),
                    );

                try {
                    await queryFulfilled;
                } catch {
                    patches.forEach((patch) => patch.undo());
                }
            },
            invalidatesTags: ['Lumen'],
        }),

        approveLumenRecommendation: builder.mutation<
            ApiResponse<ApproveLumenRecommendationResponseDto>,
            ApproveLumenRecommendationPayload
        >({
            query: ({ id, editedMessage }) => ({
                url: API_ENDPOINTS.LUMEN.APPROVE(id),
                method: 'POST',
                body: editedMessage !== undefined ? { editedMessage } : {},
            }),
            invalidatesTags: (_result, _error, { id }) => ['Lumen', { type: 'Lumen', id }],
        }),

        discardLumenRecommendation: builder.mutation<ApiResponse<DiscardLumenRecommendationResponseDto>, string>({
            query: (id) => ({
                url: API_ENDPOINTS.LUMEN.DISCARD(id),
                method: 'POST',
            }),
            invalidatesTags: (_result, _error, id) => ['Lumen', { type: 'Lumen', id }],
        }),
    }),
});

export const {
    useGetUserLumenFeedQuery,
    useGetUserLumenRecommendationDetailQuery,
    useToggleUserLumenMutation,
    useApproveLumenRecommendationMutation,
    useDiscardLumenRecommendationMutation,
} = lumenApi;
