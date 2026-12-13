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
    onResolveAttachmentUrl: (messageId: string, attachmentIndex: number) => Promise<string | null>;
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
    onResolveAttachmentUrl,
    followUpAction,
}: SupportTicketThreadProps) => {
    const [reopenError, setReopenError] = useState<string | null>(null);
    const [showDetails, setShowDetails] = useState<boolean>(false);
    const chatFeedRef = useRef<HTMLDivElement | null>(null);

    const isResolvedOrClosed = ticket.status === 'RESOLVED' || ticket.status === 'CLOSED';
    const isReopenedActive = Boolean(ticket.reopenedAt) && !isResolvedOrClosed;
    const showReopen = isWithinReopenWindow(ticket);
    const showComposer = canReplyToStatus(ticket.status);

    useEffect(() => {
        if (chatFeedRef.current) {
            chatFeedRef.current.scrollTop = chatFeedRef.current.scrollHeight;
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
                    <div className={styles.titleBlock}>
                        <div className={styles.codeAndBadges}>
                            <span className={styles.ticketCode}>{ticket.ticketCode}</span>
                            {ticket.isEscalated && <span className={styles.escalatedBadge}>Escalated</span>}
                            <span className={styles.priorityBadge}>{ticket.priority}</span>
                            {isReopenedActive && <span className={styles.reopenedBadge}>Reopened</span>}
                            <span className={getStatusBadgeClass(ticket.status)}>
                                {SUPPORT_TICKET_STATUS_LABELS[ticket.status]}
                            </span>
                        </div>
                        <h1 id="ticket-detail-subject" className={styles.subject}>
                            {ticket.subject}
                        </h1>
                        <div className={styles.metaGrid}>
                            <span>
                                {ticket.category ? SUPPORT_TICKET_CATEGORY_LABELS[ticket.category] : 'General Inquiry'}
                            </span>
                            <span>·</span>
                            <span>Created {formatDateTime(ticket.createdAt)}</span>
                            {isReopenedActive && ticket.reopenedAt && (
                                <>
                                    <span>·</span>
                                    <span>Reopened {formatDateTime(ticket.reopenedAt)}</span>
                                </>
                            )}
                        </div>
                    </div>

                    <div className={styles.headerActions}>
                        <button
                            type="button"
                            className={styles.detailsToggleBtn}
                            onClick={() => setShowDetails((prev) => !prev)}
                            aria-expanded={showDetails}
                        >
                            {showDetails ? 'Hide details' : 'Details'}
                        </button>
                        {showReopen && (
                            <button
                                type="button"
                                className={styles.secondaryBtn}
                                onClick={handleReopenClick}
                                disabled={isReopening}
                            >
                                {isReopening ? 'Reopening...' : 'Reopen Ticket'}
                            </button>
                        )}
                        {ticket.status === 'CLOSED' &&
                            followUpAction &&
                            (followUpAction.to ? (
                                <Link to={followUpAction.to} className={styles.secondaryBtn}>
                                    {followUpAction.label}
                                </Link>
                            ) : (
                                <button type="button" className={styles.secondaryBtn} onClick={followUpAction.onClick}>
                                    {followUpAction.label}
                                </button>
                            ))}
                    </div>
                </div>

                {showDetails && (
                    <div className={styles.detailsDrawer}>
                        <p className={styles.description}>{ticket.description}</p>
                        <div className={styles.detailsMeta}>
                            <span>Last updated {formatDateTime(ticket.updatedAt)}</span>
                            {ticket.resolvedAt && <span>Resolved {formatDateTime(ticket.resolvedAt)}</span>}
                            {ticket.closedAt && <span>Closed {formatDateTime(ticket.closedAt)}</span>}
                        </div>
                        {isResolvedOrClosed && ticket.resolutionSummary && (
                            <p className={styles.priorResolutionNote}>Resolution note: {ticket.resolutionSummary}</p>
                        )}
                        {isResolvedOrClosed && ticket.resolutionSummary && (
                            <p className={styles.priorResolutionNote}>Resolution note: {ticket.resolutionSummary}</p>
                        )}
                        {isReopenedActive && ticket.resolutionSummary && (
                            <p className={styles.priorResolutionNote}>
                                Previous resolution note (before reopen): {ticket.resolutionSummary}
                            </p>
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
                                        <span className={styles.systemDate}>{formatDateTime(message.createdAt)}</span>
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
                                                {formatDateTime(message.createdAt)}
                                            </span>
                                        </div>
                                        <p className={`${styles.messageBody} ${isUser ? styles.messageBodyUser : ''}`}>
                                            {message.body}
                                        </p>
                                        <SupportAttachmentList
                                            messageId={message.id}
                                            attachments={message.attachments}
                                            onResolveAttachmentUrl={onResolveAttachmentUrl}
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
