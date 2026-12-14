import { CHAT_INBOX_TABS, CHAT_POLICY } from '../constants/chat.constants';
import type { ChatConversationPreviewDto, ChatInboxTab } from '../types/chat.types';
import styles from './chat-inbox-list.module.css';

export interface ChatInboxListProps {
    conversations: ChatConversationPreviewDto[];
    activeTab: ChatInboxTab;
    selectedConversationId: string | null;
    isLoading: boolean;
    errorMessage: string | null;
    onTabChange: (tab: ChatInboxTab) => void;
    onSelectConversation: (conversationId: string) => void;
    onRetry: () => void;
}

const getInitials = (name: string): string => {
    const trimmed = name.trim();
    if (!trimmed) return 'M';
    const parts = trimmed.split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
};

const formatRelativeTime = (iso: string | null): string => {
    if (!iso) return '';
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) return '';

    const now = new Date();
    const isSameDay =
        parsed.getFullYear() === now.getFullYear() &&
        parsed.getMonth() === now.getMonth() &&
        parsed.getDate() === now.getDate();

    if (isSameDay) {
        return parsed.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    }
    return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

const getEmptyMessage = (tab: ChatInboxTab): string => {
    switch (tab) {
        case 'REQUESTS':
            return 'No pending message requests right now.';
        case 'HIDDEN':
            return 'No hidden or blocked conversations.';
        default:
            return 'No active conversations yet. Connect with someone to start chatting.';
    }
};

export const ChatInboxList = ({
    conversations,
    activeTab,
    selectedConversationId,
    isLoading,
    errorMessage,
    onTabChange,
    onSelectConversation,
    onRetry,
}: ChatInboxListProps) => {
    return (
        <aside className={styles.sidebar} aria-label="Chat inbox">
            <div className={styles.header}>
                <h1 className={styles.title}>Messages</h1>
            </div>

            <div className={styles.tabs} role="tablist" aria-label="Inbox categories">
                {CHAT_INBOX_TABS.map((tab) => {
                    const isActive = tab.value === activeTab;
                    return (
                        <button
                            key={tab.value}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            className={`${styles.tabButton} ${isActive ? styles.tabButtonActive : ''}`}
                            onClick={() => onTabChange(tab.value)}
                        >
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            <div className={styles.listBody}>
                {isLoading ? (
                    <div className={styles.stateBox}>Loading conversations...</div>
                ) : errorMessage ? (
                    <div className={styles.stateBox} role="alert">
                        <p className={styles.errorText}>{errorMessage}</p>
                        <button type="button" className={styles.retryButton} onClick={onRetry}>
                            Retry
                        </button>
                    </div>
                ) : conversations.length === 0 ? (
                    <div className={styles.stateBox}>{getEmptyMessage(activeTab)}</div>
                ) : (
                    conversations.map((conversation) => {
                        const isSelected = conversation.id === selectedConversationId;
                        const partnerName =
                            conversation.partner.displayName || CHAT_POLICY.UNKNOWN_PARTNER_DISPLAY_NAME;
                        const timestamp = formatRelativeTime(conversation.lastMessageAt ?? conversation.updatedAt);

                        return (
                            <button
                                key={conversation.id}
                                type="button"
                                aria-current={isSelected ? 'true' : undefined}
                                className={`${styles.itemButton} ${isSelected ? styles.itemButtonSelected : ''}`}
                                onClick={() => onSelectConversation(conversation.id)}
                            >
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

                                <div className={styles.itemContent}>
                                    <div className={styles.itemTopRow}>
                                        <span className={styles.partnerName}>{partnerName}</span>
                                        {timestamp && <span className={styles.timestamp}>{timestamp}</span>}
                                    </div>

                                    <div className={styles.itemBottomRow}>
                                        <span className={styles.previewText}>
                                            {conversation.lastMessagePreview || 'No messages yet'}
                                        </span>
                                        <div className={styles.badges}>
                                            {conversation.isMuted && <span className={styles.statusTag}>Muted</span>}
                                            {conversation.isBlocked && (
                                                <span className={`${styles.statusTag} ${styles.blockedTag}`}>
                                                    Blocked
                                                </span>
                                            )}
                                            {conversation.status === 'DECLINED' && !conversation.isBlocked && (
                                                <span className={styles.statusTag}>Declined</span>
                                            )}
                                            {conversation.unreadCount > 0 && (
                                                <span className={styles.unreadBadge}>
                                                    {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </button>
                        );
                    })
                )}
            </div>
        </aside>
    );
};
