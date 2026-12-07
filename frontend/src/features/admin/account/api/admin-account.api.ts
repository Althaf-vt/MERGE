import { adminRootApi } from '../../auth/api/admin-base-api';
import { syncAdminAccountProfile } from '../../auth/slices/admin-auth.slice';
import { API_ENDPOINTS } from '../../../../shared/constants/api-endpoints.constant';
import type { ApiResponse } from '../../../../shared/types/api-response.types';
import { ADMIN_ACCOUNT_BOUNDS } from '../constants/admin-account.constants';
import type {
    AdminAccountProfileDto,
    AdminSessionItemDto,
    ChangeAdminPasswordPayload,
    ToggleSupportAvailabilityPayload,
    UpdateAdminProfilePayload,
} from '../types/admin-account.types';

const syncAuthStateFromAccountResponse = async (
    queryFulfilled: Promise<{ data: ApiResponse<AdminAccountProfileDto> }>,
    dispatch: (action: ReturnType<typeof syncAdminAccountProfile>) => unknown,
) => {
    try {
        const { data } = await queryFulfilled;
        if (data?.data) {
            dispatch(
                syncAdminAccountProfile({
                    fullName: data.data.fullName,
                    profilePhotoUrl: data.data.profilePhotoUrl,
                    isAvailableForSupport: data.data.isAvailableForSupport,
                }),
            );
        }
    } catch {
        // Keep existing adminAuth slice state intact if request fails
    }
};

export const adminAccountApi = adminRootApi.injectEndpoints({
    endpoints: (builder) => ({
        getOwnAdminAccount: builder.query<ApiResponse<AdminAccountProfileDto>, void>({
            query: () => ({
                url: API_ENDPOINTS.ADMIN.ACCOUNT.BASE,
                method: 'GET',
            }),
            providesTags: ['AdminAccount'],
            async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
                await syncAuthStateFromAccountResponse(queryFulfilled, dispatch);
            },
        }),

        updateOwnAdminProfile: builder.mutation<ApiResponse<AdminAccountProfileDto>, UpdateAdminProfilePayload>({
            query: (body) => ({
                url: API_ENDPOINTS.ADMIN.ACCOUNT.PROFILE,
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['AdminAccount'],
            async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
                await syncAuthStateFromAccountResponse(queryFulfilled, dispatch);
            },
        }),

        uploadOwnAdminPhoto: builder.mutation<ApiResponse<AdminAccountProfileDto>, File>({
            query: (file) => {
                const formData = new FormData();
                formData.append(ADMIN_ACCOUNT_BOUNDS.AVATAR_UPLOAD_FIELD, file);
                return {
                    url: API_ENDPOINTS.ADMIN.ACCOUNT.PHOTO,
                    method: 'POST',
                    body: formData,
                };
            },
            invalidatesTags: ['AdminAccount'],
            async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
                await syncAuthStateFromAccountResponse(queryFulfilled, dispatch);
            },
        }),

        removeOwnAdminPhoto: builder.mutation<ApiResponse<AdminAccountProfileDto>, void>({
            query: () => ({
                url: API_ENDPOINTS.ADMIN.ACCOUNT.PHOTO,
                method: 'DELETE',
            }),
            invalidatesTags: ['AdminAccount'],
            async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
                await syncAuthStateFromAccountResponse(queryFulfilled, dispatch);
            },
        }),

        changeOwnAdminPassword: builder.mutation<ApiResponse<undefined>, ChangeAdminPasswordPayload>({
            query: (body) => ({
                url: API_ENDPOINTS.ADMIN.ACCOUNT.PASSWORD,
                method: 'PATCH',
                body,
            }),
            invalidatesTags: (_result, _error, arg) => (arg.revokeOtherSessions ? ['AdminAccountSessions'] : []),
        }),

        getOwnAdminSessions: builder.query<ApiResponse<AdminSessionItemDto[]>, void>({
            query: () => ({
                url: API_ENDPOINTS.ADMIN.ACCOUNT.SESSIONS,
                method: 'GET',
            }),
            providesTags: ['AdminAccountSessions'],
        }),

        revokeOtherOwnAdminSessions: builder.mutation<ApiResponse<undefined>, void>({
            query: () => ({
                url: API_ENDPOINTS.ADMIN.ACCOUNT.SESSIONS_OTHER,
                method: 'DELETE',
            }),
            invalidatesTags: ['AdminAccountSessions'],
        }),

        revokeOwnAdminSession: builder.mutation<ApiResponse<undefined>, string>({
            query: (sessionId) => ({
                url: API_ENDPOINTS.ADMIN.ACCOUNT.SESSION_BY_ID(sessionId),
                method: 'DELETE',
            }),
            invalidatesTags: ['AdminAccountSessions'],
        }),

        toggleOwnSupportAvailability: builder.mutation<
            ApiResponse<AdminAccountProfileDto>,
            ToggleSupportAvailabilityPayload
        >({
            query: (body) => ({
                url: API_ENDPOINTS.ADMIN.ACCOUNT.SUPPORT_AVAILABILITY,
                method: 'PATCH',
                body,
            }),
            invalidatesTags: ['AdminAccount'],
            async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
                await syncAuthStateFromAccountResponse(queryFulfilled, dispatch);
            },
        }),
    }),
});

export const {
    useGetOwnAdminAccountQuery,
    useUpdateOwnAdminProfileMutation,
    useUploadOwnAdminPhotoMutation,
    useRemoveOwnAdminPhotoMutation,
    useChangeOwnAdminPasswordMutation,
    useGetOwnAdminSessionsQuery,
    useRevokeOtherOwnAdminSessionsMutation,
    useRevokeOwnAdminSessionMutation,
    useToggleOwnSupportAvailabilityMutation,
} = adminAccountApi;
