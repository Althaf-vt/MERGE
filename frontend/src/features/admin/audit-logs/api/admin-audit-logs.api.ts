import { adminRootApi } from '../../auth/api/admin-base-api';
import { API_ENDPOINTS } from '../../../../shared/constants/api-endpoints.constant';
import type { ApiResponse } from '../../../../shared/types/api-response.types';
import { ADMIN_AUDIT_LOG_CACHE_SECONDS } from '../constants/admin-audit-log.constants';
import type { AdminAuditLogItemDto, GetAdminAuditLogsQuery } from '../types/admin-audit-log.types';

function normalizeOptionalString(value?: string): string | undefined {
    if (typeof value !== 'string') {
        return undefined;
    }
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
}

export function buildAdminAuditLogsQueryParams(
    query?: GetAdminAuditLogsQuery | void,
): GetAdminAuditLogsQuery | undefined {
    if (!query) {
        return undefined;
    }

    const params: GetAdminAuditLogsQuery = {};

    if (typeof query.page === 'number' && Number.isSafeInteger(query.page) && query.page >= 1) {
        params.page = query.page;
    }
    if (typeof query.limit === 'number' && Number.isSafeInteger(query.limit) && query.limit >= 1) {
        params.limit = query.limit;
    }

    const resourceType = normalizeOptionalString(query.resourceType);
    if (resourceType) {
        params.resourceType = resourceType;
    }

    const action = normalizeOptionalString(query.action);
    if (action) {
        params.action = action;
    }

    const resourceId = normalizeOptionalString(query.resourceId);
    if (resourceId) {
        params.resourceId = resourceId;
    }

    const adminId = normalizeOptionalString(query.adminId);
    if (adminId) {
        params.adminId = adminId;
    }

    const startDate = normalizeOptionalString(query.startDate);
    if (startDate) {
        params.startDate = startDate;
    }

    const endDate = normalizeOptionalString(query.endDate);
    if (endDate) {
        params.endDate = endDate;
    }

    return Object.keys(params).length > 0 ? params : undefined;
}

export const adminAuditLogsApi = adminRootApi.injectEndpoints({
    endpoints: (builder) => ({
        getAdminAuditLogs: builder.query<ApiResponse<AdminAuditLogItemDto[]>, GetAdminAuditLogsQuery | void>({
            query: (params) => ({
                url: API_ENDPOINTS.ADMIN.AUDIT_LOGS.BASE,
                method: 'GET',
                params: buildAdminAuditLogsQueryParams(params),
            }),
            keepUnusedDataFor: ADMIN_AUDIT_LOG_CACHE_SECONDS,
        }),
    }),
});

export const { useGetAdminAuditLogsQuery, useLazyGetAdminAuditLogsQuery } = adminAuditLogsApi;
