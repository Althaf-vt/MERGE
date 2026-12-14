import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppSelector } from '../../../app/hooks';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { getErrorMessage } from '../../../shared/utils/error.util';
import {
    useAcceptMessageRequestMutation,
    useBlockParticipantMutation,
    useConsumeViewOnceImageMutation,
    useDeclineMessageRequestMutation,
    useGetConversationMessagesQuery,
    useGetConversationsQuery,
    useHideConversationMutation,
    useMarkConversationReadMutation,
    useMuteConversationMutation,
    useSendChatImageMutation,
    useUnhideConversationMutation,
    useUnmuteConversationMutation,
} from '../api/chat.api';
import { ChatInboxList } from '../components/chat-inbox-list.component';
import { ChatMessageComposer } from '../components/chat-message-composer.component';
import { ChatMessageList } from '../components/chat-message-list.component';
import { ChatThreadHeader } from '../components/chat-thread-header.component';
import { ChatViewOnceModal } from '../components/chat-view-once-modal.component';
import { CHAT_POLICY } from '../constants/chat.constants';
import { useChatSocket } from '../hooks/use-chat-socket.hook';
import type { ChatInboxTab, ChatMediaPresignResponseDto, ChatMessageResponseDto } from '../types/chat.types';
import styles from './chat-inbox.module.css';

