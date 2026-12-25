import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../../shared/components/motion';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { PageHeader } from '../../../shared/components/ui/page-header/page-header.component';
import { useUnblockUserMutation } from '../../profile/api/profile.api';
import { ReportUserModal } from '../../reports/components/report-user-modal.component';
import type { ReportSource } from '../../reports/types/report.types';
import {
    chatApi,
    useAcceptMessageRequestMutation,
    useBlockParticipantMutation,
    useConsumeViewOnceImageMutation,
    useDeclineMessageRequestMutation,
    useGetConversationMessagesQuery,
    useGetConversationsQuery,
    useGetIceServersQuery,
    useHideConversationMutation,
    useMarkConversationReadMutation,
    useMuteConversationMutation,
    useSendChatImageMutation,
    useUnhideConversationMutation,
    useUnmuteConversationMutation,
} from '../api/chat.api';
import { ChatActionConfirmModal, type ChatConfirmActionType } from '../components/chat-action-confirm-modal.component';
import { ChatCallModal } from '../components/chat-call-modal.component';
import { CloseIcon } from '../components/chat-icons.component';
import { ChatImageLightboxModal } from '../components/chat-image-lightbox-modal.component';
import { ChatInboxList } from '../components/chat-inbox-list.component';
import { ChatMessageComposer } from '../components/chat-message-composer.component';
import { ChatMessageList } from '../components/chat-message-list.component';
import { ChatThreadHeader } from '../components/chat-thread-header.component';
import { ChatViewOnceModal } from '../components/chat-view-once-modal.component';
import { CHAT_POLICY } from '../constants/chat.constants';
import { useChatSocket } from '../hooks/use-chat-socket.hook';
import { useWebRtcCall } from '../hooks/use-webrtc-call.hook';
import type {
    CallAcceptedPayload,
    CallEndedPayload,
    CallIceCandidatePayload,
    CallIncomingPayload,
    CallRingingPayload,
    CallSdpPayload,
    CallType,
    ChatConversationPreviewDto,
    ChatInboxTab,
    ChatMediaPresignResponseDto,
    ChatMessageResponseDto,
} from '../types/chat.types';
import styles from './chat-inbox.module.css';

interface PendingConfirmState {
    action: ChatConfirmActionType;
    conversation: ChatConversationPreviewDto;
}

interface LightboxState {
    imageUrl: string;
    caption?: string | null;
}

interface ReportModalState {
    reportedUserId: string;
    reportedUserName: string;
    source: ReportSource;
    sourceRefId?: string;
}

