import { useEffect, useMemo, useRef } from 'react';
import { SkeletonMessageThread } from '../../../shared/components/ui/skeleton/skeleton-presets.component';
import { CHAT_DELIVERY_STATUS_LABELS, CHAT_POLICY } from '../constants/chat.constants';
import type { ChatConversationPreviewDto, ChatMessageResponseDto } from '../types/chat.types';
import { formatMessageTime } from '../utils/chat-format.util';
import { CheckIcon, DoubleCheckIcon, ViewOnceIcon } from './chat-icons.component';
import styles from './chat-message-list.module.css';

export interface ChatMessageListProps {
    conversation: ChatConversationPreviewDto;
    messages: ChatMessageResponseDto[];
    currentUserId: string;
    isLoading: boolean;
    errorMessage: string | null;
    isRequestActionPending?: boolean;
    onRetry: () => void;
    onAcceptRequest: () => void;
    onDeclineRequest: () => void;
    onOpenViewOnce: (message: ChatMessageResponseDto) => void;
    onOpenImage?: (imageUrl: string, caption?: string | null) => void;
}

export const ChatMessageList = ({
    conversation,
    messages,
    currentUserId,
    isLoading,
    errorMessage,
    isRequestActionPending = false,
    onRetry,
    onAcceptRequest,
    onDeclineRequest,
    onOpenViewOnce,
    onOpenImage,
}: ChatMessageListProps) => {
    const bottomRef = useRef<HTMLDivElement | null>(null);

    const chronologicalMessages = useMemo(
        () => [...messages].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
        [messages],
    );

    const latestOutgoingMessageId = useMemo(() => {
        for (let i = chronologicalMessages.length - 1; i >= 0; i -= 1) {
            if (chronologicalMessages[i].senderId === currentUserId) {
                return chronologicalMessages[i].id;
            }
        }
        return null;
    }, [chronologicalMessages, currentUserId]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [conversation.id, chronologicalMessages.length]);

    const showRequestBanner = conversation.status === 'REQUEST' && conversation.requestRecipientId === currentUserId;

    return (
        <div className={styles.threadContainer}>
            {showRequestBanner && (
                <div className={styles.requestBanner} role="region" aria-label="Message request actions">
                    <div className={styles.requestTextGroup}>
                        <strong className={styles.requestTitle}>Message Request</strong>
                        <span className={styles.requestSubtitle}>
                            Accept to continue chatting with{' '}
                            {conversation.partner.displayName || CHAT_POLICY.UNKNOWN_PARTNER_DISPLAY_NAME}, or mark as
                            not interested.
                        </span>
                    </div>
                    <div className={styles.requestActions}>
                        <button
                            type="button"
                            className={styles.declineButton}
                            disabled={isRequestActionPending}
                            onClick={onDeclineRequest}
                        >
                            Not Interested
                        </button>
                        <button
                            type="button"
                            className={styles.acceptButton}
                            disabled={isRequestActionPending}
                            onClick={onAcceptRequest}
                        >
                            Accept
                        </button>
                    </div>
                </div>
            )}

            <div className={styles.messagesScroll}>
                {isLoading ? (
                    <SkeletonMessageThread count={6} tone="neutral" />
                ) : errorMessage ? (
                    <div className={styles.stateBox} role="alert">
                        <p className={styles.errorText}>{errorMessage}</p>
                        <button type="button" className={styles.retryButton} onClick={onRetry}>
                            Retry
                        </button>
                    </div>
                ) : chronologicalMessages.length === 0 ? (
                    <div className={styles.stateBox}>No messages yet. Say hello to start the conversation.</div>
                ) : (
                    chronologicalMessages.map((message) => {
                        if (message.type === 'CALL_LOG') {
                            return (
                                <div key={message.id} className={styles.callLogRow}>
                                    <span className={styles.callLogPill}>
                                        {message.body} · {formatMessageTime(message.createdAt)}
                                    </span>
                                </div>
                            );
                        }

                        const isOutgoing = message.senderId === currentUserId;
                        const isLatestOutgoing = isOutgoing && message.id === latestOutgoingMessageId;
                        const isImageBubble = message.type === 'IMAGE' && Boolean(message.mediaUrl);
                        const imageCaption =
                            message.body && message.body !== CHAT_POLICY.IMAGE_PREVIEW_LABEL ? message.body : null;
                        const receiptLabel = CHAT_DELIVERY_STATUS_LABELS[message.deliveryStatus];

                        return (
                            <div
                                key={message.id}
                                className={`${styles.messageRow} ${isOutgoing ? styles.outgoingRow : styles.incomingRow}`}
                            >
                                <div
                                    className={`${styles.bubble} ${
                                        isOutgoing ? styles.outgoingBubble : styles.incomingBubble
                                    } ${isImageBubble ? styles.imageBubble : ''} ${
                                        isImageBubble && !imageCaption ? styles.imageOnlyBubble : ''
                                    }`}
                                >
                                    {message.type === 'IMAGE' && (
                                        <div className={styles.imageWrapper}>
                                            {message.mediaUrl ? (
                                                <button
                                                    type="button"
                                                    className={styles.imageButton}
                                                    onClick={() => onOpenImage?.(message.mediaUrl!, imageCaption)}
                                                    aria-label="Open image in lightbox"
                                                >
                                                    <img
                                                        src={message.mediaUrl}
                                                        alt={imageCaption || 'Chat attachment'}
                                                        className={styles.chatImage}
                                                    />
                                                </button>
                                            ) : (
                                                <span className={styles.mediaUnavailable}>Photo unavailable</span>
                                            )}
                                            {imageCaption && <p className={styles.imageCaption}>{imageCaption}</p>}
                                        </div>
                                    )}

                                    {message.type === 'VIEW_ONCE_IMAGE' && (
                                        <div className={styles.viewOnceBox}>
                                            {message.viewOnceConsumedAt ? (
                                                <span className={styles.viewOnceStatus}>
                                                    <ViewOnceIcon size={15} />
                                                    <span>Opened</span>
                                                </span>
                                            ) : isOutgoing ? (
                                                <span className={styles.viewOnceStatus}>
                                                    <ViewOnceIcon size={15} />
                                                    <span>Photo</span>
                                                </span>
                                            ) : (
                                                <button
                                                    type="button"
                                                    className={styles.viewOnceButton}
                                                    onClick={() => onOpenViewOnce(message)}
                                                >
                                                    <ViewOnceIcon size={15} />
                                                    <span>Tap to view</span>
                                                </button>
                                            )}
                                        </div>
                                    )}

                                    {message.type === 'TEXT' && <p className={styles.messageText}>{message.body}</p>}

                                    <div className={`${styles.bubbleMeta} ${isImageBubble ? styles.imageMeta : ''}`}>
                                        <span className={styles.timeText}>{formatMessageTime(message.createdAt)}</span>
                                        {isLatestOutgoing && (
                                            <span
                                                className={`${styles.receiptIcon} ${
                                                    message.deliveryStatus === 'READ' ? styles.receiptSeen : ''
                                                }`}
                                                title={receiptLabel}
                                                aria-label={receiptLabel}
                                            >
                                                {message.deliveryStatus === 'SENT' ? (
                                                    <CheckIcon size={14} />
                                                ) : (
                                                    <DoubleCheckIcon size={14} />
                                                )}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
                <div ref={bottomRef} />
            </div>
        </div>
    );
};
