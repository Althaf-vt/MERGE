import { Link } from 'react-router-dom';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { SUPPORT_TICKET_CATEGORY_LABELS, SUPPORT_TICKET_STATUS_LABELS } from '../constants/support.constants';
import type { SupportTicketSummaryResponseDto, TicketStatus } from '../types/support.types';
import styles from './support-ticket-list.module.css';

export interface SupportTicketListProps {
    tickets: SupportTicketSummaryResponseDto[];
    page: number;
    totalPages: number;
    total: number;
    isLoading: boolean;
    isFetching: boolean;
    errorMessage: string | null;
    onPageChange: (nextPage: number) => void;
    onRetry: () => void;
}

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

const formatTimestamp = (iso: string): string => {
    const parsed = new Date(iso);
    if (Number.isNaN(parsed.getTime())) {
        return iso;
    }
    return parsed.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
};

export const SupportTicketList = ({
    tickets,
    page,
    totalPages,
    total,
    isLoading,
    isFetching,
    errorMessage,
    onPageChange,
    onRetry,
}: SupportTicketListProps) => {
    return (
        <section className={styles.listSection} aria-labelledby="support-tickets-heading">
            <div className={styles.listHeader}>
                <h2 id="support-tickets-heading" className={styles.listTitle}>
                    Your Support Tickets
                </h2>
                <span className={styles.totalBadge}>{total} total</span>
            </div>

            {isLoading ? (
                <div className={styles.cardsStack}>
                    <div className={styles.skeletonCard} />
                    <div className={styles.skeletonCard} />
                    <div className={styles.skeletonCard} />
                </div>
            ) : errorMessage ? (
                <div className={styles.stateCard} role="alert">
                    <h3 className={styles.stateTitle}>Unable to load tickets</h3>
                    <p className={styles.stateBody}>{errorMessage}</p>
                    <button type="button" className={styles.retryBtn} onClick={onRetry}>
                        Try Again
                    </button>
                </div>
            ) : tickets.length === 0 ? (
                <div className={styles.stateCard}>
                    <h3 className={styles.stateTitle}>No support tickets yet</h3>
                    <p className={styles.stateBody}>
                        When you submit a request, your ticket history and replies will appear here.
                    </p>
                </div>
            ) : (
                <>
                    <div className={styles.cardsStack}>
                        {tickets.map((ticket) => (
                            <Link
                                key={ticket.id}
                                to={APP_ROUTES.SUPPORT.TICKET_DETAIL(ticket.id)}
                                className={styles.ticketCard}
                            >
                                <div className={styles.cardTopRow}>
                                    <span className={styles.ticketCode}>{ticket.ticketCode}</span>
                                    <div className={styles.badgesRow}>
                                        {ticket.isEscalated && <span className={styles.escalatedBadge}>Escalated</span>}
                                        <span className={styles.priorityBadge}>{ticket.priority}</span>
                                        <span className={getStatusBadgeClass(ticket.status)}>
                                            {SUPPORT_TICKET_STATUS_LABELS[ticket.status]}
                                        </span>
                                    </div>
                                </div>

                                <h3 className={styles.subject}>{ticket.subject}</h3>

                                <div className={styles.metaRow}>
                                    <span>
                                        {ticket.category
                                            ? SUPPORT_TICKET_CATEGORY_LABELS[ticket.category]
                                            : 'General Inquiry'}
                                    </span>
                                    <span>
                                        {ticket.messageCount} {ticket.messageCount === 1 ? 'message' : 'messages'} ·
                                        Updated {formatTimestamp(ticket.lastMessageAt)}
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>

                    {totalPages > 1 && (
                        <div className={styles.paginationRow}>
                            <button
                                type="button"
                                className={styles.pageBtn}
                                onClick={() => onPageChange(page - 1)}
                                disabled={page <= 1 || isFetching}
                            >
                                Previous
                            </button>
                            <span className={styles.pageInfo}>
                                Page {page} of {totalPages}
                            </span>
                            <button
                                type="button"
                                className={styles.pageBtn}
                                onClick={() => onPageChange(page + 1)}
                                disabled={page >= totalPages || isFetching}
                            >
                                Next
                            </button>
                        </div>
                    )}
                </>
            )}
        </section>
    );
};
