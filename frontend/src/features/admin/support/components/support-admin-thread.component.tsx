import React, { useEffect, useRef, useState } from 'react';
import { ADMIN_SUPPORT_POLICY } from '../constants/admin-support.constants';
import type {
    AdminSupportTicketDetailDto,
    SupportMessageDto,
    SupportTicketActivityDto,
} from '../types/admin-support.types';
import { formatAttachmentBytes, formatSupportDateTime } from '../utils/admin-support.utils';
import styles from './support-admin-thread.module.css';

interface SupportAdminThreadProps {
    ticket: AdminSupportTicketDetailDto;
    messages: SupportMessageDto[];
    activities: SupportTicketActivityDto[];
    canReplayAudit: boolean;
    replayingActivityId: string | null;
    onPresignAttachment: (messageId: string, attachmentIndex: number) => Promise<void>;
    onReplayAudit: (activityId: string) => Promise<void>;
    composer?: React.ReactNode;
}

type AdminThreadTab = 'CONVERSATION' | 'TIMELINE';

const isAssignmentActivity = (activityType: SupportTicketActivityDto['activityType']): boolean =>
    activityType === 'TICKET_ASSIGNED' ||
    activityType === 'TICKET_REASSIGNED' ||
    activityType === 'CAPACITY_OVERRIDDEN';

export const SupportAdminThread: React.FC<SupportAdminThreadProps> = ({
    messages,
    activities,
    canReplayAudit,
    replayingActivityId,
    onPresignAttachment,
    onReplayAudit,
    composer,
}) => {
    const [activeTab, setActiveTab] = useState<AdminThreadTab>('CONVERSATION');
    const chatFeedRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (activeTab === 'CONVERSATION' && chatFeedRef.current) {
            chatFeedRef.current.scrollTop = chatFeedRef.current.scrollHeight;
        }
    }, [messages.length, activeTab]);

    return (
        <section className={styles.workspaceCard} aria-label="Ticket workspace">
            <div className={styles.workspaceTabs} role="tablist" aria-label="Ticket detail views">
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'CONVERSATION'}
                    className={`${styles.workspaceTab} ${activeTab === 'CONVERSATION' ? styles.workspaceTabActive : ''}`}
                    onClick={() => setActiveTab('CONVERSATION')}
                >
                    <span>Conversation</span>
                    <span className={styles.tabCount}>{messages.length}</span>
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'TIMELINE'}
                    className={`${styles.workspaceTab} ${activeTab === 'TIMELINE' ? styles.workspaceTabActive : ''}`}
                    onClick={() => setActiveTab('TIMELINE')}
                >
                    <span>Activity Timeline</span>
                    <span className={styles.tabCount}>{activities.length}</span>
                </button>
            </div>

            {activeTab === 'CONVERSATION' ? (
                <>
                    <div ref={chatFeedRef} className={styles.chatFeed} role="log" aria-live="polite">
                        {messages.length === 0 ? (
                            <p className={styles.emptyText}>No messages posted yet.</p>
                        ) : (
                            messages.map((msg) => {
                                if (msg.senderType === 'SYSTEM') {
                                    return (
                                        <div key={msg.id} className={styles.systemPill}>
                                            <span>{msg.body}</span>
                                            <span className={styles.timestamp}>
                                                {formatSupportDateTime(msg.createdAt)}
                                            </span>
                                        </div>
                                    );
                                }

                                const isStaff = msg.senderType === 'ADMIN';
                                const isInternal = msg.visibility === 'INTERNAL_NOTE';
                                const displaySender =
                                    isStaff && !isInternal
                                        ? msg.senderDisplayAlias || ADMIN_SUPPORT_POLICY.STAFF_PUBLIC_ALIAS
                                        : isStaff
                                          ? 'Staff'
                                          : msg.senderDisplayAlias || 'Requester';

                                return (
                                    <div
                                        key={msg.id}
                                        className={`${styles.chatRow} ${isStaff ? styles.chatRowStaff : styles.chatRowUser}`}
                                    >
                                        <article
                                            className={`${styles.chatBubble} ${
                                                isInternal
                                                    ? styles.chatBubbleInternal
                                                    : isStaff
                                                      ? styles.chatBubbleStaff
                                                      : styles.chatBubbleUser
                                            }`}
                                        >
                                            <div className={styles.messageHeader}>
                                                <div className={styles.senderMeta}>
                                                    <span className={styles.senderLabel}>{displaySender}</span>
                                                    <span
                                                        className={`${styles.visibilityBadge} ${
                                                            isInternal ? styles.internalBadge : styles.publicBadge
                                                        }`}
                                                    >
                                                        {isInternal ? 'INTERNAL NOTE' : 'PUBLIC'}
                                                    </span>
                                                </div>
                                                <span className={styles.timestamp}>
                                                    {formatSupportDateTime(msg.createdAt)}
                                                </span>
                                            </div>
                                            <p className={styles.messageBody}>{msg.body}</p>
                                            {msg.attachments.length > 0 && (
                                                <div className={styles.attachmentRow}>
                                                    {msg.attachments.map((att, idx) => (
                                                        <button
                                                            key={`${msg.id}-${att.fileName}-${idx}`}
                                                            type="button"
                                                            className={styles.attachmentBtn}
                                                            disabled={att.scanStatus !== 'CLEAN'}
                                                            onClick={() => onPresignAttachment(msg.id, idx)}
                                                        >
                                                            {att.fileName} ({formatAttachmentBytes(att.sizeBytes)}) ·{' '}
                                                            {att.scanStatus}
                                                        </button>
                                                    ))}
                                                </div>
                                            )}
                                        </article>
                                    </div>
                                );
                            })
                        )}
                    </div>
                    {composer && <div className={styles.composerDock}>{composer}</div>}
                </>
            ) : (
                <div className={styles.timelinePanel} aria-label="Ticket activity log">
                    {activities.length === 0 ? (
                        <p className={styles.emptyText}>No activity recorded yet.</p>
                    ) : (
                        <div className={styles.activityList}>
                            {activities.map((act) => (
                                <div key={act.id} className={styles.activityItem}>
                                    <div className={styles.activityContent}>
                                        <span className={styles.activityType}>{act.activityType}</span>
                                        {act.capacityOverridden && (
                                            <span className={styles.overrideBadge}>Capacity Overridden</span>
                                        )}
                                        <p className={styles.activitySummary}>{act.summary}</p>
                                    </div>
                                    <div className={styles.activityActions}>
                                        <span className={styles.timestamp}>{formatSupportDateTime(act.createdAt)}</span>
                                        {canReplayAudit && isAssignmentActivity(act.activityType) && (
                                            <button
                                                type="button"
                                                className={styles.replayBtn}
                                                disabled={replayingActivityId === act.id}
                                                onClick={() => onReplayAudit(act.id)}
                                            >
                                                {replayingActivityId === act.id ? 'Replaying...' : 'Replay Audit'}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </section>
    );
};
