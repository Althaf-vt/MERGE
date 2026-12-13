import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    SUPPORT_POLICY,
    SUPPORT_TICKET_CATEGORY_LABELS,
    SUPPORT_TICKET_STATUS_LABELS,
} from '../constants/support.constants';
import type { SupportMessageResponseDto, SupportTicketDetailResponseDto, TicketStatus } from '../types/support.types';
import { SupportAttachmentList } from './support-attachment-list.component';
import { SupportMessageComposer } from './support-message-composer.component';
import styles from './support-ticket-thread.module.css';

export interface SupportFollowUpAction {
    label: string;
    to?: string;
    onClick?: () => void;
}

export interface SupportTicketThreadProps {
    ticket: SupportTicketDetailResponseDto;
    messages: SupportMessageResponseDto[];
    isReplying: boolean;
    isReopening: boolean;
    onSendReply: (body: string, attachments: File[]) => Promise<void>;
    onReopen: () => Promise<void>;
    onDownloadAttachment: (messageId: string, attachmentIndex: number) => Promise<void>;
    followUpAction?: SupportFollowUpAction;
}

const MS_PER_DAY = 86_400_000;

const getStatusBadgeClass = (status: TicketStatus): string => {
    switch (status) {
        case 'WAITING_FOR_USER':
            return `${styles.statusBadge} ${styles.statusWaitingUser}`;
        case 'RESOLVED':
            return `${styles.statusBadge} ${styles.statusResolved}`;
        case 'CLOSED':
            return `${styles.statusBadge} ${styles.statusClosed}`;
        default:
            return styles.statusBadge;
    }
};

const formatDateTime = (iso: string): string => {
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) {
        return iso;
    }
    return parsed.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

const formatBubbleTime = (iso: string): string => {
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) {
        return iso;
    }
    return parsed.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

const isWithinReopenWindow = (ticket: SupportTicketDetailResponseDto): boolean => {
    if (ticket.status !== 'RESOLVED' || !ticket.resolvedAt) {
        return false;
    }
    const resolvedTime = new Date(ticket.resolvedAt).getTime();
    if (Number.isNaN(resolvedTime)) {
        return false;
    }
    return Date.now() - resolvedTime <= SUPPORT_POLICY.REOPEN_WINDOW_DAYS * MS_PER_DAY;
};

const canReplyToStatus = (status: TicketStatus): boolean => status !== 'RESOLVED' && status !== 'CLOSED';

