import { useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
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

    const submitReply = async () => {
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

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        await submitReply();
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !isSubmitting) {
            event.preventDefault();
            void submitReply();
        }
    };

    const atAttachmentLimit = attachments.length >= SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE;

    return (
        <section className={styles.composerCard} aria-label="Reply to conversation">
            <form className={styles.form} onSubmit={handleSubmit} noValidate>
                <div className={styles.inputBox}>
                    <textarea
                        id="support-reply-body"
                        aria-label="Reply message"
                        className={styles.textarea}
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        onKeyDown={handleKeyDown}
                        maxLength={SUPPORT_POLICY.MESSAGE_BODY_MAX_LENGTH}
                        placeholder="Write a message to MERGE Support... (Ctrl+Enter to send)"
                        disabled={isSubmitting}
                        required
                    />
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
                                    disabled={isSubmitting}
                                >
                                    ×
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

                <div className={styles.actionRow}>
                    <div className={styles.leftActions}>
                        <input
                            ref={fileInputRef}
                            id="support-reply-files"
                            type="file"
                            className={styles.hiddenFileInput}
                            accept={SUPPORT_POLICY.ALLOWED_ATTACHMENT_MIME_TYPES.join(',')}
                            multiple
                            onChange={(e) => handleFileChange(e.target.files)}
                            disabled={isSubmitting || atAttachmentLimit}
                        />
                        <label
                            htmlFor="support-reply-files"
                            className={`${styles.attachBtn} ${isSubmitting || atAttachmentLimit ? styles.attachBtnDisabled : ''}`}
                        >
                            + Attach ({attachments.length}/{SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE})
                        </label>
                        <span className={styles.fileHint}>JPEG, PNG, WebP, PDF · max 5 MiB</span>
                    </div>

                    <div className={styles.rightActions}>
                        <span className={styles.charCount}>
                            {body.length}/{SUPPORT_POLICY.MESSAGE_BODY_MAX_LENGTH}
                        </span>
                        <button type="submit" className={styles.submitBtn} disabled={isSubmitting}>
                            {isSubmitting ? 'Sending...' : 'Send Reply'}
                        </button>
                    </div>
                </div>
            </form>
        </section>
    );
};
