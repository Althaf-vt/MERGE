import React from 'react';
import { Link } from 'react-router-dom';
import { APP_ROUTES } from '../../../../shared/constants/app-routes.constant';
import { CLASSIFICATION_STATUS_LABELS, TICKET_PRIORITY_LABELS } from '../constants/admin-support.constants';
import type { AdminSupportTicketDetailDto } from '../types/admin-support.types';
import { formatSupportDateTime, getSlaStatusLabel } from '../utils/admin-support.utils';
import styles from './support-detail-sidebar.module.css';

interface SupportRequesterSummaryProps {
    ticket: AdminSupportTicketDetailDto;
}

export const SupportRequesterSummary: React.FC<SupportRequesterSummaryProps> = ({ ticket }) => {
    const slaInfo = getSlaStatusLabel(ticket.sla);

    return (
        <aside className={styles.sidebarStack} aria-label="Requester and ticket metadata">
            <div className={styles.card}>
                <h3 className={styles.cardTitle}>Safe Requester Summary</h3>
                <dl className={styles.metaList}>
                    <div className={styles.metaRow}>
                        <dt>Email</dt>
                        <dd>{ticket.requester.email}</dd>
                    </div>
                    <div className={styles.metaRow}>
                        <dt>Account Status</dt>
                        <dd>{ticket.requester.accountStatus ?? 'Public / Unlinked'}</dd>
                    </div>
                    <div className={styles.metaRow}>
                        <dt>User ID</dt>
                        <dd>
                            {ticket.requester.userId ? (
                                <Link
                                    to={APP_ROUTES.ADMIN.USER_DETAILS(ticket.requester.userId)}
                                    className={styles.inlineLink}
                                >
                                    {ticket.requester.userId.slice(0, 10)}…
                                </Link>
                            ) : (
                                'None'
                            )}
                        </dd>
                    </div>
                    {ticket.relatedEntityRef && (
                        <div className={styles.metaRow}>
                            <dt>Related Entity</dt>
                            <dd>
                                {ticket.relatedEntityRef.entityType}: {ticket.relatedEntityRef.entityId}
                            </dd>
                        </div>
                    )}
                    {ticket.parentTicketId && (
                        <div className={styles.metaRow}>
                            <dt>Parent Ticket</dt>
                            <dd>
                                <Link
                                    to={APP_ROUTES.ADMIN.SUPPORT_TICKET_DETAIL(ticket.parentTicketId)}
                                    className={styles.inlineLink}
                                >
                                    View Parent
                                </Link>
                            </dd>
                        </div>
                    )}
                </dl>
            </div>

            <div className={styles.card}>
                <h3 className={styles.cardTitle}>SLA &amp; Classification</h3>
                <dl className={styles.metaList}>
                    <div className={styles.metaRow}>
                        <dt>SLA State</dt>
                        <dd className={slaInfo.isUrgent ? styles.urgentText : undefined}>{slaInfo.label}</dd>
                    </div>
                    <div className={styles.metaRow}>
                        <dt>First Response Due</dt>
                        <dd>{formatSupportDateTime(ticket.sla.firstResponseDueAt)}</dd>
                    </div>
                    <div className={styles.metaRow}>
                        <dt>Resolution Due</dt>
                        <dd>{formatSupportDateTime(ticket.sla.resolutionDueAt)}</dd>
                    </div>
                    <div className={styles.metaRow}>
                        <dt>Priority</dt>
                        <dd>{TICKET_PRIORITY_LABELS[ticket.priority]}</dd>
                    </div>
                    <div className={styles.metaRow}>
                        <dt>Classification</dt>
                        <dd>{CLASSIFICATION_STATUS_LABELS[ticket.classification.status]}</dd>
                    </div>
                    <div className={styles.metaRow}>
                        <dt>Routing Pool</dt>
                        <dd>{ticket.classification.routingPool ?? 'Unrouted'}</dd>
                    </div>
                    {ticket.classification.confidence !== null && (
                        <div className={styles.metaRow}>
                            <dt>AI Confidence</dt>
                            <dd>{Math.round(ticket.classification.confidence * 100)}%</dd>
                        </div>
                    )}
                </dl>
            </div>
        </aside>
    );
};
