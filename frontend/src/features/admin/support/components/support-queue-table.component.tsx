import React from 'react';
import {
    ADMIN_SUPPORT_QUEUE_TABS,
    CLASSIFICATION_STATUS_LABELS,
    TICKET_PRIORITY_LABELS,
    TICKET_STATUS_LABELS,
} from '../constants/admin-support.constants';
import { formatSupportDateTime, getSlaStatusLabel } from '../utils/admin-support.utils';
import type {
    AdminSupportQueueItemDto,
    AdminSupportQueueView,
    AdminSupportQueueViewCounts,
} from '../types/admin-support.types';
import styles from './support-queue-components.module.css';

interface SupportQueueTableProps {
    activeView: AdminSupportQueueView;
    onViewChange: (view: AdminSupportQueueView) => void;
    slaDueBefore: string;
    onSlaDueBeforeChange: (value: string) => void;
    items: AdminSupportQueueItemDto[];
    viewCounts?: AdminSupportQueueViewCounts;
    canTriage: boolean;
    canReviewSafety: boolean;
    total: number;
    page: number;
    totalPages: number;
    isLoading: boolean;
    onPageChange: (page: number) => void;
    onSelectTicket: (ticketId: string) => void;
}

const isUrgentQueueView = (view: AdminSupportQueueView): boolean =>
    view === 'NEEDS_MANUAL_TRIAGE' || view === 'ESCALATED_SAFETY' || view === 'SLA_DUE_OR_BREACHED';

export const SupportQueueTable: React.FC<SupportQueueTableProps> = ({
    activeView,
    onViewChange,
    slaDueBefore,
    onSlaDueBeforeChange,
    items,
    viewCounts,
    canTriage,
    canReviewSafety,
    total,
    page,
    totalPages,
    isLoading,
    onPageChange,
    onSelectTicket,
}) => {
    const visibleTabs = ADMIN_SUPPORT_QUEUE_TABS.filter((tab) => {
        if (tab.key === 'NEEDS_MANUAL_TRIAGE' && !canTriage) return false;
        if (tab.key === 'ESCALATED_SAFETY' && !canReviewSafety) return false;
        return true;
    });

    return (
        <section className={styles.queueSection} aria-label="Support ticket queue">
            <div className={styles.toolbar}>
                <div className={styles.tabs} role="tablist" aria-label="Support queue views">
                    {visibleTabs.map((tab) => {
                        const count = viewCounts?.[tab.key] ?? 0;
                        const urgent = isUrgentQueueView(tab.key);
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                role="tab"
                                aria-selected={activeView === tab.key}
                                className={`${styles.tabButton} ${activeView === tab.key ? styles.tabActive : ''}`}
                                onClick={() => onViewChange(tab.key)}
                            >
                                <span>{tab.label}</span>
                                {count > 0 && (
                                    <span
                                        className={`${styles.tabCount} ${urgent ? styles.tabCountUrgent : styles.tabCountNormal}`}
                                    >
                                        {count}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
                <div className={styles.filterGroup}>
                    <label className={styles.filterLabel} htmlFor="support-sla-due-before">
                        SLA Due Before
                    </label>
                    <input
                        id="support-sla-due-before"
                        type="datetime-local"
                        className={styles.dateInput}
                        value={slaDueBefore}
                        onChange={(e) => onSlaDueBeforeChange(e.target.value)}
                    />
                    {slaDueBefore && (
                        <button type="button" className={styles.clearBtn} onClick={() => onSlaDueBeforeChange('')}>
                            Clear
                        </button>
                    )}
                </div>
            </div>

            <div className={styles.tableWrapper}>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>Ticket</th>
                            <th>Subject &amp; Topic</th>
                            <th>Priority</th>
                            <th>Status</th>
                            <th>Triage / Pool</th>
                            <th>Assignee</th>
                            <th>SLA</th>
                            <th>Updated</th>
                            <th />
                        </tr>
                    </thead>
                    <tbody>
                        {isLoading ? (
                            <tr>
                                <td colSpan={9} className={styles.emptyCell}>
                                    Loading support queue...
                                </td>
                            </tr>
                        ) : items.length === 0 ? (
                            <tr>
                                <td colSpan={9} className={styles.emptyCell}>
                                    No tickets match this queue view.
                                </td>
                            </tr>
                        ) : (
                            items.map((ticket) => {
                                const slaInfo = getSlaStatusLabel(ticket.sla);
                                return (
                                    <tr
                                        key={ticket.id}
                                        className={styles.row}
                                        onClick={() => onSelectTicket(ticket.id)}
                                    >
                                        <td>
                                            <div className={styles.ticketCode}>{ticket.ticketCode}</div>
                                            {ticket.isEscalated && (
                                                <span className={styles.escalatedTag}>Escalated</span>
                                            )}
                                        </td>
                                        <td>
                                            <div className={styles.subject}>{ticket.subject}</div>
                                            <div className={styles.metaText}>
                                                {ticket.topic || ticket.category || 'Unclassified'}
                                            </div>
                                        </td>
                                        <td>
                                            <span className={`${styles.badge} ${styles[`priority${ticket.priority}`]}`}>
                                                {TICKET_PRIORITY_LABELS[ticket.priority]}
                                            </span>
                                        </td>
                                        <td>
                                            <span className={styles.badge}>{TICKET_STATUS_LABELS[ticket.status]}</span>
                                        </td>
                                        <td>
                                            <div>{CLASSIFICATION_STATUS_LABELS[ticket.classificationStatus]}</div>
                                            <div className={styles.metaText}>{ticket.routingPool || 'No pool'}</div>
                                        </td>
                                        <td className={styles.metaText}>
                                            {ticket.assignedTo ? `${ticket.assignedTo.slice(0, 8)}…` : 'Unassigned'}
                                        </td>
                                        <td>
                                            <span className={slaInfo.isUrgent ? styles.slaUrgent : styles.slaNormal}>
                                                {slaInfo.label}
                                            </span>
                                        </td>
                                        <td className={styles.metaText}>{formatSupportDateTime(ticket.updatedAt)}</td>
                                        <td>
                                            <button
                                                type="button"
                                                className={styles.openBtn}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onSelectTicket(ticket.id);
                                                }}
                                            >
                                                Open
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            <div className={styles.pagination}>
                <span className={styles.metaText}>
                    Showing page {page} of {Math.max(1, totalPages)} ({total} tickets)
                </span>
                <div className={styles.pageButtons}>
                    <button
                        type="button"
                        className={styles.pageBtn}
                        disabled={page <= 1}
                        onClick={() => onPageChange(page - 1)}
                    >
                        Previous
                    </button>
                    <button
                        type="button"
                        className={styles.pageBtn}
                        disabled={page >= totalPages}
                        onClick={() => onPageChange(page + 1)}
                    >
                        Next
                    </button>
                </div>
            </div>
        </section>
    );
};
