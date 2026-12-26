import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../../shared/components/motion';
import { PageHeader } from '../../../shared/components/ui/page-header/page-header.component';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { ErrorCode } from '../../../shared/enums/ErrorCode';
import {
    useCreateAppealSupportTicketMutation,
    useGetAppealSupportTicketDetailQuery,
    useLazyPresignAppealSupportAttachmentQuery,
    useReopenAppealSupportTicketMutation,
    useReplyAppealSupportTicketMutation,
} from '../api/support.api';
import { AppealOtpForm } from '../components/appeal-otp-form.component';
import { SupportTicketThread } from '../components/support-ticket-thread.component';
import {
    SUPPORT_APPEAL_QUERY_PARAMS,
    SUPPORT_POLICY,
    SUPPORT_SESSION_STORAGE_PREFIX,
    SUPPORT_TICKET_CATEGORY_OPTIONS,
} from '../constants/support.constants';
import type { AppealSupportTicketCreatedResponseDto, TicketCategory } from '../types/support.types';
import styles from './support-appeal.module.css';

const createIdempotencyKey = () => crypto.randomUUID();

const getTrackingStorageKey = (ticketCode: string) => `${SUPPORT_SESSION_STORAGE_PREFIX}${ticketCode}`;

const readStoredTrackingToken = (ticketCode: string): string => {
    if (!ticketCode) {
        return '';
    }
    try {
        return sessionStorage.getItem(getTrackingStorageKey(ticketCode))?.trim() || '';
    } catch {
        return '';
    }
};

const writeStoredTrackingToken = (ticketCode: string, token: string) => {
    if (!ticketCode || !token) {
        return;
    }
    try {
        sessionStorage.setItem(getTrackingStorageKey(ticketCode), token);
    } catch {
        // Ignore sessionStorage quota/privacy restrictions
    }
};

const extractApiError = (
    error: unknown,
    fallback: string,
): { code: string | null; status: number | null; message: string } => {
    if (error && typeof error === 'object') {
        const status = 'status' in error && typeof error.status === 'number' ? error.status : null;
        if ('data' in error && error.data && typeof error.data === 'object') {
            const data = error.data as { error?: { code?: string; message?: string }; message?: string };
            return {
                code: data.error?.code ?? null,
                status,
                message: data.error?.message || data.message || fallback,
            };
        }
        return { code: null, status, message: fallback };
    }
    return { code: null, status: null, message: fallback };
};

const isTokenAccessError = (error: unknown): boolean => {
    if (!error) {
        return false;
    }
    const parsed = extractApiError(error, '');
    return (
        parsed.status === 401 ||
        parsed.code === ErrorCode.TOKEN_EXPIRED ||
        parsed.code === ErrorCode.TOKEN_INVALID ||
        parsed.code === ErrorCode.UNAUTHORIZED
    );
};

