import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { SUPPORT_POLICY } from '../constants/support.constants';
import styles from './support-message-composer.module.css';

export interface SupportMessageComposerProps {
    isSubmitting: boolean;
    onSendReply: (body: string, attachments: File[]) => Promise<void>;
}

export const SupportMessageComposer = ({ isSubmitting, onSendReply }: SupportMessageComposerProps) => {
    const [body, setBody] = useState('');
    const [attachments, setAttachments] = useState<File[]>([]);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const handleFileChange = (files: FileList | null) => {
        if (!files || files.length === 0) {
            return;
        }

        const nextFiles = [...attachments];
        for (const file of Array.from(files)) {
            if (nextFiles.length >= SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE) {
                setError(`You can attach up to ${SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE} files per reply.`);
                break;
            }
            if (!(SUPPORT_POLICY.ALLOWED_ATTACHMENT_MIME_TYPES as readonly string[]).includes(file.type)) {
                setError('Only JPEG, PNG, WebP, and PDF files are supported.');
                continue;
            }
            if (file.size > SUPPORT_POLICY.MAX_ATTACHMENT_SIZE_BYTES) {
                setError(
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
        setError(null);

        const trimmedBody = body.trim();
        if (!trimmedBody) {
            setError('Please enter a reply message.');
            return;
        }

        try {
            await onSendReply(trimmedBody, attachments);
            setBody('');
            setAttachments([]);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Failed to send reply. Please try again.');
        }
    };

    return (
        <section className={styles.composerCard} aria-labelledby="support-reply-heading">
            <h3 id="support-reply-heading" className={styles.composerTitle}>
                Send a Reply
            </h3>

            <form className={styles.form} onSubmit={handleSubmit} noValidate>
                <div className={styles.labelRow}>
                    <label htmlFor="support-reply-body" className={styles.label}>
                        Message
                    </label>
                    <span className={styles.charCount}>
                        {body.length}/{SUPPORT_POLICY.MESSAGE_BODY_MAX_LENGTH}
                    </span>
                </div>

                <textarea
                    id="support-reply-body"
                    className={styles.textarea}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    maxLength={SUPPORT_POLICY.MESSAGE_BODY_MAX_LENGTH}
                    placeholder="Write your reply to MERGE Support..."
                    disabled={isSubmitting}
                    required
                />

                <p className={styles.fileHint}>
                    Optional attachments: up to {SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE} files (JPEG, PNG, WebP, or
                    PDF, max 5 MiB each).
                </p>

                <input
                    ref={fileInputRef}
                    type="file"
                    className={styles.fileInput}
                    accept={SUPPORT_POLICY.ALLOWED_ATTACHMENT_MIME_TYPES.join(',')}
                    multiple
                    onChange={(e) => handleFileChange(e.target.files)}
                    disabled={isSubmitting || attachments.length >= SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE}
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
                                    disabled={isSubmitting}
                                >
                                    Remove
                                </button>
                            </li>
                        ))}
                    </ul>
                )}

                {error && (
                    <div className={styles.errorAlert} role="alert">
                        {error}
                    </div>
                )}

                <button type="submit" className={styles.submitBtn} disabled={isSubmitting}>
                    {isSubmitting ? 'Sending...' : 'Send Reply'}
                </button>
            </form>
        </section>
    );
};
