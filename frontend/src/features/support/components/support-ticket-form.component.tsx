import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../../shared/components/motion';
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
    const shouldReduceMotion = useReducedMotion();
    const [subject, setSubject] = useState('');
    const [description, setDescription] = useState('');
    const [hintCategory, setHintCategory] = useState<TicketCategory | ''>(defaultHintCategory ?? '');
    const [isCategoryOpen, setIsCategoryOpen] = useState(false);
    const [attachments, setAttachments] = useState<File[]>([]);
    const [formError, setFormError] = useState<string | null>(null);
    const [idempotencyKey, setIdempotencyKey] = useState<string>(createIdempotencyKey);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const categoryRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!isCategoryOpen) return;
        const handleClickOutside = (event: MouseEvent) => {
            if (categoryRef.current && !categoryRef.current.contains(event.target as Node)) {
                setIsCategoryOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isCategoryOpen]);

    const selectedCategoryLabel =
        SUPPORT_TICKET_CATEGORY_OPTIONS.find((option) => option.value === hintCategory)?.label ?? 'Select a topic';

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
        <section className={styles.formWrapper} aria-labelledby="support-modal-title">
            <div className={styles.formHeader}>
                <h2 id="support-modal-title" className={styles.formTitle}>
                    {parentTicketId ? 'Create Follow-Up Ticket' : 'New Support Request'}
                </h2>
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

                <div className={styles.fieldGroup} ref={categoryRef}>
                    <label id="support-category-label" className={styles.label}>
                        Category (Optional)
                    </label>
                    <div className={styles.dropdownWrapper}>
                        <button
                            type="button"
                            id="support-category"
                            className={`${styles.selectTrigger} ${!hintCategory ? styles.selectPlaceholder : ''}`}
                            aria-haspopup="listbox"
                            aria-expanded={isCategoryOpen}
                            aria-labelledby="support-category-label support-category"
                            onClick={() => setIsCategoryOpen((prev) => !prev)}
                            disabled={isLoading}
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
                                    aria-labelledby="support-category-label"
                                    initial={shouldReduceMotion ? false : { opacity: 0, y: -6, scale: 0.98 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                                    transition={{ duration: shouldReduceMotion ? 0 : 0.16, ease: SILK_EASE }}
                                >
                                    <li
                                        role="option"
                                        aria-selected={hintCategory === ''}
                                        className={`${styles.dropdownOption} ${hintCategory === '' ? styles.dropdownOptionActive : ''}`}
                                        onClick={() => {
                                            setHintCategory('');
                                            setIsCategoryOpen(false);
                                        }}
                                    >
                                        Select a topic
                                    </li>
                                    {SUPPORT_TICKET_CATEGORY_OPTIONS.map((option) => {
                                        const isSelected = hintCategory === option.value;
                                        return (
                                            <li
                                                key={option.value}
                                                role="option"
                                                aria-selected={isSelected}
                                                className={`${styles.dropdownOption} ${isSelected ? styles.dropdownOptionActive : ''}`}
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
                            Attach Files ({attachments.length}/{SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE})
                        </button>
                        <span className={styles.fileHint}>JPEG, PNG, WebP, or PDF up to 5 MiB</span>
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
                        <motion.button
                            type="button"
                            className={styles.cancelBtn}
                            onClick={onCancel}
                            disabled={isLoading}
                            whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                            whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                        >
                            Cancel
                        </motion.button>
                    )}
                    <motion.button
                        type="submit"
                        className={styles.submitBtn}
                        disabled={isLoading}
                        whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                        whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                    >
                        {isLoading ? 'Submitting...' : 'Submit Ticket'}
                    </motion.button>
                </div>
            </form>
        </section>
    );
};