export const SupportTicketThread = ({
    ticket,
    messages,
    isReplying,
    isReopening,
    onSendReply,
    onReopen,
    onDownloadAttachment,
    followUpAction,
}: SupportTicketThreadProps) => {
    const [reopenError, setReopenError] = useState<string | null>(null);
    const chatFeedRef = useRef<HTMLDivElement | null>(null);

    const isResolvedOrClosed = ticket.status === 'RESOLVED' || ticket.status === 'CLOSED';
    const isReopenedActive = Boolean(ticket.reopenedAt) && !isResolvedOrClosed;
    const showReopen = isWithinReopenWindow(ticket);
    const showComposer = canReplyToStatus(ticket.status);

    useEffect(() => {
        const el = chatFeedRef.current;
        if (el) {
            el.scrollTop = el.scrollHeight;
        }
    }, [messages.length]);

    const handleReopenClick = async () => {
        setReopenError(null);
        try {
            await onReopen();
        } catch (err: unknown) {
            setReopenError(err instanceof Error ? err.message : 'Unable to reopen this ticket.');
        }
    };

    return (
        <div className={styles.threadStack}>
            <section className={styles.summaryCard} aria-labelledby="ticket-detail-subject">
                <div className={styles.topRow}>
                    <span className={styles.ticketCode}>{ticket.ticketCode}</span>
                    <div className={styles.badgesRow}>
                        {ticket.isEscalated && <span className={styles.escalatedBadge}>Escalated</span>}
                        <span className={styles.priorityBadge}>{ticket.priority}</span>
                        {isReopenedActive && <span className={styles.reopenedBadge}>Reopened</span>}
                        <span className={getStatusBadgeClass(ticket.status)}>
                            {SUPPORT_TICKET_STATUS_LABELS[ticket.status]}
                        </span>
                    </div>
                </div>

                <h1 id="ticket-detail-subject" className={styles.subject}>
                    {ticket.subject}
                </h1>

                <div className={styles.metaGrid}>
                    <span>
                        Category:{' '}
                        {ticket.category ? SUPPORT_TICKET_CATEGORY_LABELS[ticket.category] : 'General Inquiry'}
                    </span>
                    <span>Created: {formatDateTime(ticket.createdAt)}</span>
                    <span>Updated: {formatDateTime(ticket.updatedAt)}</span>
                    {ticket.reopenedAt && <span>Reopened: {formatDateTime(ticket.reopenedAt)}</span>}
                </div>

                <p className={styles.description}>{ticket.description}</p>

                {isResolvedOrClosed && ticket.resolutionSummary && (
                    <div className={styles.resolutionBox}>
                        <p className={styles.resolutionTitle}>Resolution Summary</p>
                        <p style={{ margin: 0 }}>{ticket.resolutionSummary}</p>
                    </div>
                )}

                {isReopenedActive && ticket.reopenedAt && (
                    <div className={styles.reopenedBox}>
                        <p className={styles.reopenedTitle}>Ticket Reopened ({formatDateTime(ticket.reopenedAt)})</p>
                        <p className={styles.reopenedBody}>
                            This ticket was reopened and is back under active review by MERGE Support.
                        </p>
                        {ticket.resolutionSummary && (
                            <details className={styles.priorResolutionDetails}>
                                <summary>View previous resolution note</summary>
                                <p>{ticket.resolutionSummary}</p>
                            </details>
                        )}
                    </div>
                )}

                {showReopen && (
                    <div className={styles.lifecycleBar}>
                        <p className={styles.lifecycleNote}>
                            Need more help? You can reopen this resolved ticket within{' '}
                            {SUPPORT_POLICY.REOPEN_WINDOW_DAYS} days of resolution.
                        </p>
                        <button
                            type="button"
                            className={styles.secondaryBtn}
                            onClick={handleReopenClick}
                            disabled={isReopening}
                        >
                            {isReopening ? 'Reopening...' : 'Reopen Ticket'}
                        </button>
                    </div>
                )}

                {ticket.status === 'CLOSED' && followUpAction && (
                    <div className={styles.lifecycleBar}>
                        <p className={styles.lifecycleNote}>
                            This ticket is closed. If you still need assistance, you can start a linked follow-up.
                        </p>
                        {followUpAction.to ? (
                            <Link to={followUpAction.to} className={styles.secondaryBtn}>
                                {followUpAction.label}
                            </Link>
                        ) : (
                            <button type="button" className={styles.secondaryBtn} onClick={followUpAction.onClick}>
                                {followUpAction.label}
                            </button>
                        )}
                    </div>
                )}

                {reopenError && (
                    <div className={styles.errorAlert} role="alert">
                        {reopenError}
                    </div>
                )}
            </section>

            <section className={styles.chatPanel} aria-labelledby="ticket-messages-heading">
                <div className={styles.chatHeader}>
                    <div className={styles.chatHeaderLeft}>
                        <h2 id="ticket-messages-heading" className={styles.sectionHeading}>
                            Conversation
                        </h2>
                        <span className={styles.countPill}>{messages.length}</span>
                    </div>
                    <span className={styles.chatSubtitle}>You &amp; {SUPPORT_POLICY.STAFF_PUBLIC_ALIAS}</span>
                </div>

                <div ref={chatFeedRef} className={styles.chatFeed} role="log" aria-live="polite">
                    {messages.length === 0 ? (
                        <div className={styles.emptyMessages}>No replies have been posted yet.</div>
                    ) : (
                        messages.map((message) => {
                            if (message.senderType === 'SYSTEM') {
                                return (
                                    <div key={message.id} className={styles.systemPill}>
                                        <span>{message.body}</span>
                                        <span className={styles.systemDate}>{formatBubbleTime(message.createdAt)}</span>
                                    </div>
                                );
                            }

                            const isUser = message.senderType === 'USER';
                            return (
                                <div
                                    key={message.id}
                                    className={`${styles.chatRow} ${isUser ? styles.chatRowUser : styles.chatRowStaff}`}
                                >
                                    {!isUser && (
                                        <div className={styles.staffAvatar} aria-hidden="true">
                                            M
                                        </div>
                                    )}
                                    <article
                                        className={`${styles.chatBubble} ${
                                            isUser ? styles.chatBubbleUser : styles.chatBubbleStaff
                                        }`}
                                    >
                                        <div className={styles.bubbleMeta}>
                                            <span
                                                className={`${styles.senderAlias} ${isUser ? styles.senderAliasUser : ''}`}
                                            >
                                                {isUser ? 'You' : message.senderDisplayAlias}
                                            </span>
                                            <span
                                                className={`${styles.messageDate} ${isUser ? styles.messageDateUser : ''}`}
                                            >
                                                {formatBubbleTime(message.createdAt)}
                                            </span>
                                        </div>
                                        <p className={`${styles.messageBody} ${isUser ? styles.messageBodyUser : ''}`}>
                                            {message.body}
                                        </p>
                                        <SupportAttachmentList
                                            messageId={message.id}
                                            attachments={message.attachments}
                                            onDownloadAttachment={onDownloadAttachment}
                                        />
                                    </article>
                                </div>
                            );
                        })
                    )}
                </div>

                {showComposer && (
                    <div className={styles.composerDock}>
                        <SupportMessageComposer isSubmitting={isReplying} onSendReply={onSendReply} />
                    </div>
                )}
            </section>
        </div>
    );
};
