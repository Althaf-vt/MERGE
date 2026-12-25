import { useState, type MouseEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { SkeletonList } from '../../../shared/components/ui/skeleton/skeleton-presets.component';
import { CHAT_INBOX_TABS, CHAT_POLICY } from '../constants/chat.constants';
import type { ChatConversationPreviewDto, ChatInboxTab } from '../types/chat.types';
import { getInitials } from '../utils/chat-format.util';
import { ChatConversationActionMenu, type ChatActionMenuAnchorRect } from './chat-conversation-action-menu.component';
import { EyeOffIcon, InboxIcon, MessageCircleIcon, MoreHorizontalIcon, BellOffIcon } from './chat-icons.component';
import styles from './chat-inbox-list.module.css';

export interface ChatInboxListProps {
    conversations: ChatConversationPreviewDto[];
    activeTab: ChatInboxTab;
    selectedConversationId: string | null;
    isLoading: boolean;
    errorMessage: string | null;
    isMutating?: boolean;
    onTabChange: (tab: ChatInboxTab) => void;
    onSelectConversation: (conversationId: string) => void;
    onRetry: () => void;
    onToggleMuteConversation?: (conversation: ChatConversationPreviewDto) => void;
    onToggleHideConversation?: (conversation: ChatConversationPreviewDto) => void;
    onBlockConversation?: (conversation: ChatConversationPreviewDto) => void;
    onUnblockConversation?: (conversation: ChatConversationPreviewDto) => void;
    onReportConversation?: (conversationId: string) => void;
}

interface ActiveRowMenuState {
    conversation: ChatConversationPreviewDto;
    anchorRect: ChatActionMenuAnchorRect;
}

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

interface EmptyTabContent {
    title: string;
    description: string;
}

const getEmptyContent = (tab: ChatInboxTab): EmptyTabContent => {
    switch (tab) {
        case 'REQUESTS':
            return {
                title: 'No message requests',
                description: 'Priority intros and new requests will appear here.',
            };
        case 'HIDDEN':
            return {
                title: 'Nothing hidden',
                description: 'Hidden or blocked conversations stay tucked away here.',
            };
        default:
            return {
                title: 'No active chats',
                description: 'Your ongoing conversations will appear here.',
            };
    }
};

export const ChatInboxList = ({
    conversations,
    activeTab,
    selectedConversationId,
    isLoading,
    errorMessage,
    isMutating = false,
    onTabChange,
    onSelectConversation,
    onRetry,
    onToggleMuteConversation,
    onToggleHideConversation,
    onBlockConversation,
    onUnblockConversation,
    onReportConversation,
}: ChatInboxListProps) => {
    const [activeMenu, setActiveMenu] = useState<ActiveRowMenuState | null>(null);
    const [hoveredTab, setHoveredTab] = useState<ChatInboxTab | null>(null);
    const shouldReduceMotion = useReducedMotion();
    const hasRowActions = Boolean(
        onToggleMuteConversation ||
        onToggleHideConversation ||
        onBlockConversation ||
        onUnblockConversation ||
        onReportConversation,
    );

    const handleRowMenuToggle = (event: MouseEvent<HTMLButtonElement>, conversation: ChatConversationPreviewDto) => {
        event.stopPropagation();
        if (activeMenu?.conversation.id === conversation.id) {
            setActiveMenu(null);
            return;
        }
        const rect = event.currentTarget.getBoundingClientRect();
        setActiveMenu({
            conversation,
            anchorRect: { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right },
        });
    };

    return (
        <aside className={styles.sidebar} aria-label="Chat inbox">
            <div
                className={styles.tabs}
                role="tablist"
                aria-label="Inbox categories"
                onMouseLeave={() => setHoveredTab(null)}
            >
                {CHAT_INBOX_TABS.map((tab) => {
                    const isActive = tab.value === activeTab;
                    const isHovered = tab.value === hoveredTab;
                    return (
                        <button
                            key={tab.value}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            className={`${styles.tabButton} ${isActive ? styles.tabButtonActive : ''}`}
                            onClick={() => onTabChange(tab.value)}
                            onMouseEnter={() => setHoveredTab(tab.value)}
                        >
                            {isHovered && !isActive && (
                                <motion.span
                                    layoutId="chat-tab-hover-pill"
                                    className={styles.hoverPill}
                                    transition={
                                        shouldReduceMotion
                                            ? { duration: 0 }
                                            : { type: 'spring', stiffness: 360, damping: 32 }
                                    }
                                    aria-hidden="true"
                                />
                            )}
                            {isActive && (
                                <motion.span
                                    layoutId="chat-tab-active-pill"
                                    className={styles.activePill}
                                    transition={
                                        shouldReduceMotion
                                            ? { duration: 0 }
                                            : { type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }
                                    }
                                    aria-hidden="true"
                                />
                            )}
                            <span className={styles.tabLabel}>{tab.label}</span>
                        </button>
                    );
                })}
            </div>

            <div className={styles.listBody}>
                <AnimatePresence mode="wait">
                    <motion.div
                        key={activeTab}
                        className={styles.tabPanel}
                        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                        transition={{ duration: shouldReduceMotion ? 0 : 0.2, ease: SILK_EASE }}
                    >
                        {isLoading ? (
                            <SkeletonList count={6} tone="brand" />
                        ) : errorMessage ? (
                            <div className={styles.stateBox} role="alert">
                                <p className={styles.errorText}>{errorMessage}</p>
                                <button type="button" className={styles.retryButton} onClick={onRetry}>
                                    Retry
                                </button>
                            </div>
                        ) : conversations.length === 0 ? (
                            <motion.div
                                className={styles.emptyInboxState}
                                initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: shouldReduceMotion ? 0 : 0.28, ease: SILK_EASE }}
                            >
                                <div className={styles.emptyIconCircle} aria-hidden="true">
                                    {activeTab === 'REQUESTS' ? (
                                        <InboxIcon size={22} />
                                    ) : activeTab === 'HIDDEN' ? (
                                        <EyeOffIcon size={22} />
                                    ) : (
                                        <MessageCircleIcon size={22} />
                                    )}
                                </div>
                                <p className={styles.emptyInboxTitle}>{getEmptyContent(activeTab).title}</p>
                                <p className={styles.emptyInboxDesc}>{getEmptyContent(activeTab).description}</p>
                            </motion.div>
                        ) : (
                            conversations.map((conversation, idx) => {
                                const isSelected = conversation.id === selectedConversationId;
                                const isMenuOpen = activeMenu?.conversation.id === conversation.id;
                                const partnerName =
                                    conversation.partner.displayName || CHAT_POLICY.UNKNOWN_PARTNER_DISPLAY_NAME;
                                const timestamp = formatRelativeTime(
                                    conversation.lastMessageAt ?? conversation.updatedAt,
                                );

                                return (
                                    <motion.div
                                        key={conversation.id}
                                        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{
                                            duration: shouldReduceMotion ? 0 : 0.28,
                                            delay: shouldReduceMotion ? 0 : Math.min(idx * 0.035, 0.21),
                                            ease: EXPO_EASE,
                                        }}
                                        className={`${styles.rowWrapper} ${isSelected ? styles.rowSelected : ''} ${isMenuOpen ? styles.rowMenuOpen : ''}`}
                                    >
                                        <button
                                            type="button"
                                            aria-current={isSelected ? 'true' : undefined}
                                            className={styles.itemButton}
                                            onClick={() => onSelectConversation(conversation.id)}
                                        >
                                            <div className={styles.avatarContainer}>
                                                <div className={styles.avatarWrap}>
                                                    {conversation.partner.profilePhotoUrl ? (
                                                        <img
                                                            src={conversation.partner.profilePhotoUrl}
                                                            alt={partnerName}
                                                            className={styles.avatarImage}
                                                        />
                                                    ) : (
                                                        <span className={styles.avatarFallback}>
                                                            {getInitials(partnerName)}
                                                        </span>
                                                    )}
                                                </div>
                                                {conversation.partner.isOnline &&
                                                    !conversation.isBlocked &&
                                                    conversation.partner.isInteractable && (
                                                        <span
                                                            className={styles.onlineDot}
                                                            title="Online"
                                                            aria-label="Online"
                                                        />
                                                    )}
                                            </div>

                                            <div className={styles.itemContent}>
                                                <div className={styles.itemTopRow}>
                                                    <span className={styles.partnerName}>{partnerName}</span>
                                                </div>

                                                <div className={styles.itemBottomRow}>
                                                    <span className={styles.previewText}>
                                                        {conversation.lastMessagePreview || 'No messages yet'}
                                                    </span>
                                                    <div className={styles.badges}>
                                                        {conversation.isMuted && (
                                                            <span
                                                                className={styles.mutedIcon}
                                                                title="Muted"
                                                                aria-label="Muted conversation"
                                                            >
                                                                <BellOffIcon size={13} />
                                                            </span>
                                                        )}
                                                        {conversation.isBlocked && (
                                                            <span
                                                                className={`${styles.statusTag} ${styles.blockedTag}`}
                                                            >
                                                                Blocked
                                                            </span>
                                                        )}
                                                        {conversation.status === 'DECLINED' &&
                                                            !conversation.isBlocked && (
                                                                <span className={styles.statusTag}>Declined</span>
                                                            )}
                                                        {conversation.unreadCount > 0 && (
                                                            <span className={styles.unreadBadge}>
                                                                {conversation.unreadCount > 99
                                                                    ? '99+'
                                                                    : conversation.unreadCount}
                                                            </span>
                                                        )}
                                                        {timestamp && (
                                                            <span className={styles.timestamp}>{timestamp}</span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </button>

                                        {hasRowActions && (
                                            <button
                                                type="button"
                                                className={styles.rowMenuTrigger}
                                                onClick={(event) => handleRowMenuToggle(event, conversation)}
                                                aria-label={`Actions for ${partnerName}`}
                                                aria-haspopup="menu"
                                                aria-expanded={isMenuOpen}
                                            >
                                                <MoreHorizontalIcon size={16} />
                                            </button>
                                        )}
                                    </motion.div>
                                );
                            })
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>

            {activeMenu && (
                <ChatConversationActionMenu
                    isOpen={Boolean(activeMenu)}
                    anchorRect={activeMenu.anchorRect}
                    isMuted={activeMenu.conversation.isMuted}
                    isHidden={activeMenu.conversation.isHidden}
                    isBlocked={activeMenu.conversation.isBlocked}
                    disabled={isMutating}
                    onClose={() => setActiveMenu(null)}
                    onToggleMute={() => onToggleMuteConversation?.(activeMenu.conversation)}
                    onToggleHide={() => onToggleHideConversation?.(activeMenu.conversation)}
                    onToggleBlock={() =>
                        activeMenu.conversation.isBlocked
                            ? onUnblockConversation?.(activeMenu.conversation)
                            : onBlockConversation?.(activeMenu.conversation)
                    }
                    onReport={onReportConversation ? () => onReportConversation(activeMenu.conversation.id) : undefined}
                />
            )}
        </aside>
    );
};