export const ChatInboxPage = () => {
    const { conversationId } = useParams<{ conversationId?: string }>();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const currentUserId = useAppSelector((state) => state.auth.user?.id ?? '');
    const shouldReduceMotion = useReducedMotion();

    const [activeTab, setActiveTab] = useState<ChatInboxTab>('ACTIVE');
    const [actionError, setActionError] = useState<string | null>(null);
    const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmState | null>(null);
    const [lightboxState, setLightboxState] = useState<LightboxState | null>(null);
    const [viewOnceOpen, setViewOnceOpen] = useState(false);
    const [viewOnceMedia, setViewOnceMedia] = useState<ChatMediaPresignResponseDto | null>(null);
    const [viewOnceError, setViewOnceError] = useState<string | null>(null);
    const [reportModal, setReportModal] = useState<ReportModalState | null>(null);

    const callSocketHandlersRef = useRef<{
        onCallRinging?: (payload: CallRingingPayload) => void;
        onCallIncoming?: (payload: CallIncomingPayload) => void;
        onCallAccepted?: (payload: CallAcceptedPayload) => void;
        onCallOffer?: (payload: CallSdpPayload) => void;
        onCallAnswer?: (payload: CallSdpPayload) => void;
        onCallIceCandidate?: (payload: CallIceCandidatePayload) => void;
        onCallEnded?: (payload: CallEndedPayload) => void;
    }>({});

    const {
        isConnected,
        sendMessage,
        markRead,
        initiateCall,
        acceptCall,
        declineCall,
        endCall,
        sendCallOffer,
        sendCallAnswer,
        sendCallIceCandidate,
    } = useChatSocket({
        onSocketError: (payload) => setActionError(payload.message),
        onCallRinging: (payload) => callSocketHandlersRef.current.onCallRinging?.(payload),
        onCallIncoming: (payload) => callSocketHandlersRef.current.onCallIncoming?.(payload),
        onCallAccepted: (payload) => callSocketHandlersRef.current.onCallAccepted?.(payload),
        onCallOffer: (payload) => callSocketHandlersRef.current.onCallOffer?.(payload),
        onCallAnswer: (payload) => callSocketHandlersRef.current.onCallAnswer?.(payload),
        onCallIceCandidate: (payload) => callSocketHandlersRef.current.onCallIceCandidate?.(payload),
        onCallEnded: (payload) => callSocketHandlersRef.current.onCallEnded?.(payload),
    });

    const { data: iceServersResponse } = useGetIceServersQuery(undefined, {
        skip: !currentUserId,
    });

    const {
        callState,
        startCall,
        acceptIncomingCall,
        declineIncomingCall,
        hangupCall,
        toggleMute,
        toggleCamera,
        dismissEndedCall,
        handleCallRinging,
        handleCallIncoming,
        handleCallAccepted,
        handleCallOffer,
        handleCallAnswer,
        handleCallIceCandidate,
        handleCallEnded,
    } = useWebRtcCall({
        initiateCall,
        acceptCall,
        declineCall,
        endCall,
        sendCallOffer,
        sendCallAnswer,
        sendCallIceCandidate,
        fallbackIceServers: iceServersResponse?.data ?? [],
        onCallError: (message) => setActionError(message),
    });

    useEffect(() => {
        callSocketHandlersRef.current = {
            onCallRinging: handleCallRinging,
            onCallIncoming: handleCallIncoming,
            onCallAccepted: handleCallAccepted,
            onCallOffer: handleCallOffer,
            onCallAnswer: handleCallAnswer,
            onCallIceCandidate: handleCallIceCandidate,
            onCallEnded: handleCallEnded,
        };
    }, [
        handleCallRinging,
        handleCallIncoming,
        handleCallAccepted,
        handleCallOffer,
        handleCallAnswer,
        handleCallIceCandidate,
        handleCallEnded,
    ]);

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
    const [unblockUser, { isLoading: isUnblocking }] = useUnblockUserMutation();

    const isMutatingConversation = isMuting || isUnmuting || isHiding || isUnhiding || isBlocking || isUnblocking;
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

    const requestSafetyConfirm = (action: ChatConfirmActionType, conversation: ChatConversationPreviewDto) => {
        setActionError(null);
        setPendingConfirm({ action, conversation });
    };

    const handleConfirmSafetyAction = async () => {
        if (!pendingConfirm) return;
        const { action, conversation } = pendingConfirm;
        setActionError(null);

        try {
            switch (action) {
                case 'mute':
                    await muteConversation(conversation.id).unwrap();
                    break;
                case 'unmute':
                    await unmuteConversation(conversation.id).unwrap();
                    break;
                case 'hide':
                    await hideConversation(conversation.id).unwrap();
                    break;
                case 'unhide':
                    await unhideConversation(conversation.id).unwrap();
                    break;
                case 'block':
                    await blockParticipant({ conversationId: conversation.id }).unwrap();
                    break;
                case 'unblock':
                    await unblockUser(conversation.partner.id).unwrap();
                    dispatch(
                        chatApi.util.invalidateTags([
                            { type: 'Chat', id: 'LIST' },
                            { type: 'Chat', id: 'LIST_ACTIVE' },
                            { type: 'Chat', id: 'LIST_HIDDEN' },
                        ]),
                    );
                    break;
            }
            setPendingConfirm(null);
        } catch (err: unknown) {
            setPendingConfirm(null);
            setActionError(getErrorMessage(err, 'Failed to update conversation.'));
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

    const handleStartCall = (callType: CallType) => {
        if (!selectedConversation) return;
        setActionError(null);
        void startCall({
            conversationId: selectedConversation.id,
            callType,
            peerSummary: {
                userId: selectedConversation.partner.id,
                displayName: selectedConversation.partner.displayName,
                profilePhotoUrl: selectedConversation.partner.profilePhotoUrl,
            },
        });
    };

    const handleOpenConversationReport = (targetConversationId: string) => {
        const target =
            conversations.find((item) => item.id === targetConversationId) ??
            (selectedConversation?.id === targetConversationId ? selectedConversation : undefined);
        if (!target) {
            return;
        }
        setReportModal({
            reportedUserId: target.partner.id,
            reportedUserName: target.partner.displayName,
            source: 'CHAT',
            sourceRefId: target.id,
        });
    };

    const handleInCallReport = () => {
        if (!callState.peerSummary || !callState.callId || !callState.callType) {
            return;
        }
        setReportModal({
            reportedUserId: callState.peerSummary.userId,
            reportedUserName: callState.peerSummary.displayName,
            source: callState.callType === 'VIDEO' ? 'VIDEO_CALL' : 'AUDIO_CALL',
            sourceRefId: callState.callId,
        });
    };

    return (
        <div className={styles.pageWrapper}>
            <PageHeader title="Messages" subtitle="Chat and connect in real time with your matches." />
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
                        isMutating={isMutatingConversation}
                        onTabChange={handleTabChange}
                        onSelectConversation={handleSelectConversation}
                        onRetry={() => void refetchConversations()}
                        onToggleMuteConversation={(conv) =>
                            requestSafetyConfirm(conv.isMuted ? 'unmute' : 'mute', conv)
                        }
                        onToggleHideConversation={(conv) =>
                            requestSafetyConfirm(conv.isHidden ? 'unhide' : 'hide', conv)
                        }
                        onBlockConversation={(conv) => requestSafetyConfirm('block', conv)}
                        onUnblockConversation={(conv) => requestSafetyConfirm('unblock', conv)}
                        onReportConversation={handleOpenConversationReport}
                    />
                </div>

                <section className={styles.threadPane} aria-label="Conversation thread">
                    {actionError && (
                        <div className={styles.floatingToast} role="alert">
                            <span>{actionError}</span>
                            <button
                                type="button"
                                className={styles.dismissToastButton}
                                onClick={() => setActionError(null)}
                                aria-label="Dismiss error"
                            >
                                <CloseIcon size={13} />
                            </button>
                        </div>
                    )}

                    <AnimatePresence mode="wait">
                        {selectedConversation ? (
                            <motion.div
                                key={selectedConversation.id}
                                className={styles.threadContent}
                                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                                transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: SILK_EASE }}
                            >
                                <ChatThreadHeader
                                    conversation={selectedConversation}
                                    isMutating={isMutatingConversation}
                                    onToggleMute={() =>
                                        requestSafetyConfirm(
                                            selectedConversation.isMuted ? 'unmute' : 'mute',
                                            selectedConversation,
                                        )
                                    }
                                    onToggleHide={() =>
                                        requestSafetyConfirm(
                                            selectedConversation.isHidden ? 'unhide' : 'hide',
                                            selectedConversation,
                                        )
                                    }
                                    onBlockUser={() => requestSafetyConfirm('block', selectedConversation)}
                                    onUnblockUser={() => requestSafetyConfirm('unblock', selectedConversation)}
                                    onStartAudioCall={() => handleStartCall('AUDIO')}
                                    onStartVideoCall={() => handleStartCall('VIDEO')}
                                    onReportUser={handleOpenConversationReport}
                                    onBackToInbox={() => navigate(APP_ROUTES.APP.MESSAGES)}
                                />
                                <ChatMessageList
                                    conversation={selectedConversation}
                                    messages={messagesResponse?.data?.items ?? []}
                                    currentUserId={currentUserId}
                                    isLoading={isMessagesLoading}
                                    errorMessage={
                                        messagesError
                                            ? getErrorMessage(messagesError, 'Failed to load messages.')
                                            : null
                                    }
                                    isRequestActionPending={isRequestActionPending}
                                    onRetry={() => void refetchMessages()}
                                    onAcceptRequest={() => void handleAcceptRequest()}
                                    onDeclineRequest={() => void handleDeclineRequest()}
                                    onOpenViewOnce={(msg) => void handleOpenViewOnce(msg)}
                                    onOpenImage={(imageUrl, caption) => setLightboxState({ imageUrl, caption })}
                                />
                                <ChatMessageComposer
                                    conversation={selectedConversation}
                                    currentUserId={currentUserId}
                                    isSending={isUploadingImage}
                                    onSendText={handleSendText}
                                    onSendImage={handleSendImage}
                                />
                            </motion.div>
                        ) : (
                            <motion.div
                                key="empty-thread"
                                className={styles.emptyThread}
                                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                                transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: SILK_EASE }}
                            >
                                <div className={styles.emptyIconCircle} aria-hidden="true">
                                    <svg
                                        width="28"
                                        height="28"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.9"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                                    </svg>
                                </div>
                                <h2 className={styles.emptyTitle}>Select a conversation</h2>
                                <p className={styles.emptySubtitle}>
                                    Choose a thread from your inbox to read messages or start chatting.
                                </p>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </section>
            </div>

            <ChatActionConfirmModal
                isOpen={Boolean(pendingConfirm)}
                action={pendingConfirm?.action ?? null}
                partnerName={
                    pendingConfirm?.conversation.partner.displayName || CHAT_POLICY.UNKNOWN_PARTNER_DISPLAY_NAME
                }
                isSubmitting={isMutatingConversation}
                onConfirm={() => void handleConfirmSafetyAction()}
                onCancel={() => setPendingConfirm(null)}
            />

            <ChatImageLightboxModal
                isOpen={Boolean(lightboxState)}
                imageUrl={lightboxState?.imageUrl ?? null}
                caption={lightboxState?.caption}
                onClose={() => setLightboxState(null)}
            />

            <ChatViewOnceModal
                isOpen={viewOnceOpen}
                media={viewOnceMedia}
                isLoading={isConsumingViewOnce}
                errorMessage={viewOnceError}
                onClose={handleCloseViewOnce}
            />

            <ChatCallModal
                callState={callState}
                onAccept={() => void acceptIncomingCall()}
                onDecline={() => void declineIncomingCall()}
                onHangup={() => void hangupCall()}
                onToggleMute={toggleMute}
                onToggleCamera={toggleCamera}
                onDismissEnded={dismissEndedCall}
                onReportInCall={handleInCallReport}
            />

            <ReportUserModal
                isOpen={Boolean(reportModal)}
                reportedUserId={reportModal?.reportedUserId ?? ''}
                reportedUserName={reportModal?.reportedUserName ?? ''}
                source={reportModal?.source ?? 'CHAT'}
                sourceRefId={reportModal?.sourceRefId}
                onClose={() => setReportModal(null)}
            />
        </div>
    );
};
