import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { SUPPORT_TICKET_CATEGORY_LABELS, SUPPORT_TICKET_STATUS_LABELS } from '../constants/support.constants';
import type { SupportTicketSummaryResponseDto, TicketStatus } from '../types/support.types';
import styles from './support-ticket-list.module.css';

type TicketFilterTab = 'ALL' | 'ACTIVE' | 'WAITING_FOR_USER' | 'RESOLVED_CLOSED';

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
    onCreateRequest?: () => void;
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

const getCardAccentClass = (status: TicketStatus): string => {
    switch (status) {
        case 'WAITING_FOR_USER':
            return `${styles.ticketCard} ${styles.cardAccentWaiting}`;
        case 'RESOLVED':
            return `${styles.ticketCard} ${styles.cardAccentResolved}`;
        case 'CLOSED':
            return `${styles.ticketCard} ${styles.cardAccentClosed}`;
        default:
            return `${styles.ticketCard} ${styles.cardAccentActive}`;
    }
};

const matchesFilterTab = (status: TicketStatus, tab: TicketFilterTab): boolean => {
    switch (tab) {
        case 'WAITING_FOR_USER':
            return status === 'WAITING_FOR_USER';
        case 'RESOLVED_CLOSED':
            return status === 'RESOLVED' || status === 'CLOSED';
        case 'ACTIVE':
            return status !== 'WAITING_FOR_USER' && status !== 'RESOLVED' && status !== 'CLOSED';
        default:
            return true;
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
    onCreateRequest,
}: SupportTicketListProps) => {
    const [activeFilter, setActiveFilter] = useState<TicketFilterTab>('ALL');
    const [searchQuery, setSearchQuery] = useState('');

    const filterCounts = useMemo(
        () => ({
            ALL: tickets.length,
            ACTIVE: tickets.filter((ticket) => matchesFilterTab(ticket.status, 'ACTIVE')).length,
            WAITING_FOR_USER: tickets.filter((ticket) => matchesFilterTab(ticket.status, 'WAITING_FOR_USER')).length,
            RESOLVED_CLOSED: tickets.filter((ticket) => matchesFilterTab(ticket.status, 'RESOLVED_CLOSED')).length,
        }),
        [tickets],
    );

    const filteredTickets = useMemo(() => {
        const normalizedQuery = searchQuery.trim().toLowerCase();
        return tickets.filter((ticket) => {
            if (!matchesFilterTab(ticket.status, activeFilter)) {
                return false;
            }
            if (!normalizedQuery) {
                return true;
            }
            return (
                ticket.subject.toLowerCase().includes(normalizedQuery) ||
                ticket.ticketCode.toLowerCase().includes(normalizedQuery)
            );
        });
    }, [tickets, activeFilter, searchQuery]);

    const filterTabs: { id: TicketFilterTab; label: string; count: number }[] = [
        { id: 'ALL', label: 'All', count: filterCounts.ALL },
        { id: 'ACTIVE', label: 'Active', count: filterCounts.ACTIVE },
        { id: 'WAITING_FOR_USER', label: 'Waiting for You', count: filterCounts.WAITING_FOR_USER },
        { id: 'RESOLVED_CLOSED', label: 'Resolved / Closed', count: filterCounts.RESOLVED_CLOSED },
    ];

    return (
        <section className={styles.listSection} aria-labelledby="support-tickets-heading">
            <div className={styles.listHeader}>
                <div className={styles.listTitleGroup}>
                    <h2 id="support-tickets-heading" className={styles.listTitle}>
                        Your Support Tickets
                    </h2>
                    <span className={styles.totalBadge}>{total} total</span>
                </div>
            </div>

            {!isLoading && !errorMessage && tickets.length > 0 && (
                <div className={styles.controlsBar}>
                    <div className={styles.filterPills} role="tablist" aria-label="Filter support tickets">
                        {filterTabs.map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={activeFilter === tab.id}
                                className={`${styles.filterPill} ${activeFilter === tab.id ? styles.filterPillActive : ''}`}
                                onClick={() => setActiveFilter(tab.id)}
                            >
                                <span>{tab.label}</span>
                                <span className={styles.filterCount}>{tab.count}</span>
                            </button>
                        ))}
                    </div>

                    <input
                        type="search"
                        className={styles.searchInput}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by subject or code..."
                        aria-label="Search support tickets"
                    />
                </div>
            )}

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
                    {onCreateRequest && (
                        <button type="button" className={styles.emptyCreateBtn} onClick={onCreateRequest}>
                            + New Support Request
                        </button>
                    )}
                </div>
            ) : filteredTickets.length === 0 ? (
                <div className={styles.stateCard}>
                    <h3 className={styles.stateTitle}>No matching tickets</h3>
                    <p className={styles.stateBody}>Try clearing your search or switching status filters.</p>
                    <button
                        type="button"
                        className={styles.retryBtn}
                        onClick={() => {
                            setActiveFilter('ALL');
                            setSearchQuery('');
                        }}
                    >
                        Clear Filters
                    </button>
                </div>
            ) : (
                <>
                    <div className={styles.cardsStack}>
                        {filteredTickets.map((ticket) => (
                            <Link
                                key={ticket.id}
                                to={APP_ROUTES.SUPPORT.TICKET_DETAIL(ticket.id)}
                                className={getCardAccentClass(ticket.status)}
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
                                    <div className={styles.metaLeft}>
                                        <span className={styles.categoryChip}>
                                            {ticket.category
                                                ? SUPPORT_TICKET_CATEGORY_LABELS[ticket.category]
                                                : 'General Inquiry'}
                                        </span>
                                        <span>
                                            {ticket.messageCount} {ticket.messageCount === 1 ? 'message' : 'messages'}
                                            {' \u00b7 '}
                                            Updated {formatTimestamp(ticket.lastMessageAt)}
                                        </span>
                                    </div>
                                    <span className={styles.openCue}>Open &rarr;</span>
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
