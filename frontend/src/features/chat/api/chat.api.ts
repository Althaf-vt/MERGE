import { rootApi } from '../../../shared/api/base-api';
import { API_ENDPOINTS } from '../../../shared/constants/api-endpoints.constant';
import type { ApiResponse } from '../../../shared/types/api-response.types';
import { CHAT_TRANSPORT } from '../constants/chat.constants';
import type {
    BlockChatParticipantRequest,
    ChatConversationPreviewDto,
    ChatMediaPresignResponseDto,
    ChatMessageIdentifierParams,
    ChatMessageResponseDto,
    ChatUnreadCountDto,
    EnsureDirectConversationRequest,
    GetConversationMessagesQueryParams,
    GetConversationsQueryParams,
    IceServerDto,
    PaginatedChatConversationsDto,
    PaginatedChatMessagesDto,
    SendChatImagePayload,
} from '../types/chat.types';

const buildChatImageFormData = (payload: SendChatImagePayload): FormData => {
    const formData = new FormData();
    formData.append(CHAT_TRANSPORT.IMAGE_UPLOAD_FIELD, payload.file);

    if (payload.isViewOnce !== undefined) {
        formData.append('isViewOnce', String(payload.isViewOnce));
    }
    if (payload.caption) {
        formData.append('caption', payload.caption);
    }
    if (payload.clientMessageId) {
        formData.append('clientMessageId', payload.clientMessageId);
    }

    return formData;
};

