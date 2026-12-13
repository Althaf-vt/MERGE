import { Link, useParams } from 'react-router-dom';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import {
    useGetUserSupportTicketDetailQuery,
    useLazyPresignUserSupportAttachmentQuery,
    useReopenUserSupportTicketMutation,
    useReplyUserSupportTicketMutation,
} from '../api/support.api';
import { SupportTicketThread } from '../components/support-ticket-thread.component';
import styles from './support-ticket-detail.module.css';

const extractErrorMessage = (error: unknown, fallback: string): string => {
    if (error && typeof error === 'object' && 'data' in error) {
        const data = (error as { data?: { error?: { message?: string }; message?: string } }).data;
        if (data?.error?.message) {
            return data.error.message;
        }
        if (data?.message) {
            return data.message;
        }
    }
    return fallback;
};

export const SupportTicketDetailPage = () => {
    const { ticketId = '' } = useParams<{ ticketId: string }>();

    const { data, isLoading, error, refetch } = useGetUserSupportTicketDetailQuery(ticketId, {
        skip: !ticketId,
        pollingInterval: 5000,
        skipPollingIfUnfocused: true,
    });
    const [replyToTicket, { isLoading: isReplying }] = useReplyUserSupportTicketMutation();
    const [reopenTicket, { isLoading: isReopening }] = useReopenUserSupportTicketMutation();
    const [presignAttachment] = useLazyPresignUserSupportAttachmentQuery();

    const detail = data?.data;

    const handleSendReply = async (body: string, attachments: File[]) => {
        try {
            await replyToTicket({
                ticketId,
                body,
                attachments: attachments.length > 0 ? attachments : undefined,
            }).unwrap();
        } catch (err: unknown) {
            throw new Error(extractErrorMessage(err, 'Failed to send reply. Please try again.'), { cause: err });
        }
    };

    const handleReopen = async () => {
        try {
            await reopenTicket(ticketId).unwrap();
        } catch (err: unknown) {
            throw new Error(extractErrorMessage(err, 'Failed to reopen ticket. Please try again.'), { cause: err });
        }
    };

    const handleDownloadAttachment = async (messageId: string, attachmentIndex: number) => {
        try {
            const response = await presignAttachment({ ticketId, messageId, attachmentIndex }, false).unwrap();
            if (response.data?.url) {
                window.open(response.data.url, '_blank', 'noopener,noreferrer');
            }
        } catch (err: unknown) {
            throw new Error(extractErrorMessage(err, 'Unable to download attachment.'), { cause: err });
        }
    };

    return (
        <div className={styles.pageContainer}>
            <div className={styles.contentWrapper}>
                <Link to={APP_ROUTES.SUPPORT.CENTER} className={styles.backLink}>
                    &larr; Back to Support Center
                </Link>

                {isLoading ? (
                    <div className={styles.skeletonBox} />
                ) : error || !detail ? (
                    <div className={styles.stateCard} role="alert">
                        <h1 className={styles.stateTitle}>Ticket unavailable</h1>
                        <p className={styles.stateBody}>
                            {extractErrorMessage(error, 'We could not load this support ticket.')}
                        </p>
                        <button type="button" className={styles.retryBtn} onClick={refetch}>
                            Try Again
                        </button>
                    </div>
                ) : (
                    <SupportTicketThread
                        ticket={detail.ticket}
                        messages={detail.messages}
                        isReplying={isReplying}
                        isReopening={isReopening}
                        onSendReply={handleSendReply}
                        onReopen={handleReopen}
                        onDownloadAttachment={handleDownloadAttachment}
                        followUpAction={{
                            label: 'Create Follow-Up Ticket',
                            to: `${APP_ROUTES.SUPPORT.CENTER}?parentTicketId=${encodeURIComponent(detail.ticket.id)}`,
                        }}
                    />
                )}
            </div>
        </div>
    );
};