export const SupportAppealPage = () => {
    const reduced = useReducedMotion();
    const [searchParams, setSearchParams] = useSearchParams();
    const tokenParam = searchParams.get(SUPPORT_APPEAL_QUERY_PARAMS.TOKEN)?.trim() || '';
    const ticketCodeParam = searchParams.get(SUPPORT_APPEAL_QUERY_PARAMS.TICKET_CODE)?.trim() || '';

    const [intakeToken, setIntakeToken] = useState<string>(() => (!ticketCodeParam && tokenParam ? tokenParam : ''));
    const [trackingToken, setTrackingToken] = useState<string>(() => {
        if (!ticketCodeParam) {
            return '';
        }
        if (tokenParam) {
            writeStoredTrackingToken(ticketCodeParam, tokenParam);
            return tokenParam;
        }
        return readStoredTrackingToken(ticketCodeParam);
    });
    const [followUpParentTicketId, setFollowUpParentTicketId] = useState<string | undefined>(undefined);

    const [subject, setSubject] = useState('');
    const [description, setDescription] = useState('');
    const [hintCategory, setHintCategory] = useState<TicketCategory | ''>('SAFETY_AND_APPEALS');
    const [isCategoryOpen, setIsCategoryOpen] = useState(false);
    const [attachments, setAttachments] = useState<File[]>([]);
    const [formError, setFormError] = useState<string | null>(null);
    const [idempotencyKey, setIdempotencyKey] = useState<string>(createIdempotencyKey);
    const [createdAppeal, setCreatedAppeal] = useState<AppealSupportTicketCreatedResponseDto | null>(null);
    const [copiedLink, setCopiedLink] = useState(false);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const categoryRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!isCategoryOpen) return;
        const handleClickOutside = (event: MouseEvent) => {
            if (categoryRef.current && !categoryRef.current.contains(event.target as Node)) {
                setIsCategoryOpen(false);
            }
        };
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setIsCategoryOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isCategoryOpen]);

    const selectedCategoryLabel =
        SUPPORT_TICKET_CATEGORY_OPTIONS.find((option) => option.value === hintCategory)?.label ?? 'Select a topic';

    const [createAppealTicket, { isLoading: isCreating }] = useCreateAppealSupportTicketMutation();
    const [replyAppealTicket, { isLoading: isReplying }] = useReplyAppealSupportTicketMutation();
    const [reopenAppealTicket, { isLoading: isReopening }] = useReopenAppealSupportTicketMutation();
    const [presignAppealAttachment] = useLazyPresignAppealSupportAttachmentQuery();

    const isTrackingMode = Boolean(ticketCodeParam) && !followUpParentTicketId;

    const {
        data: ticketDetailResponse,
        isLoading: isDetailLoading,
        error: detailError,
        refetch: refetchDetail,
    } = useGetAppealSupportTicketDetailQuery(
        { ticketCode: ticketCodeParam, trackingToken },
        {
            skip: !isTrackingMode || !trackingToken,
            pollingInterval: 5000,
            skipPollingIfUnfocused: true,
        },
    );

    useEffect(() => {
        if (!tokenParam) {
            return;
        }
        if (ticketCodeParam) {
            writeStoredTrackingToken(ticketCodeParam, tokenParam);
            setSearchParams({ [SUPPORT_APPEAL_QUERY_PARAMS.TICKET_CODE]: ticketCodeParam }, { replace: true });
        } else {
            setSearchParams({}, { replace: true });
        }
    }, [ticketCodeParam, tokenParam, setSearchParams]);

    const handleFileChange = (files: FileList | null) => {
        if (!files || files.length === 0) {
            return;
        }

        const nextFiles = [...attachments];
        for (const file of Array.from(files)) {
            if (nextFiles.length >= SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE) {
                setFormError(`You can attach up to ${SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE} files per appeal.`);
                break;
            }
            if (!(SUPPORT_POLICY.ALLOWED_ATTACHMENT_MIME_TYPES as readonly string[]).includes(file.type)) {
                setFormError('Only JPEG, PNG, WebP, and PDF files are supported.');
                continue;
            }
            if (file.size > SUPPORT_POLICY.MAX_ATTACHMENT_SIZE_BYTES) {
                setFormError(
                    `Each attachment must be ${SUPPORT_POLICY.MAX_ATTACHMENT_SIZE_BYTES / (1024 * 1024)} MiB or less.`,
                );
                continue;
            }
            nextFiles.push(file);
        }

        setAttachments(nextFiles);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleRemoveAttachment = (indexToRemove: number) => {
        setAttachments((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    };

    const handleCreateAppeal = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setFormError(null);

        const trimmedSubject = subject.trim();
        const trimmedDescription = description.trim();
        if (!trimmedSubject) {
            setFormError('Please enter a subject for your appeal.');
            return;
        }
        if (!trimmedDescription) {
            setFormError('Please describe your appeal or account issue.');
            return;
        }

        try {
            const response = await createAppealTicket({
                subject: trimmedSubject,
                description: trimmedDescription,
                hintCategory: hintCategory || undefined,
                parentTicketId: followUpParentTicketId,
                appealToken: intakeToken,
                attachments: attachments.length > 0 ? attachments : undefined,
                idempotencyKey,
            }).unwrap();

            if (response.data) {
                writeStoredTrackingToken(response.data.ticket.ticketCode, response.data.trackingToken);
                setCreatedAppeal(response.data);
                setFollowUpParentTicketId(undefined);
                setSubject('');
                setDescription('');
                setAttachments([]);
                setIdempotencyKey(createIdempotencyKey());
            }
        } catch (err: unknown) {
            setFormError(extractApiError(err, 'Unable to submit appeal. Please try again.').message);
        }
    };

    const handleSendAppealReply = async (body: string, replyAttachments: File[]) => {
        try {
            await replyAppealTicket({
                ticketCode: ticketCodeParam,
                trackingToken,
                body,
                attachments: replyAttachments.length > 0 ? replyAttachments : undefined,
            }).unwrap();
        } catch (err: unknown) {
            throw new Error(extractApiError(err, 'Failed to send reply. Please try again.').message, { cause: err });
        }
    };

    const handleReopenAppeal = async () => {
        try {
            await reopenAppealTicket({
                ticketCode: ticketCodeParam,
                trackingToken,
            }).unwrap();
        } catch (err: unknown) {
            throw new Error(extractApiError(err, 'Failed to reopen ticket. Please try again.').message, {
                cause: err,
            });
        }
    };

    const handleResolveAppealAttachmentUrl = async (
        messageId: string,
        attachmentIndex: number,
    ): Promise<string | null> => {
        try {
            const response = await presignAppealAttachment(
                {
                    ticketCode: ticketCodeParam,
                    trackingToken,
                    messageId,
                    attachmentIndex,
                },
                false,
            ).unwrap();
            return response.data?.url ?? null;
        } catch (err: unknown) {
            throw new Error(extractApiError(err, 'Unable to load attachment.').message, { cause: err });
        }
    };

    const trackingUrl = createdAppeal
        ? `${window.location.origin}${APP_ROUTES.SUPPORT.APPEAL}?${SUPPORT_APPEAL_QUERY_PARAMS.TICKET_CODE}=${encodeURIComponent(
              createdAppeal.ticket.ticketCode,
          )}&${SUPPORT_APPEAL_QUERY_PARAMS.TOKEN}=${encodeURIComponent(createdAppeal.trackingToken)}`
        : '';

    const handleCopyTrackingLink = async () => {
        if (!trackingUrl) {
            return;
        }
        try {
            await navigator.clipboard.writeText(trackingUrl);
            setCopiedLink(true);
        } catch {
            setCopiedLink(false);
        }
    };

    const handleViewCreatedTicket = () => {
        if (!createdAppeal) {
            return;
        }
        const code = createdAppeal.ticket.ticketCode;
        writeStoredTrackingToken(code, createdAppeal.trackingToken);
        setTrackingToken(createdAppeal.trackingToken);
        setCreatedAppeal(null);
        setSearchParams({ [SUPPORT_APPEAL_QUERY_PARAMS.TICKET_CODE]: code });
    };

    const accessExpired = isTrackingMode && (!trackingToken || isTokenAccessError(detailError));
    const detailData = ticketDetailResponse?.data;
    const viewKey = isTrackingMode ? 'tracking' : createdAppeal ? 'created' : !intakeToken ? 'otp' : 'intake';

    return (
        <div className={styles.pageContainer}>
            <div className={styles.contentWrapper}>
                <PageHeader
                    title="Support & Account Appeals"
                    subtitle="Submit an account appeal or track an existing appeal without signing in."
                />

                <AnimatePresence mode="wait">
                    <motion.div
                        key={viewKey}
                        initial={reduced ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={{ duration: reduced ? 0 : 0.24, ease: SILK_EASE }}
                    >
                        {isTrackingMode ? (
                            <>
                                <div className={styles.topActions}>
                                    <motion.button
                                        type="button"
                                        className={styles.backLinkBtn}
                                        onClick={() => {
                                            setTrackingToken('');
                                            setSearchParams({});
                                        }}
                                        whileHover={reduced ? undefined : { x: -2 }}
                                        whileTap={reduced ? undefined : { scale: 0.97 }}
                                    >
                                        <svg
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
                                            <polyline points="15 18 9 12 15 6" />
                                        </svg>
                                        <span>Submit a New Appeal</span>
                                    </motion.button>
                                </div>

                                {accessExpired ? (
                                    <>
                                        <div className={styles.recoveryNotice} role="status">
                                            {trackingToken
                                                ? `Your access link for ticket ${ticketCodeParam} has expired or is invalid. Verify your email below to restore access.`
                                                : `Verify your email to view status and replies for ticket ${ticketCodeParam}.`}
                                        </div>
                                        <AppealOtpForm
                                            ticketCode={ticketCodeParam}
                                            title="Restore Ticket Access"
                                            subtitle={`Enter the email address used for ticket ${ticketCodeParam} to receive a 6-digit code.`}
                                            onVerified={({ appealToken }) => {
                                                writeStoredTrackingToken(ticketCodeParam, appealToken);
                                                setTrackingToken(appealToken);
                                            }}
                                        />
                                    </>
                                ) : isDetailLoading ? (
                                    <div className={styles.skeletonBox} />
                                ) : detailError || !detailData ? (
                                    <section className={styles.card} role="alert">
                                        <h2 className={styles.cardTitle}>Unable to load ticket</h2>
                                        <p className={styles.cardSubtitle}>
                                            {extractApiError(detailError, 'Could not load this appeal ticket.').message}
                                        </p>
                                        <motion.button
                                            type="button"
                                            className={styles.secondaryBtn}
                                            onClick={() => void refetchDetail()}
                                            whileHover={reduced ? undefined : { y: -1 }}
                                            whileTap={reduced ? undefined : { scale: 0.97 }}
                                        >
                                            Try Again
                                        </motion.button>
                                    </section>
                                ) : (
                                    <SupportTicketThread
                                        ticket={detailData.ticket}
                                        messages={detailData.messages}
                                        isReplying={isReplying}
                                        isReopening={isReopening}
                                        onSendReply={handleSendAppealReply}
                                        onReopen={handleReopenAppeal}
                                        onResolveAttachmentUrl={handleResolveAppealAttachmentUrl}
                                        followUpAction={{
                                            label: 'Submit Follow-Up Appeal',
                                            onClick: () => {
                                                setFollowUpParentTicketId(detailData.ticket.id);
                                                setIntakeToken('');
                                            },
                                        }}
                                    />
                                )}
                            </>
                        ) : createdAppeal ? (
                            <section className={styles.successCard} role="status">
                                <div className={styles.successMedallion} aria-hidden="true">
                                    <svg
                                        width="24"
                                        height="24"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.3"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                </div>
                                <h2 className={styles.successTitle}>Appeal Submitted</h2>
                                <span className={styles.ticketCodePill}>{createdAppeal.ticket.ticketCode}</span>
                                <p className={styles.successSubtitle}>
                                    Save your private tracking link below to check status updates and reply.
                                </p>

                                <div className={styles.trackingLinkRow}>
                                    <span className={styles.trackingLinkText} title={trackingUrl}>
                                        {trackingUrl}
                                    </span>
                                    <motion.button
                                        type="button"
                                        className={`${styles.copyLinkBtn} ${copiedLink ? styles.copyLinkBtnCopied : ''}`}
                                        onClick={() => void handleCopyTrackingLink()}
                                        whileTap={reduced ? undefined : { scale: 0.96 }}
                                    >
                                        {copiedLink ? 'Copied' : 'Copy Link'}
                                    </motion.button>
                                </div>

                                <div className={styles.successActions}>
                                    <motion.button
                                        type="button"
                                        className={styles.primaryBtn}
                                        onClick={handleViewCreatedTicket}
                                        whileHover={reduced ? undefined : { y: -1, scale: 1.008 }}
                                        whileTap={reduced ? undefined : { scale: 0.98 }}
                                    >
                                        View Ticket Status
                                    </motion.button>
                                </div>
                            </section>
                        ) : !intakeToken ? (
                            <AppealOtpForm
                                title={
                                    followUpParentTicketId
                                        ? 'Verify Email for Follow-Up Appeal'
                                        : 'Verify Your Email to Continue'
                                }
                                subtitle="Enter the email address associated with your account to receive a 6-digit verification code."
                                onVerified={({ appealToken }) => {
                                    setIntakeToken(appealToken);
                                }}
                            />
                        ) : (
                            <section className={styles.card} aria-labelledby="appeal-intake-heading">
                                <div className={styles.cardHeaderRow}>
                                    <div>
                                        <h2 id="appeal-intake-heading" className={styles.cardTitle}>
                                            {followUpParentTicketId ? 'Submit Follow-Up Appeal' : 'Submit Your Appeal'}
                                        </h2>
                                        <p className={styles.cardSubtitle}>
                                            Provide details about your account status or issue. A tracking link will
                                            also be emailed to you.
                                        </p>
                                    </div>
                                </div>

                                <form className={styles.form} onSubmit={handleCreateAppeal} noValidate>
                                    <div className={styles.fieldGroup}>
                                        <div className={styles.labelRow}>
                                            <label htmlFor="appeal-subject" className={styles.label}>
                                                Subject
                                            </label>
                                            <span className={styles.charCount}>
                                                {subject.length}/{SUPPORT_POLICY.SUBJECT_MAX_LENGTH}
                                            </span>
                                        </div>
                                        <input
                                            id="appeal-subject"
                                            type="text"
                                            className={styles.input}
                                            value={subject}
                                            onChange={(e) => setSubject(e.target.value)}
                                            maxLength={SUPPORT_POLICY.SUBJECT_MAX_LENGTH}
                                            placeholder="Brief summary of your appeal"
                                            disabled={isCreating}
                                            required
                                        />
                                    </div>

                                    <div className={styles.fieldGroup} ref={categoryRef}>
                                        <label
                                            id="appeal-category-label"
                                            htmlFor="appeal-category"
                                            className={styles.label}
                                        >
                                            Category (Optional)
                                        </label>
                                        <div className={styles.dropdownWrapper}>
                                            <button
                                                type="button"
                                                id="appeal-category"
                                                className={`${styles.selectTrigger} ${!hintCategory ? styles.selectPlaceholder : ''}`}
                                                aria-haspopup="listbox"
                                                aria-expanded={isCategoryOpen}
                                                aria-labelledby="appeal-category-label appeal-category"
                                                onClick={() => setIsCategoryOpen((prev) => !prev)}
                                                disabled={isCreating}
                                            >
                                                <span>{selectedCategoryLabel}</span>
                                                <svg
                                                    className={`${styles.selectChevron} ${isCategoryOpen ? styles.selectChevronOpen : ''}`}
                                                    width="16"
                                                    height="16"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth="2"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    aria-hidden="true"
                                                >
                                                    <polyline points="6 9 12 15 18 9" />
                                                </svg>
                                            </button>

                                            <AnimatePresence>
                                                {isCategoryOpen && (
                                                    <motion.ul
                                                        className={styles.dropdownMenu}
                                                        role="listbox"
                                                        aria-labelledby="appeal-category-label"
                                                        initial={reduced ? false : { opacity: 0, y: -6, scale: 0.98 }}
                                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                                        exit={
                                                            reduced
                                                                ? { opacity: 0 }
                                                                : { opacity: 0, y: -4, scale: 0.98 }
                                                        }
                                                        transition={{ duration: reduced ? 0 : 0.16, ease: SILK_EASE }}
                                                    >
                                                        <li
                                                            role="option"
                                                            aria-selected={hintCategory === ''}
                                                            className={`${styles.dropdownOption} ${
                                                                hintCategory === '' ? styles.dropdownOptionActive : ''
                                                            }`}
                                                            onClick={() => {
                                                                setHintCategory('');
                                                                setIsCategoryOpen(false);
                                                            }}
                                                        >
                                                            <span>Select a topic</span>
                                                        </li>
                                                        {SUPPORT_TICKET_CATEGORY_OPTIONS.map((option) => {
                                                            const isSelected = hintCategory === option.value;
                                                            return (
                                                                <li
                                                                    key={option.value}
                                                                    role="option"
                                                                    aria-selected={isSelected}
                                                                    className={`${styles.dropdownOption} ${
                                                                        isSelected ? styles.dropdownOptionActive : ''
                                                                    }`}
                                                                    onClick={() => {
                                                                        setHintCategory(option.value);
                                                                        setIsCategoryOpen(false);
                                                                    }}
                                                                >
                                                                    <span>{option.label}</span>
                                                                    {isSelected && (
                                                                        <svg
                                                                            width="14"
                                                                            height="14"
                                                                            viewBox="0 0 24 24"
                                                                            fill="none"
                                                                            stroke="currentColor"
                                                                            strokeWidth="2.5"
                                                                            strokeLinecap="round"
                                                                            strokeLinejoin="round"
                                                                            aria-hidden="true"
                                                                        >
                                                                            <polyline points="20 6 9 17 4 12" />
                                                                        </svg>
                                                                    )}
                                                                </li>
                                                            );
                                                        })}
                                                    </motion.ul>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    </div>

                                    <div className={styles.fieldGroup}>
                                        <div className={styles.labelRow}>
                                            <label htmlFor="appeal-description" className={styles.label}>
                                                Description
                                            </label>
                                            <span className={styles.charCount}>
                                                {description.length}/{SUPPORT_POLICY.DESCRIPTION_MAX_LENGTH}
                                            </span>
                                        </div>
                                        <textarea
                                            id="appeal-description"
                                            className={styles.textarea}
                                            value={description}
                                            onChange={(e) => setDescription(e.target.value)}
                                            maxLength={SUPPORT_POLICY.DESCRIPTION_MAX_LENGTH}
                                            placeholder="Explain your situation and include any helpful context..."
                                            disabled={isCreating}
                                            required
                                        />
                                    </div>

                                    <div className={styles.fieldGroup}>
                                        <label htmlFor="appeal-attachments" className={styles.label}>
                                            Attachments (Optional)
                                        </label>
                                        <input
                                            ref={fileInputRef}
                                            id="appeal-attachments"
                                            type="file"
                                            className={styles.hiddenFileInput}
                                            accept={SUPPORT_POLICY.ALLOWED_ATTACHMENT_MIME_TYPES.join(',')}
                                            multiple
                                            onChange={(e) => handleFileChange(e.target.files)}
                                            disabled={
                                                isCreating ||
                                                attachments.length >= SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE
                                            }
                                        />
                                        <button
                                            type="button"
                                            className={styles.dropzoneBtn}
                                            onClick={() => fileInputRef.current?.click()}
                                            disabled={
                                                isCreating ||
                                                attachments.length >= SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE
                                            }
                                        >
                                            <span className={styles.dropzoneIcon} aria-hidden="true">
                                                <svg
                                                    width="18"
                                                    height="18"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth="2"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                >
                                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                                    <polyline points="17 8 12 3 7 8" />
                                                    <line x1="12" y1="3" x2="12" y2="15" />
                                                </svg>
                                            </span>
                                            <span className={styles.dropzoneTextGroup}>
                                                <span className={styles.dropzoneTitle}>
                                                    {attachments.length >= SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE
                                                        ? 'Maximum files attached'
                                                        : 'Click to attach screenshots or documents'}
                                                </span>
                                                <span className={styles.dropzoneHint}>
                                                    Up to {SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE} files · JPEG,
                                                    PNG, WebP, or PDF (max 5 MiB)
                                                </span>
                                            </span>
                                        </button>

                                        <AnimatePresence>
                                            {attachments.length > 0 && (
                                                <motion.ul
                                                    className={styles.attachmentList}
                                                    initial={reduced ? false : { opacity: 0, y: 4 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={reduced ? { opacity: 0 } : { opacity: 0 }}
                                                    transition={{ duration: reduced ? 0 : 0.18, ease: SILK_EASE }}
                                                >
                                                    {attachments.map((file, idx) => (
                                                        <li
                                                            key={`${file.name}-${idx}`}
                                                            className={styles.attachmentItem}
                                                        >
                                                            <span className={styles.attachmentMeta}>
                                                                <span className={styles.attachmentName}>
                                                                    {file.name}
                                                                </span>
                                                                <span className={styles.attachmentSize}>
                                                                    {Math.max(1, Math.round(file.size / 1024))} KB
                                                                </span>
                                                            </span>
                                                            <motion.button
                                                                type="button"
                                                                className={styles.removeFileBtn}
                                                                onClick={() => handleRemoveAttachment(idx)}
                                                                disabled={isCreating}
                                                                aria-label={`Remove ${file.name}`}
                                                                whileTap={reduced ? undefined : { scale: 0.9 }}
                                                            >
                                                                Remove
                                                            </motion.button>
                                                        </li>
                                                    ))}
                                                </motion.ul>
                                            )}
                                        </AnimatePresence>
                                    </div>

                                    <AnimatePresence>
                                        {formError && (
                                            <motion.div
                                                key="appeal-form-error"
                                                className={styles.errorAlert}
                                                role="alert"
                                                initial={reduced ? false : { opacity: 0, y: -4, scale: 0.98 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                                                transition={{ duration: reduced ? 0 : 0.18, ease: SILK_EASE }}
                                            >
                                                {formError}
                                            </motion.div>
                                        )}
                                    </AnimatePresence>

                                    <motion.button
                                        type="submit"
                                        className={styles.primaryBtn}
                                        disabled={isCreating}
                                        whileHover={isCreating || reduced ? undefined : { y: -1, scale: 1.008 }}
                                        whileTap={isCreating || reduced ? undefined : { scale: 0.98 }}
                                    >
                                        {isCreating ? 'Submitting Appeal...' : 'Submit Appeal'}
                                    </motion.button>
                                </form>
                            </section>
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
    );
};
