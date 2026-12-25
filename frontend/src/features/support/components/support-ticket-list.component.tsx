import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { SUPPORT_TICKET_CATEGORY_LABELS, SUPPORT_TICKET_STATUS_LABELS } from '../constants/support.constants';
import type { SupportTicketSummaryResponseDto, TicketStatus } from '../types/support.types';
import styles from './support-ticket-list.module.css';

type TicketFilterTab = 'ALL' | 'ACTIVE' | 'WAITING_FOR_USER' | 'RESOLVED_CLOSED';

export interface SupportTicketListProps {
    tickets: SupportTicketSummaryResponseDto[];
    page: number;
    totalPages: number;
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

const getStatusDotClass = (status: TicketStatus): string => {
    switch (status) {
        case 'WAITING_FOR_USER':
            return styles.dotWaiting;
        case 'RESOLVED':
            return styles.dotResolved;
        case 'CLOSED':
            return styles.dotClosed;
        default:
            return styles.dotActive;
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
    const day = String(parsed.getDate()).padStart(2, '0');
    const month = String(parsed.getMonth() + 1).padStart(2, '0');
    const year = String(parsed.getFullYear()).slice(-2);
    return `${day}/${month}/${year}`;
};

export const SupportTicketList = ({
    tickets,
    page,
    totalPages,
    isLoading,
    isFetching,
    errorMessage,
    onPageChange,
    onRetry,
    onCreateRequest,
}: SupportTicketListProps) => {
    const shouldReduceMotion = useReducedMotion();
    const [activeFilter, setActiveFilter] = useState<TicketFilterTab>('ALL');
    const [hoveredFilter, setHoveredFilter] = useState<TicketFilterTab | null>(null);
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
        { id: 'WAITING_FOR_USER', label: 'Awaiting', count: filterCounts.WAITING_FOR_USER },
        { id: 'RESOLVED_CLOSED', label: 'Resolved', count: filterCounts.RESOLVED_CLOSED },
    ];

    const viewKey = isLoading
        ? 'loading'
        : errorMessage
          ? 'error'
          : tickets.length === 0
            ? 'empty'
            : filteredTickets.length === 0
              ? 'no-match'
              : `list-${activeFilter}-${page}`;

    return (
        <section className={styles.listSection} aria-label="Support tickets">
            {!isLoading && !errorMessage && tickets.length > 0 && (
                <div className={styles.controlsBar}>
                    <div
                        className={styles.filterTrack}
                        role="tablist"
                        aria-label="Filter support tickets"
                        onMouseLeave={() => setHoveredFilter(null)}
                    >
                        {filterTabs.map((tab) => {
                            const isActive = activeFilter === tab.id;
                            const isHovered = hoveredFilter === tab.id;

                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    className={`${styles.filterTab} ${isActive ? styles.filterTabActive : ''}`}
                                    onClick={() => setActiveFilter(tab.id)}
                                    onMouseEnter={() => setHoveredFilter(tab.id)}
                                >
                                    {isHovered && !isActive && !shouldReduceMotion && (
                                        <motion.span
                                            layoutId="support-filter-hover-pill"
                                            className={styles.filterHoverPill}
                                            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                                            aria-hidden="true"
                                        />
                                    )}
                                    {isActive && !shouldReduceMotion && (
                                        <motion.span
                                            layoutId="support-filter-active-pill"
                                            className={styles.filterActivePill}
                                            transition={{ type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }}
                                            aria-hidden="true"
                                        />
                                    )}
                                    <span className={styles.filterLabel}>{tab.label}</span>
                                    <span className={styles.filterCount}>{tab.count}</span>
                                </button>
                            );
                        })}
                    </div>

                    <div className={styles.searchBox}>
                        <svg
                            className={styles.searchIcon}
                            width="15"
                            height="15"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <circle cx="11" cy="11" r="8" />
                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                        <input
                            type="search"
                            className={styles.searchInput}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search tickets..."
                            aria-label="Search support tickets"
                        />
                    </div>
                </div>
            )}

            <AnimatePresence mode="wait">
                <motion.div
                    key={viewKey}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: SILK_EASE }}
                >
                    {isLoading ? (
                        <div className={styles.cardsStack}>
                            <div className={styles.skeletonCard} />
                            <div className={styles.skeletonCard} />
                            <div className={styles.skeletonCard} />
                        </div>
                    ) : errorMessage ? (
                        <div className={styles.stateCard} role="alert">
                            <div className={styles.stateMedallionError} aria-hidden="true">
                                <svg
                                    width="26"
                                    height="26"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <circle cx="12" cy="12" r="10" />
                                    <line x1="12" y1="8" x2="12" y2="12" />
                                    <line x1="12" y1="16" x2="12.01" y2="16" />
                                </svg>
                            </div>
                            <h3 className={styles.stateTitle}>Unable to load tickets</h3>
                            <p className={styles.stateBody}>{errorMessage}</p>
                            <motion.button
                                type="button"
                                className={styles.retryBtn}
                                onClick={onRetry}
                                whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                            >
                                Try Again
                            </motion.button>
                        </div>
                    ) : tickets.length === 0 ? (
                        <div className={styles.stateCard}>
                            <div className={styles.stateMedallion} aria-hidden="true">
                                <svg
                                    width="26"
                                    height="26"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                                </svg>
                            </div>
                            <h3 className={styles.stateTitle}>No support tickets yet</h3>
                            <p className={styles.stateBody}>
                                When you submit a request, your ticket history and replies will appear here.
                            </p>
                            {onCreateRequest && (
                                <motion.button
                                    type="button"
                                    className={styles.emptyCreateBtn}
                                    onClick={onCreateRequest}
                                    whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                                >
                                    New Support Request
                                </motion.button>
                            )}
                        </div>
                    ) : filteredTickets.length === 0 ? (
                        <div className={styles.stateCard}>
                            <div className={styles.stateMedallion} aria-hidden="true">
                                <svg
                                    width="26"
                                    height="26"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <circle cx="11" cy="11" r="8" />
                                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                                </svg>
                            </div>
                            <h3 className={styles.stateTitle}>No matching tickets</h3>
                            <p className={styles.stateBody}>Try clearing your search or switching status filters.</p>
                            <motion.button
                                type="button"
                                className={styles.retryBtn}
                                onClick={() => {
                                    setActiveFilter('ALL');
                                    setSearchQuery('');
                                }}
                                whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                            >
                                Clear Filters
                            </motion.button>
                        </div>
                    ) : (
                        <>
                            <div className={styles.cardsStack}>
                                {filteredTickets.map((ticket, idx) => (
                                    <motion.div
                                        key={ticket.id}
                                        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{
                                            duration: shouldReduceMotion ? 0 : 0.34,
                                            delay: shouldReduceMotion ? 0 : Math.min(idx * 0.04, 0.27),
                                            ease: EXPO_EASE,
                                        }}
                                    >
                                        <Link
                                            to={APP_ROUTES.SUPPORT.TICKET_DETAIL(ticket.id)}
                                            className={styles.ticketCard}
                                        >
                                            <div className={styles.cardTopRow}>
                                                <div className={styles.cardTitleBlock}>
                                                    <span
                                                        className={`${styles.statusDot} ${getStatusDotClass(ticket.status)}`}
                                                        aria-hidden="true"
                                                    />
                                                    <h3 className={styles.subject}>{ticket.subject}</h3>
                                                </div>
                                                <div className={styles.badgesRow}>
                                                    {ticket.isEscalated && (
                                                        <span className={styles.escalatedBadge}>Escalated</span>
                                                    )}
                                                    <span className={getStatusBadgeClass(ticket.status)}>
                                                        {SUPPORT_TICKET_STATUS_LABELS[ticket.status]}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className={styles.metaRow}>
                                                <div className={styles.metaLeft}>
                                                    <span className={styles.categoryChip}>
                                                        {ticket.category
                                                            ? SUPPORT_TICKET_CATEGORY_LABELS[ticket.category]
                                                            : 'General Inquiry'}
                                                    </span>
                                                    <span className={styles.metaText}>
                                                        {ticket.messageCount}{' '}
                                                        {ticket.messageCount === 1 ? 'message' : 'messages'}
                                                        {' • '}
                                                        {formatTimestamp(ticket.lastMessageAt)}
                                                    </span>
                                                </div>
                                                <span className={styles.openCue} aria-hidden="true">
                                                    <svg
                                                        width="15"
                                                        height="15"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2.2"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    >
                                                        <polyline points="9 18 15 12 9 6" />
                                                    </svg>
                                                </span>
                                            </div>
                                        </Link>
                                    </motion.div>
                                ))}
                            </div>

                            {totalPages > 1 && (
                                <div className={styles.paginationRow}>
                                    <motion.button
                                        type="button"
                                        className={styles.pageBtn}
                                        onClick={() => onPageChange(page - 1)}
                                        disabled={page <= 1 || isFetching}
                                        whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                                        whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                                    >
                                        Previous
                                    </motion.button>
                                    <span className={styles.pageInfo}>
                                        Page {page} of {totalPages}
                                    </span>
                                    <motion.button
                                        type="button"
                                        className={styles.pageBtn}
                                        onClick={() => onPageChange(page + 1)}
                                        disabled={page >= totalPages || isFetching}
                                        whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                                        whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                                    >
                                        Next
                                    </motion.button>
                                </div>
                            )}
                        </>
                    )}
                </motion.div>
            </AnimatePresence>
        </section>
    );
};
