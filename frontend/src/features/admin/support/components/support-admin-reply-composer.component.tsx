import React, { useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, KeyboardEvent } from 'react';
import { ADMIN_SUPPORT_POLICY } from '../constants/admin-support.constants';
import type { AdminSupportTicketDetailDto, SupportMessageVisibility } from '../types/admin-support.types';
import { isTicketTerminal } from '../utils/admin-support.utils';
import styles from './support-admin-thread.module.css';

interface SupportAdminReplyComposerProps {
    ticket: AdminSupportTicketDetailDto;
    canManage: boolean;
    isReplying: boolean;
    isTransitioning: boolean;
    onReply: (body: string, visibility: SupportMessageVisibility, attachments: File[]) => Promise<boolean | void>;
    onRequestInfo: () => Promise<boolean | void>;
    onWaitingInternal: () => Promise<boolean | void>;
    onResolve: (resolutionSummary: string) => Promise<boolean | void>;
}

export const SupportAdminReplyComposer: React.FC<SupportAdminReplyComposerProps> = ({
    ticket,
    canManage,
    isReplying,
    isTransitioning,
    onReply,
    onRequestInfo,
    onWaitingInternal,
    onResolve,
}) => {
    const [visibility, setVisibility] = useState<SupportMessageVisibility>('PUBLIC');
    const [body, setBody] = useState<string>('');
    const [files, setFiles] = useState<File[]>([]);
    const [showResolveForm, setShowResolveForm] = useState<boolean>(false);
    const [resolutionSummary, setResolutionSummary] = useState<string>('');
    const [error, setError] = useState<string | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);

    if (!canManage) {
        return null;
    }

    const terminal = isTicketTerminal(ticket.status);
    const canRequestInfo = !terminal && ticket.status !== 'WAITING_FOR_USER';
    const canMarkWaitingInternal = ticket.status === 'IN_PROGRESS';
    const canSend = Boolean(body.trim()) && !terminal && !isReplying;

    const handleBodyChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
        setBody(e.target.value);
        e.target.style.height = 'auto';
        e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
    };

    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        const selected = Array.from(e.target.files ?? []);
        const combined = [...files, ...selected].slice(0, ADMIN_SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE);
        const oversized = combined.find((f) => f.size > ADMIN_SUPPORT_POLICY.MAX_ATTACHMENT_SIZE_BYTES);
        if (oversized) {
            setError(`Attachment "${oversized.name}" exceeds the 10 MB limit.`);
            return;
        }
        setError(null);
        setFiles(combined);
        e.target.value = '';
    };

    const submitReply = async () => {
        if (!body.trim()) {
            setError('Reply message body is required.');
            return;
        }
        setError(null);
        const ok = await onReply(body.trim(), visibility, files);
        if (ok !== false) {
            setBody('');
            setFiles([]);
            if (textareaRef.current) {
                textareaRef.current.style.height = 'auto';
            }
        }
    };

    const handleReplySubmit = async (e: FormEvent) => {
        e.preventDefault();
        await submitReply();
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey && canSend) {
            e.preventDefault();
            void submitReply();
        }
    };

    const handleResolveSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!resolutionSummary.trim()) {
            setError('Resolution summary is required to resolve this ticket.');
            return;
        }
        setError(null);
        const ok = await onResolve(resolutionSummary.trim());
        if (ok !== false) {
            setResolutionSummary('');
            setShowResolveForm(false);
        }
    };

    return (
        <section className={styles.composerCard} aria-label="Reply and lifecycle actions">
            {!terminal && (
                <div className={styles.dockTopBar}>
                    <div className={styles.visibilitySwitch}>
                        <button
                            type="button"
                            className={`${styles.visBtn} ${visibility === 'PUBLIC' ? styles.visBtnActive : ''}`}
                            onClick={() => setVisibility('PUBLIC')}
                        >
                            Public · {ADMIN_SUPPORT_POLICY.STAFF_PUBLIC_ALIAS}
                        </button>
                        <button
                            type="button"
                            className={`${styles.visBtn} ${visibility === 'INTERNAL_NOTE' ? styles.visBtnInternalActive : ''}`}
                            onClick={() => setVisibility('INTERNAL_NOTE')}
                        >
                            Internal Note
                        </button>
                    </div>

                    <div className={styles.lifecycleInline}>
                        <button
                            type="button"
                            className={styles.secondaryBtn}
                            disabled={isTransitioning || !canRequestInfo}
                            title={
                                canRequestInfo
                                    ? 'Move ticket to Waiting for User'
                                    : 'Ticket is already waiting for the user'
                            }
                            onClick={onRequestInfo}
                        >
                            Request Info
                        </button>
                        <button
                            type="button"
                            className={styles.secondaryBtn}
                            disabled={isTransitioning || !canMarkWaitingInternal}
                            title={
                                canMarkWaitingInternal
                                    ? 'Move ticket to Waiting for Internal'
                                    : 'Only In Progress tickets can move to Waiting for Internal'
                            }
                            onClick={onWaitingInternal}
                        >
                            Wait Internal
                        </button>
                        <button
                            type="button"
                            className={styles.resolveBtn}
                            disabled={isTransitioning}
                            onClick={() => setShowResolveForm((prev) => !prev)}
                        >
                            Resolve
                        </button>
                    </div>
                </div>
            )}

            {showResolveForm && !terminal && (
                <form onSubmit={handleResolveSubmit} className={styles.resolveForm}>
                    <textarea
                        className={styles.textarea}
                        rows={2}
                        value={resolutionSummary}
                        onChange={(e) => setResolutionSummary(e.target.value)}
                        placeholder="Enter resolution summary..."
                        disabled={isTransitioning}
                    />
                    <div className={styles.resolveActions}>
                        <button type="submit" className={styles.resolveBtn} disabled={isTransitioning}>
                            {isTransitioning ? 'Resolving...' : 'Confirm Resolve'}
                        </button>
                        <button type="button" className={styles.secondaryBtn} onClick={() => setShowResolveForm(false)}>
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            {files.length > 0 && (
                <div className={styles.attachmentRow}>
                    {files.map((file, idx) => (
                        <button
                            key={`${file.name}-${idx}`}
                            type="button"
                            className={styles.attachmentBtn}
                            onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                        >
                            {file.name} ×
                        </button>
                    ))}
                </div>
            )}

            {error && <p className={styles.errorText}>{error}</p>}

            <form onSubmit={handleReplySubmit} className={styles.composerForm}>
                <div
                    className={`${styles.chatInputBar} ${
                        visibility === 'INTERNAL_NOTE' ? styles.chatInputBarInternal : ''
                    }`}
                >
                    <label
                        className={`${styles.attachIconBtn} ${terminal || isReplying ? styles.iconDisabled : ''}`}
                        title={`Attach files (${files.length}/${ADMIN_SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE})`}
                        aria-label="Attach files"
                    >
                        <svg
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
                            <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                        </svg>
                        {files.length > 0 && <span className={styles.attachCountBadge}>{files.length}</span>}
                        <input
                            type="file"
                            multiple
                            className={styles.hiddenFileInput}
                            onChange={handleFileChange}
                            disabled={terminal || isReplying}
                        />
                    </label>

                    <textarea
                        ref={textareaRef}
                        rows={1}
                        className={styles.inlineTextarea}
                        maxLength={ADMIN_SUPPORT_POLICY.MESSAGE_BODY_MAX_LENGTH}
                        value={body}
                        onChange={handleBodyChange}
                        onKeyDown={handleKeyDown}
                        placeholder={
                            terminal
                                ? 'Ticket is closed/resolved'
                                : visibility === 'PUBLIC'
                                  ? `Reply as "${ADMIN_SUPPORT_POLICY.STAFF_PUBLIC_ALIAS}"... (Enter to send)`
                                  : 'Add internal staff note... (Enter to post)'
                        }
                        disabled={terminal || isReplying}
                    />

                    <button
                        type="submit"
                        className={`${styles.sendBtn} ${visibility === 'INTERNAL_NOTE' ? styles.sendBtnInternal : ''}`}
                        disabled={!canSend}
                        title={visibility === 'PUBLIC' ? 'Send public reply' : 'Add internal note'}
                    >
                        {isReplying ? '...' : 'Send'}
                    </button>
                </div>
            </form>
        </section>
    );
};
