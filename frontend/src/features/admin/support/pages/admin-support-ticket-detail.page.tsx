import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAppSelector } from '../../../../app/hooks';
import { ADMIN_PERMISSIONS, ADMIN_ROLES } from '../../../../shared/admin/constants/admin-rbac.constants';
import { APP_ROUTES } from '../../../../shared/constants/app-routes.constant';
import {
    useAssignSupportTicketMutation,
    useConfirmSupportTicketTriageMutation,
    useGetAdminSupportTicketDetailQuery,
    useGetAdminSupportWorkloadQuery,
    useMarkSupportTicketWaitingInternalMutation,
    usePresignAdminSupportAttachmentMutation,
    useReleaseSupportTicketMutation,
    useReplaySupportAssignmentAuditMutation,
    useReplyToSupportTicketMutation,
    useRequestSupportTicketInfoMutation,
    useResolveSupportTicketMutation,
} from '../api/admin-support.api';
import { SupportAdminReplyComposer } from '../components/support-admin-reply-composer.component';
import { SupportAdminThread } from '../components/support-admin-thread.component';
import { SupportRequesterSummary } from '../components/support-requester-summary.component';
import { SupportTriageAssignPanel } from '../components/support-triage-assign-panel.component';
import { TICKET_PRIORITY_LABELS, TICKET_STATUS_LABELS } from '../constants/admin-support.constants';
import type { SupportMessageVisibility, SupportTopic, TicketPriority } from '../types/admin-support.types';
import styles from './admin-support-ticket-detail.module.css';

