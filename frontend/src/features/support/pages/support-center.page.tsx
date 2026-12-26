import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../../shared/components/motion';
import { Modal } from '../../../shared/components/ui/modal/modal.component';
import { PageHeader } from '../../../shared/components/ui/page-header/page-header.component';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { useGetUserSupportTicketsQuery } from '../api/support.api';
import { SupportTicketForm } from '../components/support-ticket-form.component';
import { SupportTicketList } from '../components/support-ticket-list.component';
import { SUPPORT_PAGINATION, SUPPORT_TICKET_CATEGORY_LABELS } from '../constants/support.constants';
import type { SupportTicketDetailResponseDto, TicketCategory } from '../types/support.types';
import styles from './support-center.module.css';

const isSupportedCategory = (value: string | null): value is TicketCategory =>
    Boolean(value && value in SUPPORT_TICKET_CATEGORY_LABELS);

const extractQueryErrorMessage = (error: unknown): string | null => {
    if (!error) {
        return null;
    }
    if (typeof error === 'object' && 'data' in error) {
        const data = (error as { data?: { error?: { message?: string }; message?: string } }).data;
        if (data?.error?.message) {
            return data.error.message;
        }
        if (data?.message) {
            return data.message;
        }
    }
    return 'Could not load your support tickets. Please try again.';
};

export const SupportCenterPage = () => {
    const shouldReduceMotion = useReducedMotion();
    const [searchParams] = useSearchParams();
    const [page, setPage] = useState<number>(SUPPORT_PAGINATION.DEFAULT_PAGE);
    const [createdTicket, setCreatedTicket] = useState<SupportTicketDetailResponseDto | null>(null);

    const parentTicketId = searchParams.get('parentTicketId')?.trim() || undefined;
    const hintCategoryParam = searchParams.get('hintCategory');
    const defaultHintCategory = isSupportedCategory(hintCategoryParam) ? hintCategoryParam : undefined;
    const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(() => Boolean(parentTicketId));

    const { data, isLoading, isFetching, error, refetch } = useGetUserSupportTicketsQuery(
        {
            page,
            limit: SUPPORT_PAGINATION.DEFAULT_LIMIT,
        },
        {
            pollingInterval: 15000,
            skipPollingIfUnfocused: true,
        },
    );

    const paginated = data?.data;
    const tickets = paginated?.items ?? [];
    const totalPages = paginated?.totalPages ?? 1;
    const errorMessage = extractQueryErrorMessage(error);

    const handleTicketCreated = (ticket: SupportTicketDetailResponseDto) => {
        setCreatedTicket(ticket);
        setPage(SUPPORT_PAGINATION.DEFAULT_PAGE);
        setIsCreateModalOpen(false);
    };

    return (
        <div className={styles.pageContainer}>
            <div className={styles.contentWrapper}>
                <PageHeader
                    title="Support Center"
                    inlineActions
                    actions={
                        <motion.button
                            type="button"
                            className={styles.newRequestBtn}
                            onClick={() => setIsCreateModalOpen(true)}
                            whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                            whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                        >
                            New Request
                        </motion.button>
                    }
                />

                <AnimatePresence>
                    {createdTicket && (
                        <motion.div
                            className={styles.successBanner}
                            role="status"
                            initial={shouldReduceMotion ? false : { opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                            transition={{ duration: shouldReduceMotion ? 0 : 0.24, ease: SILK_EASE }}
                        >
                            <p className={styles.successText}>
                                Ticket <strong>{createdTicket.ticketCode}</strong> (&ldquo;{createdTicket.subject}
                                &rdquo;) has been created.
                            </p>
                            <Link
                                to={APP_ROUTES.SUPPORT.TICKET_DETAIL(createdTicket.id)}
                                className={styles.viewTicketLink}
                            >
                                View Ticket
                            </Link>
                        </motion.div>
                    )}
                </AnimatePresence>

                <SupportTicketList
                    tickets={tickets}
                    page={page}
                    totalPages={totalPages}
                    isLoading={isLoading}
                    isFetching={isFetching}
                    errorMessage={errorMessage}
                    onPageChange={setPage}
                    onRetry={refetch}
                    onCreateRequest={() => setIsCreateModalOpen(true)}
                />
            </div>

            <Modal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                size="md"
                maxWidth={560}
                ariaLabelledBy="support-modal-title"
                className={styles.modalShell}
            >
                <SupportTicketForm
                    parentTicketId={parentTicketId}
                    defaultHintCategory={defaultHintCategory}
                    onCreated={handleTicketCreated}
                    onCancel={() => setIsCreateModalOpen(false)}
                />
            </Modal>
        </div>
    );
};
