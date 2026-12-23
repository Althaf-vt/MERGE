import { rootApi } from '../../../shared/api/base-api';
import { API_ENDPOINTS } from '../../../shared/constants/api-endpoints.constant';
import type { ApiResponse } from '../../../shared/types/api-response.types';
import type {
    AskKnowledgeQuestionPayload,
    KnowledgeAskResponseDto,
    KnowledgeChatThreadDetailDto,
    KnowledgeChatThreadSummaryDto,
    RenameKnowledgeChatThreadPayload,
} from '../../../shared/types/knowledge-chat.types';

export const knowledgeChatApi = rootApi.injectEndpoints({
    endpoints: (builder) => ({
        askKnowledgeQuestion: builder.mutation<ApiResponse<KnowledgeAskResponseDto>, AskKnowledgeQuestionPayload>({
            query: (body) => ({
                url: API_ENDPOINTS.KNOWLEDGE_CHAT.ASK,
                method: 'POST',
                body,
            }),
            invalidatesTags: (result) =>
                result?.data?.threadId
                    ? [
                          { type: 'KnowledgeChatThreads', id: 'LIST' },
                          { type: 'KnowledgeChatThreads', id: result.data.threadId },
                      ]
                    : [],
        }),

        getKnowledgeChatThreads: builder.query<ApiResponse<readonly KnowledgeChatThreadSummaryDto[]>, void>({
            query: () => ({
                url: API_ENDPOINTS.KNOWLEDGE_CHAT.THREADS,
                method: 'GET',
            }),
            providesTags: [{ type: 'KnowledgeChatThreads', id: 'LIST' }],
        }),

        getKnowledgeChatThreadById: builder.query<ApiResponse<KnowledgeChatThreadDetailDto>, string>({
            query: (threadId) => ({
                url: API_ENDPOINTS.KNOWLEDGE_CHAT.THREAD_BY_ID(threadId),
                method: 'GET',
            }),
            providesTags: (_result, _error, threadId) => [{ type: 'KnowledgeChatThreads', id: threadId }],
        }),

        renameKnowledgeChatThread: builder.mutation<
            ApiResponse<KnowledgeChatThreadSummaryDto>,
            RenameKnowledgeChatThreadPayload
        >({
            query: ({ threadId, title }) => ({
                url: API_ENDPOINTS.KNOWLEDGE_CHAT.THREAD_BY_ID(threadId),
                method: 'PATCH',
                body: { title },
            }),
            invalidatesTags: (_result, _error, { threadId }) => [
                { type: 'KnowledgeChatThreads', id: 'LIST' },
                { type: 'KnowledgeChatThreads', id: threadId },
            ],
        }),

        deleteKnowledgeChatThread: builder.mutation<ApiResponse<null>, string>({
            query: (threadId) => ({
                url: API_ENDPOINTS.KNOWLEDGE_CHAT.THREAD_BY_ID(threadId),
                method: 'DELETE',
            }),
            invalidatesTags: (_result, _error, threadId) => [
                { type: 'KnowledgeChatThreads', id: 'LIST' },
                { type: 'KnowledgeChatThreads', id: threadId },
            ],
        }),
    }),
});

export const {
    useAskKnowledgeQuestionMutation,
    useGetKnowledgeChatThreadsQuery,
    useGetKnowledgeChatThreadByIdQuery,
    useLazyGetKnowledgeChatThreadByIdQuery,
    useRenameKnowledgeChatThreadMutation,
    useDeleteKnowledgeChatThreadMutation,
} = knowledgeChatApi;