export const AdminSupportTicketDetailPage: React.FC = () => {
    const { id = '' } = useParams<{ id: string }>();
    const admin = useAppSelector((state) => state.adminAuth.admin);
    const [actionFeedback, setActionFeedback] = useState<string | null>(null);
    const [replayingActivityId, setReplayingActivityId] = useState<string | null>(null);

    const hasPerm = useMemo(
        () => (perm: string) => {
            if (!admin) return false;
            if (admin.role === ADMIN_ROLES.SUPER_ADMIN) return true;
            return (admin.permissions || []).includes(perm);
        },
        [admin],
    );

    const canTriage = hasPerm(ADMIN_PERMISSIONS.SUPPORT_TRIAGE);
    const canAssign = hasPerm(ADMIN_PERMISSIONS.SUPPORT_ASSIGN);
    const canManage = hasPerm(ADMIN_PERMISSIONS.SUPPORT_MANAGE);
    const canReplayAudit = hasPerm(ADMIN_PERMISSIONS.SUPPORT_OVERRIDE);
    const canReviewSafety = Boolean((admin?.permissions || []).includes(ADMIN_PERMISSIONS.SUPPORT_SAFETY_REVIEW));

    const { data: detailRes, isLoading, isError } = useGetAdminSupportTicketDetailQuery(id, { skip: !id });
    const { data: workloadRes } = useGetAdminSupportWorkloadQuery(undefined, {
        skip: !canAssign && !hasPerm(ADMIN_PERMISSIONS.SUPPORT_VIEW),
    });

    const [confirmTriage, { isLoading: isTriaging }] = useConfirmSupportTicketTriageMutation();
    const [assignTicket, { isLoading: isAssigning }] = useAssignSupportTicketMutation();
    const [releaseTicket, { isLoading: isReleasing }] = useReleaseSupportTicketMutation();
    const [replyToTicket, { isLoading: isReplying }] = useReplyToSupportTicketMutation();
    const [requestInfo, { isLoading: isRequestingInfo }] = useRequestSupportTicketInfoMutation();
    const [waitingInternal, { isLoading: isMarkingWaiting }] = useMarkSupportTicketWaitingInternalMutation();
    const [resolveTicket, { isLoading: isResolving }] = useResolveSupportTicketMutation();
    const [presignAttachment] = usePresignAdminSupportAttachmentMutation();
    const [replayAudit] = useReplaySupportAssignmentAuditMutation();

    if (isLoading) {
        return <div className={styles.stateBox}>Loading ticket details...</div>;
    }

    if (isError || !detailRes?.data) {
        return (
            <div className={styles.stateBox}>
                <p>Unable to load support ticket.</p>
                <Link to={APP_ROUTES.ADMIN.SUPPORT} className={styles.backLink}>
                    Back to Support Portal
                </Link>
            </div>
        );
    }

    const { ticket, messages, activities } = detailRes.data;
    const isTransitioning = isRequestingInfo || isMarkingWaiting || isResolving;

    const handlePresign = async (messageId: string, attachmentIndex: number) => {
        const res = await presignAttachment({ ticketId: ticket.id, messageId, attachmentIndex }).unwrap();
        if (res.data?.url) {
            window.open(res.data.url, '_blank', 'noopener,noreferrer');
        }
    };

    const handleReplayAudit = async (activityId: string) => {
        setReplayingActivityId(activityId);
        try {
            await replayAudit({ activityId, ticketId: ticket.id }).unwrap();
            setActionFeedback('Assignment audit replayed.');
        } finally {
            setReplayingActivityId(null);
        }
    };

    return (
        <div className={styles.pageContainer}>
            <div className={styles.topNav}>
                <Link to={APP_ROUTES.ADMIN.SUPPORT} className={styles.backLink}>
                    ← Back to Support Portal
                </Link>
                {actionFeedback && <span className={styles.feedbackText}>{actionFeedback}</span>}
            </div>

            <header className={styles.ticketHeader}>
                <div>
                    <div className={styles.codeRow}>
                        <span className={styles.ticketCode}>{ticket.ticketCode}</span>
                        <span className={styles.badge}>{TICKET_STATUS_LABELS[ticket.status]}</span>
                        <span className={styles.badge}>{TICKET_PRIORITY_LABELS[ticket.priority]}</span>
                        {ticket.isEscalated && <span className={styles.escalatedBadge}>Safety Escalated</span>}
                    </div>
                    <h1 className={styles.ticketSubject}>{ticket.subject}</h1>
                </div>
            </header>

            <div className={styles.contentGrid}>
                <div className={styles.mainColumn}>
                    <SupportAdminThread
                        ticket={ticket}
                        messages={messages}
                        activities={activities}
                        canReplayAudit={canReplayAudit}
                        replayingActivityId={replayingActivityId}
                        onPresignAttachment={handlePresign}
                        onReplayAudit={handleReplayAudit}
                    />
                    <SupportAdminReplyComposer
                        ticket={ticket}
                        canManage={canManage}
                        isReplying={isReplying}
                        isTransitioning={isTransitioning}
                        onReply={async (body: string, visibility: SupportMessageVisibility, attachments: File[]) => {
                            await replyToTicket({ ticketId: ticket.id, body, visibility, attachments }).unwrap();
                            setActionFeedback(visibility === 'PUBLIC' ? 'Public reply sent.' : 'Internal note added.');
                        }}
                        onRequestInfo={async () => {
                            await requestInfo(ticket.id).unwrap();
                            setActionFeedback('Ticket moved to Waiting for User.');
                        }}
                        onWaitingInternal={async () => {
                            await waitingInternal(ticket.id).unwrap();
                            setActionFeedback('Ticket marked Waiting for Internal.');
                        }}
                        onResolve={async (resolutionSummary: string) => {
                            await resolveTicket({ ticketId: ticket.id, resolutionSummary }).unwrap();
                            setActionFeedback('Ticket resolved.');
                        }}
                    />
                </div>

                <div className={styles.sideColumn}>
                    <SupportRequesterSummary ticket={ticket} />
                    <SupportTriageAssignPanel
                        key={`${ticket.id}-${ticket.classification.topic ?? 'none'}-${ticket.priority}-${ticket.assignment.assignedTo ?? 'unassigned'}`}
                        ticket={ticket}
                        workload={workloadRes?.data ?? []}
                        canTriage={canTriage}
                        canAssign={canAssign}
                        canReviewSafety={canReviewSafety}
                        isTriaging={isTriaging}
                        isAssigning={isAssigning}
                        isReleasing={isReleasing}
                        onConfirmTriage={async (topic: SupportTopic, priority: TicketPriority) => {
                            await confirmTriage({ ticketId: ticket.id, topic, priority }).unwrap();
                            setActionFeedback('Triage confirmed.');
                        }}
                        onAssignTicket={async (assigneeId: string, capacityOverridden: boolean, reason?: string) => {
                            await assignTicket({
                                ticketId: ticket.id,
                                assigneeId,
                                capacityOverridden,
                                reason,
                            }).unwrap();
                            setActionFeedback('Ticket assigned.');
                        }}
                        onReleaseTicket={async () => {
                            await releaseTicket(ticket.id).unwrap();
                            setActionFeedback('Ticket released to queue.');
                        }}
                    />
                </div>
            </div>
        </div>
    );
};
