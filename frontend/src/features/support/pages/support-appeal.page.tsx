import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { useCreateAppealSupportTicketMutation } from '../api/support.api';
import { AppealOtpForm } from '../components/appeal-otp-form.component';
import {
    SUPPORT_APPEAL_QUERY_PARAMS,
    SUPPORT_POLICY,
    SUPPORT_TICKET_CATEGORY_OPTIONS,
} from '../constants/support.constants';
import type { AppealSupportTicketCreatedResponseDto, TicketCategory } from '../types/support.types';
import styles from './support-appeal.module.css';

const createIdempotencyKey = () => crypto.randomUUID();

const extractApiErrorMessage = (error: unknown, fallback: string): string => {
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

export const SupportAppealPage = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const tokenParam = searchParams.get(SUPPORT_APPEAL_QUERY_PARAMS.TOKEN)?.trim() || '';
    const ticketCodeParam = searchParams.get(SUPPORT_APPEAL_QUERY_PARAMS.TICKET_CODE)?.trim() || '';

    const [intakeToken, setIntakeToken] = useState<string>(() => (!ticketCodeParam && tokenParam ? tokenParam : ''));
    const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);

    const [subject, setSubject] = useState('');
    const [description, setDescription] = useState('');
    const [hintCategory, setHintCategory] = useState<TicketCategory | ''>('SAFETY_AND_APPEALS');
    const [attachments, setAttachments] = useState<File[]>([]);
    const [formError, setFormError] = useState<string | null>(null);
    const [idempotencyKey, setIdempotencyKey] = useState<string>(createIdempotencyKey);
    const [createdAppeal, setCreatedAppeal] = useState<AppealSupportTicketCreatedResponseDto | null>(null);
    const [copiedLink, setCopiedLink] = useState(false);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const [createAppealTicket, { isLoading: isCreating }] = useCreateAppealSupportTicketMutation();

    useEffect(() => {
        if (!ticketCodeParam && tokenParam) {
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
                appealToken: intakeToken,
                attachments: attachments.length > 0 ? attachments : undefined,
                idempotencyKey,
            }).unwrap();

            if (response.data) {
                setCreatedAppeal(response.data);
                setSubject('');
                setDescription('');
                setAttachments([]);
                setIdempotencyKey(createIdempotencyKey());
            }
        } catch (err: unknown) {
            setFormError(extractApiErrorMessage(err, 'Unable to submit appeal. Please try again.'));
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

    return (
        <div className={styles.pageContainer}>
            <div className={styles.contentWrapper}>
                <header className={styles.headerSection}>
                    <h1 className={styles.pageTitle}>Support &amp; Account Appeals</h1>
                    <p className={styles.pageSubtitle}>
                        Submit an account appeal or access support without signing in.
                    </p>
                </header>

                {createdAppeal ? (
                    <section className={styles.card} role="status">
                        <h2 className={styles.cardTitle}>Appeal Submitted</h2>
                        <p className={styles.cardSubtitle}>
                            Your ticket <strong>{createdAppeal.ticket.ticketCode}</strong> has been created. Save the
                            tracking link below to check status updates and reply.
                        </p>

                        <div className={styles.trackingLinkBox}>{trackingUrl}</div>

                        <div className={styles.successActions}>
                            <button
                                type="button"
                                className={styles.secondaryBtn}
                                onClick={() => void handleCopyTrackingLink()}
                            >
                                {copiedLink ? 'Tracking Link Copied' : 'Copy Tracking Link'}
                            </button>
                        </div>
                    </section>
                ) : !intakeToken ? (
                    <AppealOtpForm
                        title="Verify Your Email to Continue"
                        subtitle="Enter the email address associated with your account to receive a 6-digit verification code."
                        onVerified={({ email, appealToken }) => {
                            setVerifiedEmail(email);
                            setIntakeToken(appealToken);
                        }}
                    />
                ) : (
                    <section className={styles.card} aria-labelledby="appeal-intake-heading">
                        <h2 id="appeal-intake-heading" className={styles.cardTitle}>
                            Submit Your Appeal
                        </h2>
                        <p className={styles.cardSubtitle}>
                            Provide details about your account status or issue. A tracking link will also be emailed to
                            you.
                        </p>

                        <div className={styles.verifiedNotice}>
                            {verifiedEmail
                                ? `Email verified (${verifiedEmail}). You can now submit your appeal.`
                                : 'Your appeal link is verified. You can now submit your appeal.'}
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

                            <div className={styles.fieldGroup}>
                                <label htmlFor="appeal-category" className={styles.label}>
                                    Category (Optional)
                                </label>
                                <select
                                    id="appeal-category"
                                    className={styles.select}
                                    value={hintCategory}
                                    onChange={(e) => setHintCategory(e.target.value as TicketCategory | '')}
                                    disabled={isCreating}
                                >
                                    <option value="">Select a topic (optional)</option>
                                    {SUPPORT_TICKET_CATEGORY_OPTIONS.map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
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
                                <p className={styles.fileHint}>
                                    Up to {SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE} files (JPEG, PNG, WebP, or PDF,
                                    max 5 MiB each).
                                </p>
                                <input
                                    ref={fileInputRef}
                                    id="appeal-attachments"
                                    type="file"
                                    className={styles.fileInput}
                                    accept={SUPPORT_POLICY.ALLOWED_ATTACHMENT_MIME_TYPES.join(',')}
                                    multiple
                                    onChange={(e) => handleFileChange(e.target.files)}
                                    disabled={
                                        isCreating || attachments.length >= SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE
                                    }
                                />
                                {attachments.length > 0 && (
                                    <ul className={styles.attachmentList}>
                                        {attachments.map((file, idx) => (
                                            <li key={`${file.name}-${idx}`} className={styles.attachmentItem}>
                                                <span>
                                                    {file.name} ({Math.max(1, Math.round(file.size / 1024))} KB)
                                                </span>
                                                <button
                                                    type="button"
                                                    className={styles.removeFileBtn}
                                                    onClick={() => handleRemoveAttachment(idx)}
                                                    disabled={isCreating}
                                                >
                                                    Remove
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>

                            {formError && (
                                <div className={styles.errorAlert} role="alert">
                                    {formError}
                                </div>
                            )}

                            <button type="submit" className={styles.primaryBtn} disabled={isCreating}>
                                {isCreating ? 'Submitting Appeal...' : 'Submit Appeal'}
                            </button>
                        </form>
                    </section>
                )}
            </div>
        </div>
    );
};
