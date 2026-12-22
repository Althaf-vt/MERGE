import { adminRootApi } from '../../auth/api/admin-base-api';
import { API_ENDPOINTS } from '../../../../shared/constants/api-endpoints.constant';
import type { ApiResponse } from '../../../../shared/types/api-response.types';
import type {
    AskKnowledgeQuestionPayload,
    KnowledgeAskResponseDto,
} from '../../../../shared/types/knowledge-chat.types';
import type {
    DeleteKnowledgeDocumentPayload,
    KnowledgeDocumentItemDto,
    KnowledgeDocumentOperationAcceptedDto,
    ReEmbedKnowledgeDocumentPayload,
    ReplaceKnowledgeDocumentPayload,
    UploadKnowledgeDocumentPayload,
} from '../types/knowledge-documents.types';

const buildUploadFormData = (payload: UploadKnowledgeDocumentPayload): FormData => {
    const formData = new FormData();
    formData.append('file', payload.file);
    formData.append('title', payload.title);
    formData.append('audience', payload.audience);
    formData.append('requiredAccessGroup', payload.requiredAccessGroup);
    if (payload.effectiveFrom) {
        formData.append('effectiveFrom', payload.effectiveFrom);
    }
    if (payload.effectiveUntil) {
        formData.append('effectiveUntil', payload.effectiveUntil);
    }
    if (payload.operationKey) {
        formData.append('operationKey', payload.operationKey);
    }
    return formData;
};

const buildReplaceFormData = (payload: ReplaceKnowledgeDocumentPayload): FormData => {
    const formData = new FormData();
    formData.append('file', payload.file);
    if (payload.operationKey) {
        formData.append('operationKey', payload.operationKey);
    }
    return formData;
};

export const adminKnowledgeDocumentsApi = adminRootApi.injectEndpoints({
    endpoints: (builder) => ({
        getKnowledgeDocuments: builder.query<ApiResponse<readonly KnowledgeDocumentItemDto[]>, void>({
            query: () => ({
                url: API_ENDPOINTS.ADMIN.KNOWLEDGE_DOCUMENTS.BASE,
                method: 'GET',
            }),
            providesTags: [{ type: 'AdminKnowledgeDocuments', id: 'LIST' }],
        }),

        uploadKnowledgeDocument: builder.mutation<
            ApiResponse<KnowledgeDocumentOperationAcceptedDto>,
            UploadKnowledgeDocumentPayload
        >({
            query: (payload) => ({
                url: API_ENDPOINTS.ADMIN.KNOWLEDGE_DOCUMENTS.BASE,
                method: 'POST',
                body: buildUploadFormData(payload),
            }),
            invalidatesTags: [{ type: 'AdminKnowledgeDocuments', id: 'LIST' }],
        }),

        replaceKnowledgeDocumentFile: builder.mutation<
            ApiResponse<KnowledgeDocumentOperationAcceptedDto>,
            ReplaceKnowledgeDocumentPayload
        >({
            query: (payload) => ({
                url: API_ENDPOINTS.ADMIN.KNOWLEDGE_DOCUMENTS.REPLACE_FILE(payload.documentId),
                method: 'PUT',
                body: buildReplaceFormData(payload),
            }),
            invalidatesTags: [{ type: 'AdminKnowledgeDocuments', id: 'LIST' }],
        }),

        deleteKnowledgeDocument: builder.mutation<
            ApiResponse<KnowledgeDocumentOperationAcceptedDto>,
            DeleteKnowledgeDocumentPayload
        >({
            query: ({ documentId, confirmTitle, operationKey }) => ({
                url: API_ENDPOINTS.ADMIN.KNOWLEDGE_DOCUMENTS.BY_ID(documentId),
                method: 'DELETE',
                body: { confirmTitle, operationKey },
            }),
            invalidatesTags: [{ type: 'AdminKnowledgeDocuments', id: 'LIST' }],
        }),

        reEmbedKnowledgeDocument: builder.mutation<
            ApiResponse<KnowledgeDocumentOperationAcceptedDto>,
            ReEmbedKnowledgeDocumentPayload
        >({
            query: ({ documentId, operationKey }) => ({
                url: API_ENDPOINTS.ADMIN.KNOWLEDGE_DOCUMENTS.RE_EMBED(documentId),
                method: 'POST',
                body: { operationKey },
            }),
            invalidatesTags: [{ type: 'AdminKnowledgeDocuments', id: 'LIST' }],
        }),

        askAdminKnowledgeQuestion: builder.mutation<
            ApiResponse<KnowledgeAskResponseDto>,
            AskKnowledgeQuestionPayload
        >({
            query: (body) => ({
                url: API_ENDPOINTS.ADMIN.KNOWLEDGE_CHAT.ASK,
                method: 'POST',
                body,
            }),
        }),
    }),
});

export const {
    useGetKnowledgeDocumentsQuery,
    useUploadKnowledgeDocumentMutation,
    useReplaceKnowledgeDocumentFileMutation,
    useDeleteKnowledgeDocumentMutation,
    useReEmbedKnowledgeDocumentMutation,
    useAskAdminKnowledgeQuestionMutation,
} = adminKnowledgeDocumentsApi;
