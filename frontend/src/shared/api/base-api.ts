import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';
import type { BaseQueryApi, BaseQueryFn, FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { Mutex } from 'async-mutex';
import { logout, setCredentials } from '../../features/auth/slices/auth.slice';
import { setRuntimeMaintenanceActive } from '../slices/public-settings.slice';
import type { AuthRefreshOutcome, AuthSessionData } from '../../features/auth/types';
import type { RootState } from '../../app/store';
import { ErrorCode } from '../enums/ErrorCode';
import { API_ENDPOINTS } from '../constants/api-endpoints.constant';
import { APP_ROUTES } from '../constants/app-routes.constant';
import type { ApiResponse } from '../types/api-response.types';

const mutex = new Mutex();
let inFlightRefreshPromise: Promise<AuthRefreshOutcome> | null = null;

const baseQuery = fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3110/api/v1',
    credentials: 'include',
    prepareHeaders: (headers, { getState }) => {
        headers.set('ngrok-skip-browser-warning', 'true');
        const token = (getState() as RootState).auth.accessToken;
        if (token) {
            headers.set('authorization', `Bearer ${token}`);
        }
        return headers;
    },
});

export const resetAllApiCaches = (dispatch: ThunkDispatch<unknown, unknown, UnknownAction>) => {
    dispatch({ type: 'api/resetApiState' });
    dispatch({ type: 'discoveryApi/resetApiState' });
    dispatch({ type: 'connectionsApi/resetApiState' });
    dispatch({ type: 'scenePartnerApi/resetApiState' });
    dispatch({ type: 'billingApi/resetApiState' });
};

const extractMaintenanceError = (
    error: FetchBaseQueryError | undefined,
): { isMaintenance: boolean; message: string | null } => {
    if (!error) return { isMaintenance: false, message: null };
    const responseData = error.data as ApiResponse<unknown> | undefined;
    const backendError = responseData?.error;
    const status = error.status === 'PARSING_ERROR' ? error.originalStatus : error.status;
    const isMaintenance = status === 503 || backendError?.code === ErrorCode.SERVICE_UNAVAILABLE;
    if (!isMaintenance) return { isMaintenance: false, message: null };
    return {
        isMaintenance: true,
        message: backendError?.message || null,
    };
};

/**
 * Executes a single-flight POST /auth/refresh guarded by the shared reauth mutex
 * so PersistLogin boot restoration and 401 reauth never race or double-fire.
 */
export const refreshAuthSession = (
    dispatch: ThunkDispatch<unknown, unknown, UnknownAction>,
    getState: () => unknown,
    extraOptions: Record<string, unknown> = {},
): Promise<AuthRefreshOutcome> => {
    if (inFlightRefreshPromise) {
        return inFlightRefreshPromise;
    }

    inFlightRefreshPromise = (async () => {
        const release = await mutex.acquire();
        try {
            const { accessToken, isInitializing } = (getState() as RootState).auth;
            const controller = new AbortController();
            const apiContext: BaseQueryApi = {
                signal: controller.signal,
                abort: (reason?: string) => controller.abort(reason),
                dispatch,
                getState,
                extra: undefined,
                endpoint: 'refresh',
                type: 'mutation',
            };

            const refreshResult = await baseQuery(
                { url: API_ENDPOINTS.AUTH.REFRESH, method: 'POST' },
                apiContext,
                extraOptions,
            );

            const currentAuth = (getState() as RootState).auth;
            if (currentAuth.accessToken !== accessToken || currentAuth.isInitializing !== isInitializing) {
                return 'transient-error';
            }
            if (refreshResult.error) {
                const maintenance = extractMaintenanceError(refreshResult.error);
                if (maintenance.isMaintenance) {
                    dispatch(setRuntimeMaintenanceActive(maintenance.message));
                    return 'maintenance';
                }
                const status =
                    refreshResult.error.status === 'PARSING_ERROR'
                        ? refreshResult.error.originalStatus
                        : refreshResult.error.status;
                return status === 401 ? 'invalid-session' : 'transient-error';
            }

            if (refreshResult.data) {
                const response = refreshResult.data as ApiResponse<AuthSessionData>;
                if (response.success && response.data?.accessToken) {
                    dispatch(
                        setCredentials({
                            accessToken: response.data.accessToken,
                            user: response.data.user,
                        }),
                    );
                    return 'refreshed';
                }
            }
            return 'transient-error';
        } catch {
            return 'transient-error';
        } finally {
            release();
            inFlightRefreshPromise = null;
        }
    })();

    return inFlightRefreshPromise;
};

