import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { io, type Socket } from 'socket.io-client';
import type { AppDispatch, RootState } from '../../../app/store';
import { chatApi } from '../api/chat.api';
import { CHAT_POLICY, CHAT_SOCKET_EVENTS, CHAT_TRANSPORT } from '../constants/chat.constants';
import type {
    AckMessagesDeliveredSocketPayload,
    ChatConversationUpdatedPayload,
    ChatMessageResponseDto,
    ChatReceiptUpdatePayload,
    ChatSocketAck,
    ChatSocketErrorPayload,
    ChatUnreadUpdatePayload,
    ChatViewOnceConsumedPayload,
    MarkConversationReadSocketPayload,
    SendChatMessageSocketPayload,
} from '../types/chat.types';

const SOCKET_ACK_TIMEOUT_MS = 10_000;

const resolveSocketOrigin = (): string => {
    const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3110/api/v1';
    return baseUrl.replace(/\/api\/v1\/?$/, '');
};

export interface UseChatSocketOptions {
    onSocketError?: (payload: ChatSocketErrorPayload) => void;
}

export interface UseChatSocketResult {
    isConnected: boolean;
    sendMessage: (payload: SendChatMessageSocketPayload) => Promise<ChatSocketAck<ChatMessageResponseDto>>;
    ackDelivered: (payload: AckMessagesDeliveredSocketPayload) => Promise<ChatSocketAck>;
    markRead: (payload: MarkConversationReadSocketPayload) => Promise<ChatSocketAck>;
}

