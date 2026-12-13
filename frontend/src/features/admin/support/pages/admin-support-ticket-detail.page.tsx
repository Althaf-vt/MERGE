import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAppSelector } from '../../../../app/hooks';
import { AdminPageTransition } from '../../../../shared/admin/components/admin-page-transition.component';
import { ADMIN_PERMISSIONS, ADMIN_ROLES } from '../../../../shared/admin/constants/admin-rbac.constants';
import { APP_ROUTES } from '../../../../shared/constants/app-routes.constant';
import { getErrorMessage } from '../../../../shared/utils/error.util';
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
import { formatSupportDateTime, isTicketTerminal } from '../utils/admin-support.utils';
import type { SupportMessageVisibility, SupportTopic, TicketPriority } from '../types/admin-support.types';
import styles from './admin-support-ticket-detail.module.css';

export const AdminSupportTicketDetailPage: React.FC = () => {
    const { id = '' } = useParams<{ id: string }>();
    const admin = useAppSelector((state) => state.adminAuth.admin);
    const [actionFeedback, setActionFeedback] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [showInitialRequest, setShowInitialRequest] = useState<boolean>(false);
    const [replayingActivityId, setReplayingActivityId] = useState<string | null>(null);

    useEffect(() => {
        if (!actionFeedback) {
            return;
        }
        const timer = window.setTimeout(() => {
            setActionFeedback(null);
        }, 3000);
        return () => {
            window.clearTimeout(timer);
        };
    }, [actionFeedback]);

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

    const {
        data: detailRes,
        isLoading,
        isError,
    } = useGetAdminSupportTicketDetailQuery(id, {
        skip: !id,
        pollingInterval: 5000,
        skipPollingIfUnfocused: true,
    });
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

    const runAction = async (
        action: () => Promise<void>,
        successMessage: string,
        fallbackError: string,
    ): Promise<boolean> => {
        setActionError(null);
        setActionFeedback(null);
        try {
            await action();
            setActionFeedback(successMessage);
            return true;
        } catch (err: unknown) {
            setActionError(getErrorMessage(err, fallbackError));
            return false;
        }
    };

    const handlePresign = async (messageId: string, attachmentIndex: number) => {
        setActionError(null);
        try {
            const res = await presignAttachment({ ticketId: ticket.id, messageId, attachmentIndex }).unwrap();
            if (res.data?.url) {
                window.open(res.data.url, '_blank', 'noopener,noreferrer');
            }
        } catch (err: unknown) {
            setActionError(getErrorMessage(err, 'Failed to generate attachment download link.'));
        }
    };

    const handleReplayAudit = async (activityId: string) => {
        setReplayingActivityId(activityId);
        try {
            await runAction(
                async () => {
                    await replayAudit({ activityId, ticketId: ticket.id }).unwrap();
                },
                'Assignment audit replayed.',
                'Failed to replay assignment audit.',
            );
        } finally {
            setReplayingActivityId(null);
        }
    };

    return (
        <AdminPageTransition>
            <div className={styles.pageContainer}>
                <div className={styles.topNav}>
                    <Link to={APP_ROUTES.ADMIN.SUPPORT} className={styles.backLink}>
                        ← Back to Support Portal
                    </Link>
                    <div className={styles.topNavRight}>
                        {actionFeedback && <span className={styles.feedbackText}>{actionFeedback}</span>}
                        <button
                            type="button"
                            className={styles.detailsToggleBtn}
                            onClick={() => setShowInitialRequest((prev) => !prev)}
                        >
                            {showInitialRequest ? 'Hide Request' : 'View Request'}
                        </button>
                    </div>
                </div>

                {actionError && (
                    <div className={styles.errorBanner} role="alert">
                        <span>{actionError}</span>
                        <button type="button" className={styles.dismissErrorBtn} onClick={() => setActionError(null)}>
                            Dismiss
                        </button>
                    </div>
                )}

                <header className={styles.ticketHeader}>
                    <div className={styles.codeRow}>
                        <span className={styles.ticketCode}>{ticket.ticketCode}</span>
                        <span className={`${styles.badge} ${ticket.status === 'RESOLVED' ? styles.badgeResolved : ''}`}>
                            {TICKET_STATUS_LABELS[ticket.status]}
                        </span>
                        {ticket.reopenedAt && !isTicketTerminal(ticket.status) && (
                            <span className={styles.reopenedBadge}>Reopened</span>
                        )}
                        <span className={styles.badge}>{TICKET_PRIORITY_LABELS[ticket.priority]}</span>
                        {ticket.isEscalated && <span className={styles.escalatedBadge}>Safety Escalated</span>}
                    </div>

                    <div className={styles.subjectRow}>
                        <h1 className={styles.ticketSubject}>{ticket.subject}</h1>
                        {ticket.resolutionSummary && isTicketTerminal(ticket.status) && (
                            <span className={styles.inlineNoteResolved} title={ticket.resolutionSummary}>
                                Resolution: {ticket.resolutionSummary}
                            </span>
                        )}
                        {ticket.reopenedAt && !isTicketTerminal(ticket.status) && ticket.resolutionSummary && (
                            <span className={styles.inlineNoteReopened} title={ticket.resolutionSummary}>
                                Prior note: {ticket.resolutionSummary}
                            </span>
                        )}
                    </div>

                    <p className={styles.headerMeta}>
                        Created {formatSupportDateTime(ticket.createdAt)} · Updated{' '}
                        {formatSupportDateTime(ticket.updatedAt)}
                        {ticket.reopenedAt && !isTicketTerminal(ticket.status)
                            ? ` · Reopened ${formatSupportDateTime(ticket.reopenedAt)}`
                            : ''}
                    </p>

                    {showInitialRequest && <p className={styles.initialRequestBox}>{ticket.description}</p>}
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
                            composer={
                                <SupportAdminReplyComposer
                                    ticket={ticket}
                                    canManage={canManage}
                                    isReplying={isReplying}
                                    isTransitioning={isTransitioning}
                                    onReply={(
                                        body: string,
                                        visibility: SupportMessageVisibility,
                                        attachments: File[],
                                    ) =>
                                        runAction(
                                            async () => {
                                                await replyToTicket({
                                                    ticketId: ticket.id,
                                                    body,
                                                    visibility,
                                                    attachments,
                                                }).unwrap();
                                            },
                                            visibility === 'PUBLIC' ? 'Public reply sent.' : 'Internal note added.',
                                            'Failed to post support message.',
                                        )
                                    }
                                    onRequestInfo={() =>
                                        runAction(
                                            async () => {
                                                await requestInfo(ticket.id).unwrap();
                                            },
                                            'Ticket moved to Waiting for User.',
                                            'Failed to request user information.',
                                        )
                                    }
                                    onWaitingInternal={() =>
                                        runAction(
                                            async () => {
                                                await waitingInternal(ticket.id).unwrap();
                                            },
                                            'Ticket marked Waiting for Internal.',
                                            'Failed to mark ticket waiting internal.',
                                        )
                                    }
                                    onResolve={(resolutionSummary: string) =>
                                        runAction(
                                            async () => {
                                                await resolveTicket({
                                                    ticketId: ticket.id,
                                                    resolutionSummary,
                                                }).unwrap();
                                            },
                                            'Ticket resolved.',
                                            'Failed to resolve ticket.',
                                        )
                                    }
                                />
                            }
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
                                await runAction(
                                    async () => {
                                        await confirmTriage({ ticketId: ticket.id, topic, priority }).unwrap();
                                    },
                                    'Triage confirmed.',
                                    'Failed to confirm ticket triage.',
                                );
                            }}
                            onAssignTicket={async (
                                assigneeId: string,
                                capacityOverridden: boolean,
                                reason?: string,
                            ) => {
                                await runAction(
                                    async () => {
                                        await assignTicket({
                                            ticketId: ticket.id,
                                            assigneeId,
                                            capacityOverridden,
                                            reason,
                                        }).unwrap();
                                    },
                                    'Ticket assigned.',
                                    'Failed to assign ticket.',
                                );
                            }}
                            onReleaseTicket={async () => {
                                await runAction(
                                    async () => {
                                        await releaseTicket(ticket.id).unwrap();
                                    },
                                    'Ticket released to queue.',
                                    'Failed to release ticket.',
                                );
                            }}
                        />
                    </div>
                </div>
            </div>
        </AdminPageTransition>
    );
};
