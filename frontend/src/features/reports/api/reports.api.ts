import { rootApi } from '../../../shared/api/base-api';
import { API_ENDPOINTS } from '../../../shared/constants/api-endpoints.constant';
import type { ApiResponse } from '../../../shared/types/api-response.types';
import { REPORT_POLICY } from '../constants/report.constants';
import type { CreateReportPayload, CreateReportResponseDto } from '../types/report.types';

const buildCreateReportFormData = (payload: CreateReportPayload): FormData => {
    const formData = new FormData();
    formData.append('reportedUserId', payload.reportedUserId);
    formData.append('source', payload.source);
    formData.append('reason', payload.reason);

    if (payload.sourceRefId) {
        formData.append('sourceRefId', payload.sourceRefId);
    }

    const trimmedDescription = payload.description?.trim();
    if (trimmedDescription) {
        formData.append('description', trimmedDescription);
    }

    if (payload.blockUser !== undefined) {
        formData.append('blockUser', String(payload.blockUser));
    }

    if (payload.evidenceFiles?.length) {
        for (const file of payload.evidenceFiles) {
            formData.append(REPORT_POLICY.EVIDENCE_UPLOAD_FIELD, file);
        }
    }

    return formData;
};

export const reportsApi = rootApi.injectEndpoints({
    endpoints: (builder) => ({
        createReport: builder.mutation<ApiResponse<CreateReportResponseDto>, CreateReportPayload>({
            query: (payload) => ({
                url: API_ENDPOINTS.REPORTS.BASE,
                method: 'POST',
                body: buildCreateReportFormData(payload),
            }),
            invalidatesTags: (result) => (result?.data?.blockedUser ? ['BlockedUsers', 'Chat'] : []),
        }),
    }),
});

export const { useCreateReportMutation } = reportsApi;
