import React, { useEffect, useRef, useState } from 'react';
import { ADMIN_SUPPORT_POLICY } from '../constants/admin-support.constants';
import type {
    AdminSupportTicketDetailDto,
    SupportMessageDto,
    SupportTicketActivityDto,
} from '../types/admin-support.types';
import { formatAttachmentBytes, formatSupportDateTime } from '../utils/admin-support.utils';
import styles from './support-admin-thread.module.css';

interface SupportAdminThreadProps {
    ticket: AdminSupportTicketDetailDto;
    messages: SupportMessageDto[];
    activities: SupportTicketActivityDto[];
    canReplayAudit: boolean;
    replayingActivityId: string | null;
    onPresignAttachment: (messageId: string, attachmentIndex: number) => Promise<string | null>;
    onReplayAudit: (activityId: string) => Promise<void>;
    composer?: React.ReactNode;
}

type AdminThreadTab = 'CONVERSATION' | 'TIMELINE';

const isAssignmentActivity = (activityType: SupportTicketActivityDto['activityType']): boolean =>
    activityType === 'TICKET_ASSIGNED' ||
    activityType === 'TICKET_REASSIGNED' ||
    activityType === 'CAPACITY_OVERRIDDEN';

const isImageMimeType = (mimeType: string): boolean => mimeType.startsWith('image/');

const EyeIcon = () => (
    <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
    >
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
    </svg>
);

const DownloadIcon = () => (
    <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
    >
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
);

const FileIcon = () => (
    <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
    >
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
    </svg>
);

interface AdminAttachmentGalleryProps {
    messageId: string;
    attachments: SupportMessageDto['attachments'];
    onPresignAttachment: (messageId: string, attachmentIndex: number) => Promise<string | null>;
    onOpenLightbox: (preview: { url: string; fileName: string }) => void;
}