export const ChatInboxPage = () => {
    const { conversationId } = useParams<{ conversationId?: string }>();
    const navigate = useNavigate();
    const currentUserId = useAppSelector((state) => state.auth.user?.id ?? '');

    const [activeTab, setActiveTab] = useState<ChatInboxTab>('ACTIVE');
    const [actionError, setActionError] = useState<string | null>(null);
    const [viewOnceOpen, setViewOnceOpen] = useState(false);
    const [viewOnceMedia, setViewOnceMedia] = useState<ChatMediaPresignResponseDto | null>(null);
    const [viewOnceError, setViewOnceError] = useState<string | null>(null);

    const { isConnected, sendMessage, markRead } = useChatSocket({
        onSocketError: (payload) => setActionError(payload.message),
    });

    const {
        data: conversationsResponse,
        isLoading: isConversationsLoading,
        error: conversationsError,
        refetch: refetchConversations,
    } = useGetConversationsQuery({
        tab: activeTab,
        page: CHAT_POLICY.DEFAULT_PAGE,
        limit: CHAT_POLICY.DEFAULT_CONVERSATIONS_LIMIT,
    });

    const conversations = useMemo(() => conversationsResponse?.data?.items ?? [], [conversationsResponse]);

    const selectedConversation = useMemo(
        () => conversations.find((item) => item.id === conversationId) ?? null,
        [conversations, conversationId],
    );

    const {
        data: messagesResponse,
        isLoading: isMessagesLoading,
        error: messagesError,
        refetch: refetchMessages,
    } = useGetConversationMessagesQuery(
        {
            conversationId: conversationId ?? '',
            page: CHAT_POLICY.DEFAULT_PAGE,
            limit: CHAT_POLICY.DEFAULT_MESSAGES_LIMIT,
        },
        { skip: !conversationId },
    );

    const [markConversationRead] = useMarkConversationReadMutation();
    const [sendChatImage, { isLoading: isUploadingImage }] = useSendChatImageMutation();
    const [consumeViewOnceImage, { isLoading: isConsumingViewOnce }] = useConsumeViewOnceImageMutation();
    const [acceptMessageRequest, { isLoading: isAccepting }] = useAcceptMessageRequestMutation();
    const [declineMessageRequest, { isLoading: isDeclining }] = useDeclineMessageRequestMutation();
    const [muteConversation, { isLoading: isMuting }] = useMuteConversationMutation();
    const [unmuteConversation, { isLoading: isUnmuting }] = useUnmuteConversationMutation();
    const [hideConversation, { isLoading: isHiding }] = useHideConversationMutation();
    const [unhideConversation, { isLoading: isUnhiding }] = useUnhideConversationMutation();
    const [blockParticipant, { isLoading: isBlocking }] = useBlockParticipantMutation();

    const isMutatingConversation = isMuting || isUnmuting || isHiding || isUnhiding || isBlocking;
    const isRequestActionPending = isAccepting || isDeclining;

    useEffect(() => {
        if (!selectedConversation || selectedConversation.unreadCount <= 0) {
            return;
        }
        if (isConnected) {
            void markRead({ conversationId: selectedConversation.id });
        } else {
            void markConversationRead(selectedConversation.id);
        }
    }, [selectedConversation, isConnected, markRead, markConversationRead]);

    const handleSelectConversation = (id: string) => {
        setActionError(null);
        navigate(APP_ROUTES.APP.MESSAGE_THREAD(id));
    };

    const handleTabChange = (tab: ChatInboxTab) => {
        setActionError(null);
        setActiveTab(tab);
    };

    const handleSendText = async (body: string): Promise<boolean> => {
        if (!conversationId) return false;
        setActionError(null);
        const ack = await sendMessage({
            conversationId,
            body,
            clientMessageId: crypto.randomUUID(),
        });
        if (!ack.ok) {
            setActionError(ack.error || 'Failed to send message.');
            return false;
        }
        return true;
    };

    const handleSendImage = async (file: File, isViewOnce: boolean, caption?: string): Promise<boolean> => {
        if (!conversationId) return false;
        setActionError(null);
        try {
            await sendChatImage({
                conversationId,
                file,
                isViewOnce,
                caption,
                clientMessageId: crypto.randomUUID(),
            }).unwrap();
            return true;
        } catch (err: unknown) {
            setActionError(getErrorMessage(err, 'Failed to send image.'));
            return false;
        }
    };

    const handleOpenViewOnce = async (message: ChatMessageResponseDto) => {
        setViewOnceOpen(true);
        setViewOnceMedia(null);
        setViewOnceError(null);
        try {
            const response = await consumeViewOnceImage({
                conversationId: message.conversationId,
                messageId: message.id,
            }).unwrap();
            if (response.data) {
                setViewOnceMedia(response.data);
            }
        } catch (err: unknown) {
            setViewOnceError(getErrorMessage(err, 'Unable to open view-once photo.'));
        }
    };

    const handleCloseViewOnce = () => {
        setViewOnceOpen(false);
        setViewOnceMedia(null);
        setViewOnceError(null);
    };

    const handleToggleMute = async () => {
        if (!selectedConversation) return;
        setActionError(null);
        try {
            if (selectedConversation.isMuted) {
                await unmuteConversation(selectedConversation.id).unwrap();
            } else {
                await muteConversation(selectedConversation.id).unwrap();
            }
        } catch (err: unknown) {
            setActionError(getErrorMessage(err, 'Failed to update mute setting.'));
        }
    };

    const handleToggleHide = async () => {
        if (!selectedConversation) return;
        setActionError(null);
        try {
            if (selectedConversation.isHidden) {
                await unhideConversation(selectedConversation.id).unwrap();
            } else {
                await hideConversation(selectedConversation.id).unwrap();
            }
        } catch (err: unknown) {
            setActionError(getErrorMessage(err, 'Failed to update visibility.'));
        }
    };

    const handleBlockUser = async () => {
        if (!selectedConversation) return;
        setActionError(null);
        try {
            await blockParticipant({ conversationId: selectedConversation.id }).unwrap();
        } catch (err: unknown) {
            setActionError(getErrorMessage(err, 'Failed to block user.'));
        }
    };

    const handleAcceptRequest = async () => {
        if (!selectedConversation) return;
        setActionError(null);
        try {
            await acceptMessageRequest(selectedConversation.id).unwrap();
            setActiveTab('ACTIVE');
        } catch (err: unknown) {
            setActionError(getErrorMessage(err, 'Failed to accept message request.'));
        }
    };

    const handleDeclineRequest = async () => {
        if (!selectedConversation) return;
        setActionError(null);
        try {
            await declineMessageRequest(selectedConversation.id).unwrap();
            navigate(APP_ROUTES.APP.MESSAGES);
        } catch (err: unknown) {
            setActionError(getErrorMessage(err, 'Failed to decline message request.'));
        }
    };

    return (
        <div className={styles.pageWrapper}>
            <div className={`${styles.shell} ${selectedConversation ? styles.hasSelection : ''}`}>
                <div className={styles.sidebarPane}>
                    <ChatInboxList
                        conversations={conversations}
                        activeTab={activeTab}
                        selectedConversationId={conversationId ?? null}
                        isLoading={isConversationsLoading}
                        errorMessage={
                            conversationsError
                                ? getErrorMessage(conversationsError, 'Failed to load conversations.')
                                : null
                        }
                        onTabChange={handleTabChange}
                        onSelectConversation={handleSelectConversation}
                        onRetry={() => void refetchConversations()}
                    />
                </div>

                <section className={styles.threadPane} aria-label="Conversation thread">
                    {actionError && (
                        <div className={styles.actionErrorBanner} role="alert">
                            <span>{actionError}</span>
                            <button
                                type="button"
                                className={styles.dismissErrorButton}
                                onClick={() => setActionError(null)}
                            >
                                Dismiss
                            </button>
                        </div>
                    )}

                    {selectedConversation ? (
                        <>
                            <ChatThreadHeader
                                conversation={selectedConversation}
                                isMutating={isMutatingConversation}
                                onToggleMute={() => void handleToggleMute()}
                                onToggleHide={() => void handleToggleHide()}
                                onBlockUser={() => void handleBlockUser()}
                                onBackToInbox={() => navigate(APP_ROUTES.APP.MESSAGES)}
                            />
                            <ChatMessageList
                                conversation={selectedConversation}
                                messages={messagesResponse?.data?.items ?? []}
                                currentUserId={currentUserId}
                                isLoading={isMessagesLoading}
                                errorMessage={
                                    messagesError ? getErrorMessage(messagesError, 'Failed to load messages.') : null
                                }
                                isRequestActionPending={isRequestActionPending}
                                onRetry={() => void refetchMessages()}
                                onAcceptRequest={() => void handleAcceptRequest()}
                                onDeclineRequest={() => void handleDeclineRequest()}
                                onOpenViewOnce={(msg) => void handleOpenViewOnce(msg)}
                            />
                            <ChatMessageComposer
                                conversation={selectedConversation}
                                currentUserId={currentUserId}
                                isSending={isUploadingImage}
                                onSendText={handleSendText}
                                onSendImage={handleSendImage}
                            />
                        </>
                    ) : (
                        <div className={styles.emptyThread}>
                            <h2 className={styles.emptyTitle}>Select a conversation</h2>
                            <p className={styles.emptySubtitle}>
                                Choose a thread from your inbox to read messages or start chatting.
                            </p>
                        </div>
                    )}
                </section>
            </div>

            <ChatViewOnceModal
                isOpen={viewOnceOpen}
                media={viewOnceMedia}
                isLoading={isConsumingViewOnce}
                errorMessage={viewOnceError}
                onClose={handleCloseViewOnce}
            />
        </div>
    );
};