export const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
    args,
    api,
    extraOptions,
) => {
    await mutex.waitForUnlock();
    const { accessToken } = (api.getState() as RootState).auth;
    let result = await baseQuery(args, api, extraOptions);

    const requestUrl = typeof args === 'string' ? args : args.url;
    const isKnowledgeChatRequest = requestUrl.startsWith(API_ENDPOINTS.KNOWLEDGE_CHAT.BASE);
    const maintenanceError = extractMaintenanceError(result.error);
    if (maintenanceError.isMaintenance && !isKnowledgeChatRequest) {
        api.dispatch(setRuntimeMaintenanceActive(maintenanceError.message));
        return result;
    }

    // --- GLOBAL DDD ERROR HANDLING ---
    if (result.error && result.error.data) {
        const responseData = result.error.data as ApiResponse<unknown>;
        const backendError = responseData.error;

        if (backendError) {
            switch (backendError.code) {
                case ErrorCode.HANDOFF_SESSION_EXPIRED:
                    window.location.href = `${APP_ROUTES.ONBOARDING.KYC}?session=expired`;
                    break;
                case ErrorCode.INTERNAL_SERVER_ERROR:
                    console.error('System error occurred. Please try again later.');
                    break;
                case ErrorCode.USER_SUSPENDED:
                    api.dispatch(logout());
                    window.location.href = `${APP_ROUTES.PUBLIC.LOGIN}?status=suspended`;
                    break;
                default:
                    break;
            }
        }
    }
    // --------------------------------------------------------------

    const isRefreshRequest = requestUrl === API_ENDPOINTS.AUTH.REFRESH;
    const isAuthRequest =
        requestUrl === API_ENDPOINTS.AUTH.LOGIN ||
        requestUrl === API_ENDPOINTS.AUTH.GOOGLE ||
        requestUrl === API_ENDPOINTS.AUTH.REGISTER ||
        requestUrl === API_ENDPOINTS.AUTH.VERIFY_OTP ||
        requestUrl === API_ENDPOINTS.AUTH.RESEND_OTP ||
        requestUrl === API_ENDPOINTS.AUTH.LOGOUT ||
        requestUrl === API_ENDPOINTS.AUTH.FORGOT_PASSWORD ||
        requestUrl === API_ENDPOINTS.AUTH.RESET_PASSWORD;

    const isPublicSupportAppealRequest = requestUrl.startsWith(API_ENDPOINTS.SUPPORT_APPEALS.BASE);

    if (
        result.error &&
        result.error.status === 401 &&
        !isRefreshRequest &&
        !isAuthRequest &&
        requestUrl !== API_ENDPOINTS.SETTINGS.PUBLIC &&
        !isPublicSupportAppealRequest
    ) {
        const currentToken = (api.getState() as RootState).auth.accessToken;
        if (accessToken && !currentToken) return result;
        const outcome =
            currentToken && currentToken !== accessToken
                ? 'refreshed'
                : await refreshAuthSession(api.dispatch, api.getState);
        if (outcome === 'refreshed') {
            result = await baseQuery(args, api, extraOptions);
            const retriedMaintenance = extractMaintenanceError(result.error);
            if (retriedMaintenance.isMaintenance) {
                api.dispatch(setRuntimeMaintenanceActive(retriedMaintenance.message));
            }
        } else if (outcome === 'invalid-session' && (api.getState() as RootState).auth.accessToken === accessToken) {
            api.dispatch(logout());
            resetAllApiCaches(api.dispatch);
            if (window.location.pathname !== APP_ROUTES.PUBLIC.LOGIN) {
                window.location.href = APP_ROUTES.PUBLIC.LOGIN;
            }
        }
    }

    return result;
};

export const rootApi = createApi({
    reducerPath: 'api',
    baseQuery: baseQueryWithReauth,
    tagTypes: [
        'User',
        'Profile',
        'Sessions',
        'BlockedUsers',
        'Support',
        'Chat',
        'Lumen',
        'AdminLumen',
        'KnowledgeChatThreads',
    ],
    endpoints: () => ({}),
});
