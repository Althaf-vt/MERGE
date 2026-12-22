import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { KnowledgeChatPanel } from '../../knowledge-chat/components/KnowledgeChatPanel';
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
    const [searchParams] = useSearchParams();
    const [page, setPage] = useState<number>(SUPPORT_PAGINATION.DEFAULT_PAGE);
    const [createdTicket, setCreatedTicket] = useState<SupportTicketDetailResponseDto | null>(null);

    const parentTicketId = searchParams.get('parentTicketId')?.trim() || undefined;
    const hintCategoryParam = searchParams.get('hintCategory');
    const defaultHintCategory = isSupportedCategory(hintCategoryParam) ? hintCategoryParam : undefined;
    const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(() => Boolean(parentTicketId));

    useEffect(() => {
        if (!isCreateModalOpen) {
            return;
        }
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsCreateModalOpen(false);
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isCreateModalOpen]);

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
    const total = paginated?.total ?? 0;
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
                <header className={styles.headerSection}>
                    <div className={styles.headerText}>
                        <h1 className={styles.pageTitle}>Support Center</h1>
                        <p className={styles.pageSubtitle}>
                            Track replies on your existing tickets or open a new request with MERGE Support.
                        </p>
                    </div>
                    <button type="button" className={styles.newRequestBtn} onClick={() => setIsCreateModalOpen(true)}>
                        + New Support Request
                    </button>
                </header>

                {createdTicket && (
                    <div className={styles.successBanner} role="status">
                        <p className={styles.successText}>
                            Ticket <strong>{createdTicket.ticketCode}</strong> (&ldquo;{createdTicket.subject}&rdquo;)
                            has been created.
                        </p>
                        <Link to={APP_ROUTES.SUPPORT.TICKET_DETAIL(createdTicket.id)} className={styles.viewTicketLink}>
                            View Ticket
                        </Link>
                    </div>
                )}

                <KnowledgeChatPanel />

                <SupportTicketList
                    tickets={tickets}
                    page={page}
                    totalPages={totalPages}
                    total={total}
                    isLoading={isLoading}
                    isFetching={isFetching}
                    errorMessage={errorMessage}
                    onPageChange={setPage}
                    onRetry={refetch}
                    onCreateRequest={() => setIsCreateModalOpen(true)}
                />
            </div>

            {isCreateModalOpen && (
                <div
                    className={styles.modalBackdrop}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="support-modal-title"
                    onClick={() => setIsCreateModalOpen(false)}
                >
                    <div className={styles.modalPanel} onClick={(event) => event.stopPropagation()}>
                        <SupportTicketForm
                            parentTicketId={parentTicketId}
                            defaultHintCategory={defaultHintCategory}
                            onCreated={handleTicketCreated}
                            onCancel={() => setIsCreateModalOpen(false)}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};
