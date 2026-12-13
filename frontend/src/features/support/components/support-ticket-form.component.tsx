import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useCreateUserSupportTicketMutation } from '../api/support.api';
import { SUPPORT_POLICY, SUPPORT_TICKET_CATEGORY_OPTIONS } from '../constants/support.constants';
import type { SupportTicketDetailResponseDto, TicketCategory } from '../types/support.types';
import styles from './support-ticket-form.module.css';

export interface SupportTicketFormProps {
    parentTicketId?: string;
    defaultHintCategory?: TicketCategory;
    onCreated?: (ticket: SupportTicketDetailResponseDto) => void;
    onCancel?: () => void;
}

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

export const SupportTicketForm = ({
    parentTicketId,
    defaultHintCategory,
    onCreated,
    onCancel,
}: SupportTicketFormProps) => {
    const [subject, setSubject] = useState('');
    const [description, setDescription] = useState('');
    const [hintCategory, setHintCategory] = useState<TicketCategory | ''>(defaultHintCategory ?? '');
    const [attachments, setAttachments] = useState<File[]>([]);
    const [formError, setFormError] = useState<string | null>(null);
    const [idempotencyKey, setIdempotencyKey] = useState<string>(createIdempotencyKey);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const [createTicket, { isLoading }] = useCreateUserSupportTicketMutation();

    const handleFileChange = (files: FileList | null) => {
        if (!files || files.length === 0) {
            return;
        }

        const nextFiles = [...attachments];
        for (const file of Array.from(files)) {
            if (nextFiles.length >= SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE) {
                setFormError(`You can attach up to ${SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE} files per ticket.`);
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

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setFormError(null);

        const trimmedSubject = subject.trim();
        const trimmedDescription = description.trim();

        if (!trimmedSubject) {
            setFormError('Please enter a subject for your support request.');
            return;
        }
        if (!trimmedDescription) {
            setFormError('Please describe the issue or question.');
            return;
        }

        try {
            const response = await createTicket({
                subject: trimmedSubject,
                description: trimmedDescription,
                hintCategory: hintCategory || undefined,
                parentTicketId: parentTicketId || undefined,
                attachments: attachments.length > 0 ? attachments : undefined,
                idempotencyKey,
            }).unwrap();

            setSubject('');
            setDescription('');
            setHintCategory(defaultHintCategory ?? '');
            setAttachments([]);
            setIdempotencyKey(createIdempotencyKey());

            if (response.data && onCreated) {
                onCreated(response.data);
            }
        } catch (err: unknown) {
            setFormError(extractApiErrorMessage(err, 'Failed to submit support ticket. Please try again.'));
        }
    };

    return (
        <section className={styles.formCard} aria-labelledby="support-modal-title">
            <div className={styles.formHeader}>
                <div className={styles.formHeaderRow}>
                    <h2 id="support-modal-title" className={styles.formTitle}>
                        {parentTicketId ? 'Create Follow-Up Ticket' : 'New Support Request'}
                    </h2>
                    {onCancel && (
                        <button
                            type="button"
                            className={styles.closeBtn}
                            onClick={onCancel}
                            aria-label="Close support request dialog"
                            disabled={isLoading}
                        >
                            &times;
                        </button>
                    )}
                </div>
                <p className={styles.formSubtitle}>
                    Describe what happened and attach screenshots or documents if needed.
                </p>
            </div>

            {parentTicketId && (
                <div className={styles.followUpNotice}>
                    This request will be linked as a follow-up to your previous closed ticket.
                </div>
            )}

            <form className={styles.form} onSubmit={handleSubmit} noValidate>
                <div className={styles.fieldGroup}>
                    <div className={styles.labelRow}>
                        <label htmlFor="support-subject" className={styles.label}>
                            Subject
                        </label>
                        <span className={styles.charCount}>
                            {subject.length}/{SUPPORT_POLICY.SUBJECT_MAX_LENGTH}
                        </span>
                    </div>
                    <input
                        id="support-subject"
                        type="text"
                        className={styles.input}
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        maxLength={SUPPORT_POLICY.SUBJECT_MAX_LENGTH}
                        placeholder="Brief summary of your request"
                        disabled={isLoading}
                        required
                    />
                </div>

                <div className={styles.fieldGroup}>
                    <label htmlFor="support-category" className={styles.label}>
                        Category (Optional)
                    </label>
                    <select
                        id="support-category"
                        className={styles.select}
                        value={hintCategory}
                        onChange={(e) => setHintCategory(e.target.value as TicketCategory | '')}
                        disabled={isLoading}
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
                        <label htmlFor="support-description" className={styles.label}>
                            Description
                        </label>
                        <span className={styles.charCount}>
                            {description.length}/{SUPPORT_POLICY.DESCRIPTION_MAX_LENGTH}
                        </span>
                    </div>
                    <textarea
                        id="support-description"
                        className={styles.textarea}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        maxLength={SUPPORT_POLICY.DESCRIPTION_MAX_LENGTH}
                        placeholder="Share relevant details, dates, or error messages..."
                        disabled={isLoading}
                        required
                    />
                </div>

                <div className={styles.fieldGroup}>
                    <span className={styles.label}>Attachments (Optional)</span>
                    <input
                        ref={fileInputRef}
                        id="support-attachments"
                        type="file"
                        className={styles.hiddenFileInput}
                        accept={SUPPORT_POLICY.ALLOWED_ATTACHMENT_MIME_TYPES.join(',')}
                        multiple
                        onChange={(e) => handleFileChange(e.target.files)}
                        disabled={isLoading || attachments.length >= SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE}
                    />
                    <div className={styles.attachRow}>
                        <button
                            type="button"
                            className={styles.attachBtn}
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isLoading || attachments.length >= SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE}
                        >
                            + Attach Files ({attachments.length}/{SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE})
                        </button>
                        <span className={styles.fileHint}>JPEG, PNG, WebP, or PDF &middot; max 5 MiB each</span>
                    </div>
                    {attachments.length > 0 && (
                        <ul className={styles.attachmentList}>
                            {attachments.map((file, idx) => (
                                <li key={`${file.name}-${idx}`} className={styles.attachmentItem}>
                                    <span className={styles.attachmentName}>
                                        {file.name} ({Math.max(1, Math.round(file.size / 1024))} KB)
                                    </span>
                                    <button
                                        type="button"
                                        className={styles.removeFileBtn}
                                        onClick={() => handleRemoveAttachment(idx)}
                                        disabled={isLoading}
                                        aria-label={`Remove ${file.name}`}
                                    >
                                        &times;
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

                <div className={styles.formFooter}>
                    {onCancel && (
                        <button type="button" className={styles.cancelBtn} onClick={onCancel} disabled={isLoading}>
                            Cancel
                        </button>
                    )}
                    <button type="submit" className={styles.submitBtn} disabled={isLoading}>
                        {isLoading ? 'Submitting...' : 'Submit Ticket'}
                    </button>
                </div>
            </form>
        </section>
    );
};