export const useChatSocket = (options: UseChatSocketOptions = {}): UseChatSocketResult => {
    const dispatch = useDispatch<AppDispatch>();
    const accessToken = useSelector((state: RootState) => state.auth.accessToken);
    const currentUserId = useSelector((state: RootState) => state.auth.user?.id);

    const [socketConnected, setSocketConnected] = useState(false);
    const socketRef = useRef<Socket | null>(null);
    const onSocketErrorRef = useRef(options.onSocketError);
    const currentUserIdRef = useRef(currentUserId);

    useEffect(() => {
        onSocketErrorRef.current = options.onSocketError;
    }, [options.onSocketError]);

    useEffect(() => {
        currentUserIdRef.current = currentUserId;
    }, [currentUserId]);

    const emitWithAck = useCallback(
        <TPayload, TResult = undefined>(event: string, payload: TPayload): Promise<ChatSocketAck<TResult>> => {
            const socket = socketRef.current;
            if (!socket || !socket.connected) {
                return Promise.resolve({ ok: false, error: 'Chat connection is not active.' });
            }

            return new Promise((resolve) => {
                socket
                    .timeout(SOCKET_ACK_TIMEOUT_MS)
                    .emit(event, payload, (err: Error | null, ack?: ChatSocketAck<TResult>) => {
                        if (err) {
                            resolve({ ok: false, error: err.message || 'Socket request timed out.' });
                            return;
                        }
                        resolve(ack ?? { ok: false, error: 'Empty acknowledgment from server.' });
                    });
            });
        },
        [],
    );

    const ackDelivered = useCallback(
        (payload: AckMessagesDeliveredSocketPayload): Promise<ChatSocketAck> => {
            if (!payload.messageIds.length) {
                return Promise.resolve({ ok: true });
            }
            return emitWithAck<AckMessagesDeliveredSocketPayload>(CHAT_SOCKET_EVENTS.ACK_DELIVERED, payload);
        },
        [emitWithAck],
    );

    const markRead = useCallback(
        async (payload: MarkConversationReadSocketPayload): Promise<ChatSocketAck> => {
            const ack = await emitWithAck<MarkConversationReadSocketPayload>(CHAT_SOCKET_EVENTS.MARK_READ, payload);
            if (ack.ok) {
                dispatch(
                    chatApi.util.invalidateTags([
                        { type: 'Chat', id: 'LIST' },
                        { type: 'Chat', id: 'UNREAD_COUNT' },
                        { type: 'Chat', id: `MESSAGES_${payload.conversationId}` },
                    ]),
                );
            }
            return ack;
        },
        [dispatch, emitWithAck],
    );

    const sendMessage = useCallback(
        async (payload: SendChatMessageSocketPayload): Promise<ChatSocketAck<ChatMessageResponseDto>> => {
            const ack = await emitWithAck<SendChatMessageSocketPayload, ChatMessageResponseDto>(
                CHAT_SOCKET_EVENTS.SEND_MESSAGE,
                payload,
            );
            if (ack.ok) {
                if (ack.data) {
                    const sentMessage = ack.data;
                    dispatch(
                        chatApi.util.updateQueryData(
                            'getConversationMessages',
                            {
                                conversationId: payload.conversationId,
                                page: CHAT_POLICY.DEFAULT_PAGE,
                                limit: CHAT_POLICY.DEFAULT_MESSAGES_LIMIT,
                            },
                            (draft) => {
                                if (!draft.data?.items) return;
                                if (!draft.data.items.some((item) => item.id === sentMessage.id)) {
                                    draft.data.items.push(sentMessage);
                                }
                            },
                        ),
                    );
                }
                dispatch(
                    chatApi.util.invalidateTags([
                        { type: 'Chat', id: 'LIST' },
                        { type: 'Chat', id: `MESSAGES_${payload.conversationId}` },
                    ]),
                );
            }
            return ack;
        },
        [dispatch, emitWithAck],
    );

    useEffect(() => {
        if (!accessToken) {
            return;
        }

        const socket = io(`${resolveSocketOrigin()}${CHAT_TRANSPORT.SOCKET_NAMESPACE}`, {
            withCredentials: true,
            auth: { token: accessToken },
        });
        socketRef.current = socket;

        socket.on('connect', () => {
            setSocketConnected(true);
        });

        socket.on('disconnect', () => {
            setSocketConnected(false);
        });

        socket.on(CHAT_SOCKET_EVENTS.ERROR, (payload: ChatSocketErrorPayload) => {
            onSocketErrorRef.current?.(payload);
        });

        socket.on(CHAT_SOCKET_EVENTS.NEW_MESSAGE, (message: ChatMessageResponseDto) => {
            if (currentUserIdRef.current && message.senderId !== currentUserIdRef.current) {
                void emitWithAck<AckMessagesDeliveredSocketPayload>(CHAT_SOCKET_EVENTS.ACK_DELIVERED, {
                    messageIds: [message.id],
                });
            }

            dispatch(
                chatApi.util.updateQueryData(
                    'getConversationMessages',
                    {
                        conversationId: message.conversationId,
                        page: CHAT_POLICY.DEFAULT_PAGE,
                        limit: CHAT_POLICY.DEFAULT_MESSAGES_LIMIT,
                    },
                    (draft) => {
                        if (!draft.data?.items) return;
                        if (!draft.data.items.some((item) => item.id === message.id)) {
                            draft.data.items.push(message);
                        }
                    },
                ),
            );

            dispatch(
                chatApi.util.invalidateTags([
                    { type: 'Chat', id: 'LIST' },
                    { type: 'Chat', id: 'LIST_ACTIVE' },
                    { type: 'Chat', id: 'LIST_REQUESTS' },
                    { type: 'Chat', id: 'UNREAD_COUNT' },
                    { type: 'Chat', id: `MESSAGES_${message.conversationId}` },
                ]),
            );
        });

        socket.on(CHAT_SOCKET_EVENTS.RECEIPT_UPDATE, (payload: ChatReceiptUpdatePayload) => {
            dispatch(
                chatApi.util.updateQueryData(
                    'getConversationMessages',
                    {
                        conversationId: payload.conversationId,
                        page: CHAT_POLICY.DEFAULT_PAGE,
                        limit: CHAT_POLICY.DEFAULT_MESSAGES_LIMIT,
                    },
                    (draft) => {
                        if (!draft.data?.items) return;
                        const updatedSet = new Set(payload.messageIds);
                        for (const msg of draft.data.items) {
                            if (updatedSet.has(msg.id)) {
                                msg.deliveryStatus = payload.deliveryStatus;
                            }
                        }
                    },
                ),
            );
            dispatch(
                chatApi.util.invalidateTags([
                    { type: 'Chat', id: 'LIST' },
                    { type: 'Chat', id: `MESSAGES_${payload.conversationId}` },
                ]),
            );
        });

        socket.on(CHAT_SOCKET_EVENTS.UNREAD_UPDATE, (payload: ChatUnreadUpdatePayload) => {
            dispatch(
                chatApi.util.updateQueryData('getUnreadCount', undefined, (draft) => {
                    if (draft.data) {
                        draft.data.totalUnreadCount = payload.totalUnreadCount;
                    }
                }),
            );
            dispatch(chatApi.util.invalidateTags([{ type: 'Chat', id: 'UNREAD_COUNT' }]));
        });

        socket.on(CHAT_SOCKET_EVENTS.CONVERSATION_UPDATED, (payload: ChatConversationUpdatedPayload) => {
            dispatch(
                chatApi.util.invalidateTags([
                    { type: 'Chat', id: 'LIST' },
                    { type: 'Chat', id: 'LIST_ACTIVE' },
                    { type: 'Chat', id: 'LIST_REQUESTS' },
                    { type: 'Chat', id: 'LIST_HIDDEN' },
                    { type: 'Chat', id: `MESSAGES_${payload.conversationId}` },
                ]),
            );
        });

        socket.on(CHAT_SOCKET_EVENTS.VIEW_ONCE_CONSUMED, (payload: ChatViewOnceConsumedPayload) => {
            dispatch(
                chatApi.util.updateQueryData(
                    'getConversationMessages',
                    {
                        conversationId: payload.conversationId,
                        page: CHAT_POLICY.DEFAULT_PAGE,
                        limit: CHAT_POLICY.DEFAULT_MESSAGES_LIMIT,
                    },
                    (draft) => {
                        const target = draft.data?.items.find((msg) => msg.id === payload.messageId);
                        if (target) {
                            target.viewOnceConsumedAt = payload.consumedAt;
                            target.mediaUrl = null;
                        }
                    },
                ),
            );
            dispatch(
                chatApi.util.invalidateTags([
                    { type: 'Chat', id: 'LIST' },
                    { type: 'Chat', id: `MESSAGES_${payload.conversationId}` },
                ]),
            );
        });

        return () => {
            socket.removeAllListeners();
            socket.disconnect();
            socketRef.current = null;
            setSocketConnected(false);
        };
    }, [accessToken, dispatch, emitWithAck]);

    return {
        isConnected: Boolean(accessToken) && socketConnected,
        sendMessage,
        ackDelivered,
        markRead,
    };
};
