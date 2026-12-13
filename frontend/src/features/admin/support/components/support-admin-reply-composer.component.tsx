import React, { useState } from 'react';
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

    if (!canManage) {
        return null;
    }

    const terminal = isTicketTerminal(ticket.status);
    const canRequestInfo = !terminal && ticket.status !== 'WAITING_FOR_USER';
    const canMarkWaitingInternal = ticket.status === 'IN_PROGRESS';

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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

    const handleReplySubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!body.trim()) {
            setError('Reply message body is required.');
            return;
        }
        setError(null);
        const ok = await onReply(body.trim(), visibility, files);
        if (ok !== false) {
            setBody('');
            setFiles([]);
        }
    };

    const handleResolveSubmit = async (e: React.FormEvent) => {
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
            <form onSubmit={handleReplySubmit} className={styles.composerForm}>
                <div className={styles.visibilitySwitch}>
                    <button
                        type="button"
                        className={`${styles.visBtn} ${visibility === 'PUBLIC' ? styles.visBtnActive : ''}`}
                        onClick={() => setVisibility('PUBLIC')}
                    >
                        Public Reply ({ADMIN_SUPPORT_POLICY.STAFF_PUBLIC_ALIAS})
                    </button>
                    <button
                        type="button"
                        className={`${styles.visBtn} ${visibility === 'INTERNAL_NOTE' ? styles.visBtnInternalActive : ''}`}
                        onClick={() => setVisibility('INTERNAL_NOTE')}
                    >
                        Internal Note (Staff Only)
                    </button>
                </div>

                <textarea
                    className={styles.textarea}
                    rows={4}
                    maxLength={ADMIN_SUPPORT_POLICY.MESSAGE_BODY_MAX_LENGTH}
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder={
                        visibility === 'PUBLIC'
                            ? `Write a public reply sent as "${ADMIN_SUPPORT_POLICY.STAFF_PUBLIC_ALIAS}"...`
                            : 'Write an internal staff-only note...'
                    }
                    disabled={terminal || isReplying}
                />

                <div className={styles.composerFooter}>
                    <label className={styles.fileLabel}>
                        Attach files ({files.length}/{ADMIN_SUPPORT_POLICY.MAX_ATTACHMENTS_PER_MESSAGE})
                        <input
                            type="file"
                            multiple
                            className={styles.hiddenFileInput}
                            onChange={handleFileChange}
                            disabled={terminal || isReplying}
                        />
                    </label>
                    <button type="submit" className={styles.primaryBtn} disabled={terminal || isReplying}>
                        {isReplying
                            ? 'Sending...'
                            : visibility === 'PUBLIC'
                              ? 'Send Public Reply'
                              : 'Add Internal Note'}
                    </button>
                </div>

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
            </form>

            {error && <p className={styles.errorText}>{error}</p>}

            {!terminal && (
                <>
                    <div className={styles.lifecycleBar}>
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
                            Request User Info
                        </button>
                        <button
                            type="button"
                            className={styles.secondaryBtn}
                            disabled={isTransitioning || !canMarkWaitingInternal}
                            title={
                                canMarkWaitingInternal
                                    ? 'Move ticket to Waiting for Internal'
                                    : 'Only tickets in In Progress can move to Waiting for Internal'
                            }
                            onClick={onWaitingInternal}
                        >
                            Mark Waiting Internal
                        </button>
                        <button
                            type="button"
                            className={styles.resolveBtn}
                            disabled={isTransitioning}
                            onClick={() => setShowResolveForm((prev) => !prev)}
                        >
                            Resolve Ticket
                        </button>
                    </div>
                    {(!canRequestInfo || !canMarkWaitingInternal) && (
                        <p className={styles.lifecycleHint}>
                            {ticket.status === 'WAITING_FOR_USER'
                                ? 'Currently waiting for user reply. Only Resolve Ticket is available until the requester responds.'
                                : 'Mark Waiting Internal is enabled once ticket status is In Progress (e.g., after an admin public reply).'}
                        </p>
                    )}
                </>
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
        </section>
    );
};
