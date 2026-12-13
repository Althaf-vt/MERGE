import React from 'react';
import { ADMIN_SUPPORT_POLICY } from '../constants/admin-support.constants';
import type {
    AdminSupportTicketDetailDto,
    SupportMessageDto,
    SupportTicketActivityDto,
} from '../types/admin-support.types';
import { formatAttachmentBytes, formatSupportDateTime, isTicketTerminal } from '../utils/admin-support.utils';
import styles from './support-admin-thread.module.css';

interface SupportAdminThreadProps {
    ticket: AdminSupportTicketDetailDto;
    messages: SupportMessageDto[];
    activities: SupportTicketActivityDto[];
    canReplayAudit: boolean;
    replayingActivityId: string | null;
    onPresignAttachment: (messageId: string, attachmentIndex: number) => Promise<void>;
    onReplayAudit: (activityId: string) => Promise<void>;
}

const isAssignmentActivity = (activityType: SupportTicketActivityDto['activityType']): boolean =>
    activityType === 'TICKET_ASSIGNED' ||
    activityType === 'TICKET_REASSIGNED' ||
    activityType === 'CAPACITY_OVERRIDDEN';

export const SupportAdminThread: React.FC<SupportAdminThreadProps> = ({
    ticket,
    messages,
    activities,
    canReplayAudit,
    replayingActivityId,
    onPresignAttachment,
    onReplayAudit,
}) => {
    return (
        <div className={styles.threadStack}>
            <section className={styles.descriptionCard}>
                <div className={styles.messageHeader}>
                    <span className={styles.senderLabel}>Initial Request Description</span>
                    <span className={styles.timestamp}>{formatSupportDateTime(ticket.createdAt)}</span>
                </div>
                <p className={styles.messageBody}>{ticket.description}</p>
                {ticket.resolutionSummary && isTicketTerminal(ticket.status) && (
                    <div className={styles.resolutionBox}>
                        <strong>Resolution Summary:</strong> {ticket.resolutionSummary}
                    </div>
                )}
                {ticket.reopenedAt && !isTicketTerminal(ticket.status) && (
                    <div className={styles.reopenedBox}>
                        <strong>Reopened ({formatSupportDateTime(ticket.reopenedAt)}):</strong> Ticket returned to
                        active review.
                        {ticket.resolutionSummary && (
                            <span className={styles.priorResolutionNote}>
                                {' '}
                                Prior resolution note: {ticket.resolutionSummary}
                            </span>
                        )}
                    </div>
                )}
            </section>

            <section className={styles.sectionBlock} aria-label="Ticket conversation">
                <h3 className={styles.sectionTitle}>Conversation ({messages.length})</h3>
                {messages.length === 0 ? (
                    <p className={styles.emptyText}>No messages posted yet.</p>
                ) : (
                    <div className={styles.messageList}>
                        {messages.map((msg) => {
                            const isInternal = msg.visibility === 'INTERNAL_NOTE';
                            const displaySender =
                                msg.senderType === 'ADMIN' && !isInternal
                                    ? msg.senderDisplayAlias || ADMIN_SUPPORT_POLICY.STAFF_PUBLIC_ALIAS
                                    : msg.senderDisplayAlias;

                            return (
                                <article
                                    key={msg.id}
                                    className={`${styles.messageCard} ${isInternal ? styles.internalNoteCard : ''}`}
                                >
                                    <div className={styles.messageHeader}>
                                        <div className={styles.senderMeta}>
                                            <span className={styles.senderLabel}>{displaySender}</span>
                                            <span
                                                className={`${styles.visibilityBadge} ${isInternal ? styles.internalBadge : styles.publicBadge}`}
                                            >
                                                {isInternal ? 'INTERNAL NOTE' : 'PUBLIC'}
                                            </span>
                                        </div>
                                        <span className={styles.timestamp}>{formatSupportDateTime(msg.createdAt)}</span>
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
                            );
                        })}
                    </div>
                )}
            </section>

            <section className={styles.sectionBlock} aria-label="Ticket activity log">
                <h3 className={styles.sectionTitle}>Activity Timeline ({activities.length})</h3>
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
            </section>
        </div>
    );
};