const AdminAttachmentGallery: React.FC<AdminAttachmentGalleryProps> = ({
    messageId,
    attachments,
    onPresignAttachment,
    onOpenLightbox,
}) => {
    const [resolvedUrls, setResolvedUrls] = useState<Record<number, string>>({});
    const [busyIndex, setBusyIndex] = useState<number | null>(null);
    const presignRef = useRef(onPresignAttachment);

    useEffect(() => {
        presignRef.current = onPresignAttachment;
    }, [onPresignAttachment]);

    useEffect(() => {
        let cancelled = false;
        const cleanImages = attachments
            .map((att, idx) => ({ att, idx }))
            .filter(({ att }) => att.scanStatus === 'CLEAN' && isImageMimeType(att.mimeType));

        if (cleanImages.length === 0) {
            return;
        }

        void Promise.all(
            cleanImages.map(async ({ idx }) => {
                try {
                    const url = await presignRef.current(messageId, idx);
                    if (!cancelled && url) {
                        setResolvedUrls((prev) => (prev[idx] ? prev : { ...prev, [idx]: url }));
                    }
                } catch {
                    // Fallback to manual icon trigger if auto-preview fails
                }
            }),
        );

        return () => {
            cancelled = true;
        };
    }, [attachments, messageId]);

    const resolveUrl = async (idx: number): Promise<string | null> => {
        const cached = resolvedUrls[idx];
        if (cached) return cached;
        const url = await onPresignAttachment(messageId, idx);
        if (url) {
            setResolvedUrls((prev) => ({ ...prev, [idx]: url }));
        }
        return url;
    };

    const handleView = async (idx: number, att: SupportMessageDto['attachments'][number]) => {
        setBusyIndex(idx);
        try {
            const url = await resolveUrl(idx);
            if (!url) return;
            if (isImageMimeType(att.mimeType)) {
                onOpenLightbox({ url, fileName: att.fileName });
            } else {
                window.open(url, '_blank', 'noopener,noreferrer');
            }
        } finally {
            setBusyIndex(null);
        }
    };

    const handleDownload = async (idx: number) => {
        setBusyIndex(idx);
        try {
            const url = await resolveUrl(idx);
            if (url) {
                window.open(url, '_blank', 'noopener,noreferrer');
            }
        } finally {
            setBusyIndex(null);
        }
    };

    return (
        <div className={styles.attachmentRow}>
            {attachments.map((att, idx) => {
                const isClean = att.scanStatus === 'CLEAN';
                const isImage = isImageMimeType(att.mimeType);
                const previewUrl = resolvedUrls[idx];

                if (isClean && isImage && previewUrl) {
                    return (
                        <div key={`${messageId}-${att.fileName}-${idx}`} className={styles.imageCard}>
                            <button
                                type="button"
                                className={styles.imagePreviewTrigger}
                                onClick={() => onOpenLightbox({ url: previewUrl, fileName: att.fileName })}
                                aria-label={`View ${att.fileName}`}
                                title="View full image"
                            >
                                <img src={previewUrl} alt={att.fileName} className={styles.previewImg} loading="lazy" />
                            </button>
                            <div className={styles.imageOverlayBar}>
                                <span className={styles.imageCaption} title={att.fileName}>
                                    {att.fileName}
                                </span>
                                <button
                                    type="button"
                                    className={styles.overlayIconBtn}
                                    onClick={() => handleDownload(idx)}
                                    disabled={busyIndex === idx}
                                    aria-label={`Download ${att.fileName}`}
                                    title="Download"
                                >
                                    <DownloadIcon />
                                </button>
                            </div>
                        </div>
                    );
                }

                return (
                    <div key={`${messageId}-${att.fileName}-${idx}`} className={styles.attachmentCard}>
                        <div className={styles.attachmentMeta}>
                            <span className={styles.fileIconWrap}>
                                <FileIcon />
                            </span>
                            <span className={styles.attachmentName} title={att.fileName}>
                                {att.fileName}
                            </span>
                            <span className={styles.attachmentSize}>({formatAttachmentBytes(att.sizeBytes)})</span>
                        </div>
                        <div className={styles.attachmentActions}>
                            {isClean ? (
                                <>
                                    <button
                                        type="button"
                                        className={styles.iconBtn}
                                        onClick={() => handleView(idx, att)}
                                        disabled={busyIndex === idx}
                                        aria-label={`View ${att.fileName}`}
                                        title="View"
                                    >
                                        <EyeIcon />
                                    </button>
                                    <button
                                        type="button"
                                        className={styles.iconBtn}
                                        onClick={() => handleDownload(idx)}
                                        disabled={busyIndex === idx}
                                        aria-label={`Download ${att.fileName}`}
                                        title="Download"
                                    >
                                        <DownloadIcon />
                                    </button>
                                </>
                            ) : (
                                <span className={styles.scanStatusPill}>{att.scanStatus}</span>
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export const SupportAdminThread: React.FC<SupportAdminThreadProps> = ({
    messages,
    activities,
    canReplayAudit,
    replayingActivityId,
    onPresignAttachment,
    onReplayAudit,
    composer,
}) => {
    const [activeTab, setActiveTab] = useState<AdminThreadTab>('CONVERSATION');
    const [lightboxPreview, setLightboxPreview] = useState<{ url: string; fileName: string } | null>(null);
    const chatFeedRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!lightboxPreview) {
            return;
        }
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setLightboxPreview(null);
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [lightboxPreview]);

    useEffect(() => {
        if (activeTab === 'CONVERSATION' && chatFeedRef.current) {
            chatFeedRef.current.scrollTop = chatFeedRef.current.scrollHeight;
        }
    }, [messages.length, activeTab]);

    return (
        <section className={styles.workspaceCard} aria-label="Ticket workspace">
            <div className={styles.workspaceTabs} role="tablist" aria-label="Ticket detail views">
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'CONVERSATION'}
                    className={`${styles.workspaceTab} ${activeTab === 'CONVERSATION' ? styles.workspaceTabActive : ''}`}
                    onClick={() => setActiveTab('CONVERSATION')}
                >
                    <span>Conversation</span>
                    <span className={styles.tabCount}>{messages.length}</span>
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'TIMELINE'}
                    className={`${styles.workspaceTab} ${activeTab === 'TIMELINE' ? styles.workspaceTabActive : ''}`}
                    onClick={() => setActiveTab('TIMELINE')}
                >
                    <span>Activity Timeline</span>
                    <span className={styles.tabCount}>{activities.length}</span>
                </button>
            </div>

            {activeTab === 'CONVERSATION' ? (
                <>
                    <div ref={chatFeedRef} className={styles.chatFeed} role="log" aria-live="polite">
                        {messages.length === 0 ? (
                            <p className={styles.emptyText}>No messages posted yet.</p>
                        ) : (
                            messages.map((msg) => {
                                if (msg.senderType === 'SYSTEM') {
                                    return (
                                        <div key={msg.id} className={styles.systemPill}>
                                            <span>{msg.body}</span>
                                            <span className={styles.timestamp}>
                                                {formatSupportDateTime(msg.createdAt)}
                                            </span>
                                        </div>
                                    );
                                }

                                const isStaff = msg.senderType === 'ADMIN';
                                const isInternal = msg.visibility === 'INTERNAL_NOTE';
                                const displaySender =
                                    isStaff && !isInternal
                                        ? msg.senderDisplayAlias || ADMIN_SUPPORT_POLICY.STAFF_PUBLIC_ALIAS
                                        : isStaff
                                          ? 'Staff'
                                          : msg.senderDisplayAlias || 'Requester';

                                return (
                                    <div
                                        key={msg.id}
                                        className={`${styles.chatRow} ${isStaff ? styles.chatRowStaff : styles.chatRowUser}`}
                                    >
                                        <article
                                            className={`${styles.chatBubble} ${
                                                isInternal
                                                    ? styles.chatBubbleInternal
                                                    : isStaff
                                                      ? styles.chatBubbleStaff
                                                      : styles.chatBubbleUser
                                            }`}
                                        >
                                            <div className={styles.messageHeader}>
                                                <div className={styles.senderMeta}>
                                                    <span className={styles.senderLabel}>{displaySender}</span>
                                                    <span
                                                        className={`${styles.visibilityBadge} ${
                                                            isInternal ? styles.internalBadge : styles.publicBadge
                                                        }`}
                                                    >
                                                        {isInternal ? 'INTERNAL NOTE' : 'PUBLIC'}
                                                    </span>
                                                </div>
                                                <span className={styles.timestamp}>
                                                    {formatSupportDateTime(msg.createdAt)}
                                                </span>
                                            </div>
                                            <p className={styles.messageBody}>{msg.body}</p>
                                            {msg.attachments.length > 0 && (
                                                <AdminAttachmentGallery
                                                    messageId={msg.id}
                                                    attachments={msg.attachments}
                                                    onPresignAttachment={onPresignAttachment}
                                                    onOpenLightbox={setLightboxPreview}
                                                />
                                            )}
                                        </article>
                                    </div>
                                );
                            })
                        )}
                    </div>
                    {composer && <div className={styles.composerDock}>{composer}</div>}
                </>
            ) : (
                <div className={styles.timelinePanel} aria-label="Ticket activity log">
                    {activities.length === 0 ? (
                        <p className={styles.emptyText}>No activity recorded yet.</p>
                    ) : (
                        <div className={styles.activityList}>
                            {activities.map((act) => (
                                <div key={act.id} className={styles.activityItem}>
                                    <div className={styles.activityContent}>
                                        <span className={styles.activityType}>{act.activityType}</span>
                                        {act.capacityOverridden && (
                                            <span className={styles.overrideBadge}>Capacity Overridden</span>
                                        )}
                                        <p className={styles.activitySummary}>{act.summary}</p>
                                    </div>
                                    <div className={styles.activityActions}>
                                        <span className={styles.timestamp}>{formatSupportDateTime(act.createdAt)}</span>
                                        {canReplayAudit && isAssignmentActivity(act.activityType) && (
                                            <button
                                                type="button"
                                                className={styles.replayBtn}
                                                disabled={replayingActivityId === act.id}
                                                onClick={() => onReplayAudit(act.id)}
                                            >
                                                {replayingActivityId === act.id ? 'Replaying...' : 'Replay Audit'}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {lightboxPreview && (
                <div
                    className={styles.lightboxBackdrop}
                    role="dialog"
                    aria-modal="true"
                    aria-label={lightboxPreview.fileName}
                    onClick={() => setLightboxPreview(null)}
                >
                    <div className={styles.lightboxPanel} onClick={(e) => e.stopPropagation()}>
                        <div className={styles.lightboxHeader}>
                            <span className={styles.lightboxTitle}>{lightboxPreview.fileName}</span>
                            <div className={styles.lightboxActions}>
                                <a
                                    href={lightboxPreview.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={styles.lightboxIconBtn}
                                    aria-label={`Download ${lightboxPreview.fileName}`}
                                    title="Download"
                                >
                                    <DownloadIcon />
                                </a>
                                <button
                                    type="button"
                                    className={styles.lightboxIconBtn}
                                    onClick={() => setLightboxPreview(null)}
                                    aria-label="Close image preview"
                                >
                                    &times;
                                </button>
                            </div>
                        </div>
                        <img src={lightboxPreview.url} alt={lightboxPreview.fileName} className={styles.lightboxImg} />
                    </div>
                </div>
            )}
        </section>
    );
};
