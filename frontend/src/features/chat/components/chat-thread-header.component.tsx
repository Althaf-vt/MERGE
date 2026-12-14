import { useState } from 'react';
import { CHAT_POLICY } from '../constants/chat.constants';
import type { ChatConversationPreviewDto } from '../types/chat.types';
import { getInitials } from '../utils/chat-format.util';
import styles from './chat-thread-header.module.css';

export interface ChatThreadHeaderProps {
    conversation: ChatConversationPreviewDto;
    isMutating?: boolean;
    onToggleMute: () => void;
    onToggleHide: () => void;
    onBlockUser: () => void;
    onReportUser?: (conversationId: string) => void;
    onStartAudioCall?: (conversationId: string) => void;
    onStartVideoCall?: (conversationId: string) => void;
    onBackToInbox?: () => void;
}

export const ChatThreadHeader = ({
    conversation,
    isMutating = false,
    onToggleMute,
    onToggleHide,
    onBlockUser,
    onReportUser,
    onStartAudioCall,
    onStartVideoCall,
    onBackToInbox,
}: ChatThreadHeaderProps) => {
    const [showBlockConfirm, setShowBlockConfirm] = useState(false);
    const partnerName = conversation.partner.displayName || CHAT_POLICY.UNKNOWN_PARTNER_DISPLAY_NAME;
    const callsEnabled =
        !conversation.isBlocked && conversation.status === 'ACTIVE' && conversation.partner.isInteractable;

    const handleConfirmBlock = () => {
        setShowBlockConfirm(false);
        onBlockUser();
    };

    return (
        <header className={styles.headerWrapper}>
            <div className={styles.headerMain}>
                <div className={styles.partnerInfo}>
                    {onBackToInbox && (
                        <button
                            type="button"
                            className={styles.backButton}
                            onClick={onBackToInbox}
                            aria-label="Back to inbox"
                        >
                            Back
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
                        <h2 className={styles.partnerName}>{partnerName}</h2>
                        <div className={styles.statusPills}>
                            {conversation.isMuted && <span className={styles.metaPill}>Muted</span>}
                            {conversation.isHidden && <span className={styles.metaPill}>Hidden</span>}
                            {conversation.isBlocked && (
                                <span className={`${styles.metaPill} ${styles.blockedPill}`}>Blocked</span>
                            )}
                            {conversation.status === 'REQUEST' && (
                                <span className={styles.metaPill}>Message Request</span>
                            )}
                            {conversation.status === 'DECLINED' && !conversation.isBlocked && (
                                <span className={styles.metaPill}>Declined</span>
                            )}
                        </div>
                    </div>
                </div>

                <div className={styles.actions}>
                    <button
                        type="button"
                        className={styles.actionButton}
                        disabled={!callsEnabled || !onStartAudioCall || isMutating}
                        onClick={() => onStartAudioCall?.(conversation.id)}
                        title={onStartAudioCall ? 'Start audio call' : 'Audio calling coming soon'}
                    >
                        Audio Call
                    </button>
                    <button
                        type="button"
                        className={styles.actionButton}
                        disabled={!callsEnabled || !onStartVideoCall || isMutating}
                        onClick={() => onStartVideoCall?.(conversation.id)}
                        title={onStartVideoCall ? 'Start video call' : 'Video calling coming soon'}
                    >
                        Video Call
                    </button>
                    <button type="button" className={styles.actionButton} disabled={isMutating} onClick={onToggleMute}>
                        {conversation.isMuted ? 'Unmute' : 'Mute'}
                    </button>
                    <button type="button" className={styles.actionButton} disabled={isMutating} onClick={onToggleHide}>
                        {conversation.isHidden ? 'Unhide' : 'Hide'}
                    </button>
                    {onReportUser && (
                        <button
                            type="button"
                            className={styles.actionButton}
                            disabled={isMutating}
                            onClick={() => onReportUser(conversation.id)}
                        >
                            Report
                        </button>
                    )}
                    {!conversation.isBlocked && (
                        <button
                            type="button"
                            className={`${styles.actionButton} ${styles.dangerButton}`}
                            disabled={isMutating}
                            onClick={() => setShowBlockConfirm(true)}
                        >
                            Block
                        </button>
                    )}
                </div>
            </div>

            {showBlockConfirm && (
                <div className={styles.confirmBar} role="alertdialog" aria-label="Confirm block user">
                    <span className={styles.confirmText}>
                        Block {partnerName}? You will no longer receive messages or calls from them.
                    </span>
                    <div className={styles.confirmActions}>
                        <button
                            type="button"
                            className={styles.actionButton}
                            disabled={isMutating}
                            onClick={() => setShowBlockConfirm(false)}
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            className={`${styles.actionButton} ${styles.dangerSolidButton}`}
                            disabled={isMutating}
                            onClick={handleConfirmBlock}
                        >
                            Confirm Block
                        </button>
                    </div>
                </div>
            )}
        </header>
    );
};
