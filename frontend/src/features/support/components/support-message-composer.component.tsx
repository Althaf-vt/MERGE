import { useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, KeyboardEvent } from 'react';
import { SUPPORT_POLICY } from '../constants/support.constants';
import styles from './support-message-composer.module.css';

export interface SupportMessageComposerProps {
    isSubmitting: boolean;
    onSendReply: (body: string, attachments: File[]) => Promise<void>;
}

const NEAR_LIMIT_THRESHOLD = 4500;

export const SupportMessageComposer = ({ isSubmitting, onSendReply }: SupportMessageComposerProps) => {
    const [body, setBody] = useState('');
    const [attachments, setAttachments] = useState<File[]>([]);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);

    const resizeTextarea = (el: HTMLTextAreaElement | null) => {
        if (!el) return;
        el.style.height = 'auto';
        el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
    };

    const handleBodyChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
        setBody(e.target.value);
        resizeTextarea(e.target);
    };

    const handleFileChange = (files: FileList | null) => {
        if (!files || files.length === 0) {
            return;
        }

        setError(null);
        const nextFiles = [...attachments];
        for (const file of Array.from(files)) {
            if (nextFiles.length >= SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE) {
                setError(`You can attach up to ${SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE} files per message.`);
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
            setError('Please enter a message.');
            return;
        }

        try {
            await onSendReply(trimmedBody, attachments);
            setBody('');
            setAttachments([]);
            if (textareaRef.current) {
                textareaRef.current.style.height = 'auto';
            }
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Failed to send message. Please try again.');
        }
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        await submitReply();
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key === 'Enter' && !event.shiftKey && !isSubmitting) {
            event.preventDefault();
            if (body.trim()) {
                void submitReply();
            }
        }
    };

    const atAttachmentLimit = attachments.length >= SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE;
    const canSend = Boolean(body.trim()) && !isSubmitting;

    return (
        <section className={styles.composerBar} aria-label="Message composer">
            <form className={styles.form} onSubmit={handleSubmit} noValidate>
                {attachments.length > 0 && (
                    <ul className={styles.attachmentList}>
                        {attachments.map((file, idx) => (
                            <li key={`${file.name}-${idx}`} className={styles.attachmentChip}>
                                <span className={styles.attachmentName}>{file.name}</span>
                                <button
                                    type="button"
                                    className={styles.removeFileBtn}
                                    onClick={() => handleRemoveAttachment(idx)}
                                    disabled={isSubmitting}
                                    aria-label={`Remove ${file.name}`}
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

                <div className={styles.pillContainer}>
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
                        className={`${styles.iconBtn} ${styles.attachIconBtn} ${
                            isSubmitting || atAttachmentLimit ? styles.iconBtnDisabled : ''
                        }`}
                        title="Attach JPEG, PNG, WebP, or PDF (max 5 files, 5 MiB each)"
                        aria-label="Attach files"
                    >
                        <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                        </svg>
                        {attachments.length > 0 && (
                            <span className={styles.attachCountBadge}>{attachments.length}</span>
                        )}
                    </label>

                    <textarea
                        ref={textareaRef}
                        id="support-reply-body"
                        aria-label="Message input"
                        rows={1}
                        className={styles.pillTextarea}
                        value={body}
                        onChange={handleBodyChange}
                        onKeyDown={handleKeyDown}
                        maxLength={SUPPORT_POLICY.MESSAGE_BODY_MAX_LENGTH}
                        placeholder={`Message ${SUPPORT_POLICY.STAFF_PUBLIC_ALIAS}...`}
                        disabled={isSubmitting}
                        required
                    />

                    {body.length >= NEAR_LIMIT_THRESHOLD && (
                        <span className={styles.charCount}>{SUPPORT_POLICY.MESSAGE_BODY_MAX_LENGTH - body.length}</span>
                    )}

                    <button
                        type="submit"
                        className={`${styles.sendCircleBtn} ${canSend ? styles.sendCircleBtnActive : ''}`}
                        disabled={!canSend}
                        aria-label={isSubmitting ? 'Sending message' : 'Send message'}
                        title="Send message (Enter)"
                    >
                        {isSubmitting ? (
                            <span className={styles.spinner} aria-hidden="true" />
                        ) : (
                            <svg
                                width="17"
                                height="17"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                aria-hidden="true"
                            >
                                <line x1="22" y1="2" x2="11" y2="13" />
                                <polygon points="22 2 15 22 11 13 2 9 22 2" />
                            </svg>
                        )}
                    </button>
                </div>
            </form>
        </section>
    );
};
