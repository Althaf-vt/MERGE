import { rootApi } from '../../../shared/api/base-api';
import { API_ENDPOINTS } from '../../../shared/constants/api-endpoints.constant';
import type { ApiResponse } from '../../../shared/types/api-response.types';
import type {
    AskKnowledgeQuestionPayload,
    KnowledgeAskResponseDto,
} from '../../../shared/types/knowledge-chat.types';

export const knowledgeChatApi = rootApi.injectEndpoints({
    endpoints: (builder) => ({
        askKnowledgeQuestion: builder.mutation<ApiResponse<KnowledgeAskResponseDto>, AskKnowledgeQuestionPayload>({
            query: (body) => ({
                url: API_ENDPOINTS.KNOWLEDGE_CHAT.ASK,
                method: 'POST',
                body,
            }),
        }),
    }),
});

export const { useAskKnowledgeQuestionMutation } = knowledgeChatApi;
