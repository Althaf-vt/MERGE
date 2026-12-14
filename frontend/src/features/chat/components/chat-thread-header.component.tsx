import { useState, type MouseEvent } from 'react';
import { CHAT_POLICY } from '../constants/chat.constants';
import type { ChatConversationPreviewDto } from '../types/chat.types';
import { getInitials } from '../utils/chat-format.util';
import { ChatConversationActionMenu, type ChatActionMenuAnchorRect } from './chat-conversation-action-menu.component';
import { BellOffIcon, ChevronLeftIcon, MoreVerticalIcon, PhoneIcon, VideoIcon } from './chat-icons.component';
import styles from './chat-thread-header.module.css';

export interface ChatThreadHeaderProps {
    conversation: ChatConversationPreviewDto;
    isMutating?: boolean;
    onToggleMute: () => void;
    onToggleHide: () => void;
    onBlockUser: () => void;
    onUnblockUser?: () => void;
    onReportUser?: (conversationId: string) => void;
    onStartAudioCall?: (conversationId: string) => void;
    onStartVideoCall?: (conversationId: string) => void;
    onBackToInbox?: () => void;
}

const getStatusLabel = (
    conversation: ChatConversationPreviewDto,
): { text: string; isDanger?: boolean; isOnline?: boolean } | null => {
    if (conversation.isBlocked) return { text: 'Blocked', isDanger: true };
    if (conversation.status === 'REQUEST') return { text: 'Message Request' };
    if (conversation.status === 'DECLINED') return { text: 'Declined' };
    if (conversation.isHidden) return { text: 'Hidden' };
    if (conversation.partner.isInteractable) {
        return { text: conversation.partner.isOnline ? 'Online' : 'Offline', isOnline: conversation.partner.isOnline };
    }
    return null;
};

export const ChatThreadHeader = ({
    conversation,
    isMutating = false,
    onToggleMute,
    onToggleHide,
    onBlockUser,
    onUnblockUser,
    onReportUser,
    onStartAudioCall,
    onStartVideoCall,
    onBackToInbox,
}: ChatThreadHeaderProps) => {
    const [menuAnchorRect, setMenuAnchorRect] = useState<ChatActionMenuAnchorRect | null>(null);
    const partnerName = conversation.partner.displayName || CHAT_POLICY.UNKNOWN_PARTNER_DISPLAY_NAME;
    const callsEnabled =
        !conversation.isBlocked && conversation.status === 'ACTIVE' && conversation.partner.isInteractable;
    const statusLabel = getStatusLabel(conversation);

    const handleMenuToggle = (event: MouseEvent<HTMLButtonElement>) => {
        if (menuAnchorRect) {
            setMenuAnchorRect(null);
            return;
        }
        const rect = event.currentTarget.getBoundingClientRect();
        setMenuAnchorRect({ top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right });
    };

    return (
        <header className={styles.headerWrapper}>
            <div className={styles.partnerInfo}>
                {onBackToInbox && (
                    <button
                        type="button"
                        className={`${styles.iconButton} ${styles.backButton}`}
                        onClick={onBackToInbox}
                        aria-label="Back to inbox"
                        title="Back to inbox"
                    >
                        <ChevronLeftIcon size={20} />
                    </button>
                )}

                <div className={styles.avatarWrap}>
                    {conversation.partner.profilePhotoUrl ? (
                        <img
                            src={conversation.partner.profilePhotoUrl}
                            alt={partnerName}
                            className={styles.avatarImage}
                        />
                    ) : (
                        <span className={styles.avatarFallback}>{getInitials(partnerName)}</span>
                    )}
                </div>

                <div className={styles.partnerMeta}>
                    <div className={styles.nameRow}>
                        <h2 className={styles.partnerName}>{partnerName}</h2>
                        {conversation.isMuted && (
                            <span
                                className={styles.mutedIcon}
                                title="Notifications muted"
                                aria-label="Notifications muted"
                            >
                                <BellOffIcon size={14} />
                            </span>
                        )}
                    </div>
                    {statusLabel && (
                        <span
                            className={`${styles.statusText} ${statusLabel.isDanger ? styles.blockedText : ''} ${statusLabel.isOnline ? styles.onlineText : ''}`}
                        >
                            {statusLabel.isOnline && <span className={styles.onlineDot} aria-hidden="true" />}
                            {statusLabel.text}
                        </span>
                    )}
                </div>
            </div>

            <div className={styles.actions}>
                <button
                    type="button"
                    className={styles.iconButton}
                    disabled={!callsEnabled || !onStartAudioCall || isMutating}
                    onClick={() => onStartAudioCall?.(conversation.id)}
                    aria-label="Start audio call"
                    title={onStartAudioCall ? 'Start audio call' : 'Audio calling coming soon'}
                >
                    <PhoneIcon size={18} />
                </button>

                <button
                    type="button"
                    className={styles.iconButton}
                    disabled={!callsEnabled || !onStartVideoCall || isMutating}
                    onClick={() => onStartVideoCall?.(conversation.id)}
                    aria-label="Start video call"
                    title={onStartVideoCall ? 'Start video call' : 'Video calling coming soon'}
                >
                    <VideoIcon size={18} />
                </button>

                <button
                    type="button"
                    className={`${styles.iconButton} ${menuAnchorRect ? styles.iconButtonActive : ''}`}
                    disabled={isMutating}
                    onClick={handleMenuToggle}
                    aria-label="Conversation actions"
                    aria-haspopup="menu"
                    aria-expanded={Boolean(menuAnchorRect)}
                    title="More actions"
                >
                    <MoreVerticalIcon size={18} />
                </button>
            </div>

            <ChatConversationActionMenu
                isOpen={Boolean(menuAnchorRect)}
                anchorRect={menuAnchorRect}
                isMuted={conversation.isMuted}
                isHidden={conversation.isHidden}
                isBlocked={conversation.isBlocked}
                disabled={isMutating}
                onClose={() => setMenuAnchorRect(null)}
                onToggleMute={onToggleMute}
                onToggleHide={onToggleHide}
                onToggleBlock={() => (conversation.isBlocked ? onUnblockUser?.() : onBlockUser())}
                onReport={onReportUser ? () => onReportUser(conversation.id) : undefined}
            />
        </header>
    );
};