export const chatApi = rootApi.injectEndpoints({
    endpoints: (builder) => ({
        getConversations: builder.query<ApiResponse<PaginatedChatConversationsDto>, GetConversationsQueryParams | void>(
            {
                query: (query) => ({
                    url: API_ENDPOINTS.CHAT.CONVERSATIONS,
                    method: 'GET',
                    params: query ?? undefined,
                }),
                providesTags: (_result, _error, query) => [
                    { type: 'Chat', id: 'LIST' },
                    { type: 'Chat', id: `LIST_${query?.tab ?? 'ACTIVE'}` },
                ],
            },
        ),

        ensureDirectConversation: builder.mutation<
            ApiResponse<ChatConversationPreviewDto>,
            EnsureDirectConversationRequest
        >({
            query: (body) => ({
                url: API_ENDPOINTS.CHAT.DIRECT_CONVERSATION,
                method: 'POST',
                body,
            }),
            invalidatesTags: [
                { type: 'Chat', id: 'LIST' },
                { type: 'Chat', id: 'LIST_ACTIVE' },
            ],
        }),

        getConversationMessages: builder.query<
            ApiResponse<PaginatedChatMessagesDto>,
            GetConversationMessagesQueryParams
        >({
            query: ({ conversationId, page, limit }) => ({
                url: API_ENDPOINTS.CHAT.CONVERSATION_MESSAGES(conversationId),
                method: 'GET',
                params: { page, limit },
            }),
            providesTags: (_result, _error, { conversationId }) => [{ type: 'Chat', id: `MESSAGES_${conversationId}` }],
        }),

        markConversationRead: builder.mutation<ApiResponse<undefined>, string>({
            query: (conversationId) => ({
                url: API_ENDPOINTS.CHAT.CONVERSATION_READ(conversationId),
                method: 'PATCH',
            }),
            invalidatesTags: (_result, _error, conversationId) => [
                { type: 'Chat', id: 'LIST' },
                { type: 'Chat', id: 'UNREAD_COUNT' },
                { type: 'Chat', id: `MESSAGES_${conversationId}` },
            ],
        }),

        getUnreadCount: builder.query<ApiResponse<ChatUnreadCountDto>, void>({
            query: () => ({
                url: API_ENDPOINTS.CHAT.UNREAD_COUNT,
                method: 'GET',
            }),
            providesTags: [{ type: 'Chat', id: 'UNREAD_COUNT' }],
        }),

        sendChatImage: builder.mutation<ApiResponse<ChatMessageResponseDto>, SendChatImagePayload>({
            query: (payload) => ({
                url: API_ENDPOINTS.CHAT.CONVERSATION_IMAGES(payload.conversationId),
                method: 'POST',
                body: buildChatImageFormData(payload),
            }),
            invalidatesTags: (_result, _error, { conversationId }) => [
                { type: 'Chat', id: `MESSAGES_${conversationId}` },
                { type: 'Chat', id: 'LIST' },
            ],
        }),

        getMessageMediaUrl: builder.query<ApiResponse<ChatMediaPresignResponseDto>, ChatMessageIdentifierParams>({
            query: ({ conversationId, messageId }) => ({
                url: API_ENDPOINTS.CHAT.MESSAGE_MEDIA_PRESIGN(conversationId, messageId),
                method: 'GET',
            }),
        }),

        consumeViewOnceImage: builder.mutation<ApiResponse<ChatMediaPresignResponseDto>, ChatMessageIdentifierParams>({
            query: ({ conversationId, messageId }) => ({
                url: API_ENDPOINTS.CHAT.MESSAGE_VIEW_ONCE_CONSUME(conversationId, messageId),
                method: 'POST',
            }),
            invalidatesTags: (_result, _error, { conversationId }) => [
                { type: 'Chat', id: `MESSAGES_${conversationId}` },
                { type: 'Chat', id: 'LIST' },
            ],
        }),

        acceptMessageRequest: builder.mutation<ApiResponse<ChatConversationPreviewDto>, string>({
            query: (conversationId) => ({
                url: API_ENDPOINTS.CHAT.REQUEST_ACCEPT(conversationId),
                method: 'POST',
            }),
            invalidatesTags: [
                { type: 'Chat', id: 'LIST' },
                { type: 'Chat', id: 'LIST_ACTIVE' },
                { type: 'Chat', id: 'LIST_REQUESTS' },
                { type: 'Chat', id: 'UNREAD_COUNT' },
            ],
        }),

        declineMessageRequest: builder.mutation<ApiResponse<undefined>, string>({
            query: (conversationId) => ({
                url: API_ENDPOINTS.CHAT.REQUEST_DECLINE(conversationId),
                method: 'POST',
            }),
            invalidatesTags: [
                { type: 'Chat', id: 'LIST' },
                { type: 'Chat', id: 'LIST_REQUESTS' },
                { type: 'Chat', id: 'LIST_HIDDEN' },
                { type: 'Chat', id: 'UNREAD_COUNT' },
            ],
        }),

        hideConversation: builder.mutation<ApiResponse<ChatConversationPreviewDto>, string>({
            query: (conversationId) => ({
                url: API_ENDPOINTS.CHAT.CONVERSATION_HIDE(conversationId),
                method: 'PATCH',
            }),
            invalidatesTags: [
                { type: 'Chat', id: 'LIST' },
                { type: 'Chat', id: 'LIST_ACTIVE' },
                { type: 'Chat', id: 'LIST_HIDDEN' },
            ],
        }),

        unhideConversation: builder.mutation<ApiResponse<ChatConversationPreviewDto>, string>({
            query: (conversationId) => ({
                url: API_ENDPOINTS.CHAT.CONVERSATION_UNHIDE(conversationId),
                method: 'PATCH',
            }),
            invalidatesTags: [
                { type: 'Chat', id: 'LIST' },
                { type: 'Chat', id: 'LIST_ACTIVE' },
                { type: 'Chat', id: 'LIST_HIDDEN' },
            ],
        }),

        muteConversation: builder.mutation<ApiResponse<ChatConversationPreviewDto>, string>({
            query: (conversationId) => ({
                url: API_ENDPOINTS.CHAT.CONVERSATION_MUTE(conversationId),
                method: 'PATCH',
            }),
            invalidatesTags: [{ type: 'Chat', id: 'LIST' }],
        }),

        unmuteConversation: builder.mutation<ApiResponse<ChatConversationPreviewDto>, string>({
            query: (conversationId) => ({
                url: API_ENDPOINTS.CHAT.CONVERSATION_UNMUTE(conversationId),
                method: 'PATCH',
            }),
            invalidatesTags: [{ type: 'Chat', id: 'LIST' }],
        }),

        blockParticipant: builder.mutation<ApiResponse<undefined>, BlockChatParticipantRequest>({
            query: ({ conversationId, reason }) => ({
                url: API_ENDPOINTS.CHAT.CONVERSATION_BLOCK(conversationId),
                method: 'POST',
                body: reason ? { reason } : {},
            }),
            invalidatesTags: [
                { type: 'Chat', id: 'LIST' },
                { type: 'Chat', id: 'LIST_ACTIVE' },
                { type: 'Chat', id: 'LIST_HIDDEN' },
                { type: 'Chat', id: 'UNREAD_COUNT' },
                'BlockedUsers',
            ],
        }),

        getIceServers: builder.query<ApiResponse<IceServerDto[]>, void>({
            query: () => ({
                url: API_ENDPOINTS.CHAT.ICE_SERVERS,
                method: 'GET',
            }),
        }),
    }),
    overrideExisting: false,
});

export const {
    useGetConversationsQuery,
    useEnsureDirectConversationMutation,
    useGetConversationMessagesQuery,
    useMarkConversationReadMutation,
    useGetUnreadCountQuery,
    useSendChatImageMutation,
    useGetMessageMediaUrlQuery,
    useLazyGetMessageMediaUrlQuery,
    useConsumeViewOnceImageMutation,
    useAcceptMessageRequestMutation,
    useDeclineMessageRequestMutation,
    useHideConversationMutation,
    useUnhideConversationMutation,
    useMuteConversationMutation,
    useUnmuteConversationMutation,
    useBlockParticipantMutation,
    useGetIceServersQuery,
    useLazyGetIceServersQuery,
} = chatApi;
