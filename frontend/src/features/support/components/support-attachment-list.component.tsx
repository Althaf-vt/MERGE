import { useEffect, useRef, useState } from 'react';
import { SUPPORT_ATTACHMENT_SCAN_STATUS_LABELS } from '../constants/support.constants';
import type { SupportAttachmentResponseDto } from '../types/support.types';
import styles from './support-attachment-list.module.css';

export interface SupportAttachmentListProps {
    messageId: string;
    attachments: SupportAttachmentResponseDto[];
    onResolveAttachmentUrl: (messageId: string, attachmentIndex: number) => Promise<string | null>;
}

const isImageMimeType = (mimeType: string): boolean => mimeType.startsWith('image/');

const formatBytes = (bytes: number): string => {
    if (bytes < 1024) {
        return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
        return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const EyeIcon = () => (
    <svg
        width="15"
        height="15"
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
        width="15"
        height="15"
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
        width="16"
        height="16"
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

export const SupportAttachmentList = ({
    messageId,
    attachments,
    onResolveAttachmentUrl,
}: SupportAttachmentListProps) => {
    const [resolvedUrls, setResolvedUrls] = useState<Record<number, string>>({});
    const [busyIndex, setBusyIndex] = useState<number | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);
    const [previewModal, setPreviewModal] = useState<{ url: string; fileName: string } | null>(null);
    const resolveUrlRef = useRef(onResolveAttachmentUrl);

    useEffect(() => {
        resolveUrlRef.current = onResolveAttachmentUrl;
    }, [onResolveAttachmentUrl]);

    useEffect(() => {
        let cancelled = false;
        const cleanImages = attachments
            .map((attachment, index) => ({ attachment, index }))
            .filter(({ attachment }) => attachment.scanStatus === 'CLEAN' && isImageMimeType(attachment.mimeType));

        if (cleanImages.length === 0) {
            return;
        }

        void Promise.all(
            cleanImages.map(async ({ index }) => {
                try {
                    const url = await resolveUrlRef.current(messageId, index);
                    if (!cancelled && url) {
                        setResolvedUrls((prev) => (prev[index] ? prev : { ...prev, [index]: url }));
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

    useEffect(() => {
        if (!previewModal) {
            return;
        }
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setPreviewModal(null);
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [previewModal]);

    if (attachments.length === 0) {
        return null;
    }

    const resolveUrlForIndex = async (index: number): Promise<string | null> => {
        const cached = resolvedUrls[index];
        if (cached) {
            return cached;
        }
        const url = await onResolveAttachmentUrl(messageId, index);
        if (url) {
            setResolvedUrls((prev) => ({ ...prev, [index]: url }));
        }
        return url;
    };

    const handleView = async (index: number, attachment: SupportAttachmentResponseDto) => {
        setActionError(null);
        setBusyIndex(index);
        try {
            const url = await resolveUrlForIndex(index);
            if (!url) return;
            if (isImageMimeType(attachment.mimeType)) {
                setPreviewModal({ url, fileName: attachment.fileName });
            } else {
                window.open(url, '_blank', 'noopener,noreferrer');
            }
        } catch (err: unknown) {
            setActionError(err instanceof Error ? err.message : 'Unable to open attachment.');
        } finally {
            setBusyIndex(null);
        }
    };

    const handleDownload = async (index: number) => {
        setActionError(null);
        setBusyIndex(index);
        try {
            const url = await resolveUrlForIndex(index);
            if (url) {
                window.open(url, '_blank', 'noopener,noreferrer');
            }
        } catch (err: unknown) {
            setActionError(err instanceof Error ? err.message : 'Unable to download attachment.');
        } finally {
            setBusyIndex(null);
        }
    };

    return (
        <div>
            <ul className={styles.attachmentList}>
                {attachments.map((attachment, index) => {
                    const isClean = attachment.scanStatus === 'CLEAN';
                    const isImage = isImageMimeType(attachment.mimeType);
                    const previewUrl = resolvedUrls[index];

                    if (isClean && isImage && previewUrl) {
                        return (
                            <li key={`${messageId}-${index}-${attachment.fileName}`} className={styles.imageCard}>
                                <button
                                    type="button"
                                    className={styles.imagePreviewTrigger}
                                    onClick={() => setPreviewModal({ url: previewUrl, fileName: attachment.fileName })}
                                    aria-label={`View ${attachment.fileName}`}
                                    title="View full image"
                                >
                                    <img
                                        src={previewUrl}
                                        alt={attachment.fileName}
                                        className={styles.previewImg}
                                        loading="lazy"
                                    />
                                </button>
                                <div className={styles.imageOverlayBar}>
                                    <span className={styles.imageCaption} title={attachment.fileName}>
                                        {attachment.fileName}
                                    </span>
                                    <button
                                        type="button"
                                        className={styles.overlayIconBtn}
                                        onClick={() => handleDownload(index)}
                                        disabled={busyIndex === index}
                                        aria-label={`Download ${attachment.fileName}`}
                                        title="Download"
                                    >
                                        <DownloadIcon />
                                    </button>
                                </div>
                            </li>
                        );
                    }

                    return (
                        <li key={`${messageId}-${index}-${attachment.fileName}`} className={styles.attachmentItem}>
                            <div className={styles.fileMeta}>
                                <span className={styles.fileIconWrap}>
                                    <FileIcon />
                                </span>
                                <span className={styles.fileName} title={attachment.fileName}>
                                    {attachment.fileName}
                                </span>
                                <span className={styles.fileSize}>({formatBytes(attachment.sizeBytes)})</span>
                            </div>

                            <div className={styles.actionSlot}>
                                {isClean ? (
                                    <>
                                        <button
                                            type="button"
                                            className={styles.iconBtn}
                                            onClick={() => handleView(index, attachment)}
                                            disabled={busyIndex === index}
                                            aria-label={`View ${attachment.fileName}`}
                                            title="View"
                                        >
                                            <EyeIcon />
                                        </button>
                                        <button
                                            type="button"
                                            className={styles.iconBtn}
                                            onClick={() => handleDownload(index)}
                                            disabled={busyIndex === index}
                                            aria-label={`Download ${attachment.fileName}`}
                                            title="Download"
                                        >
                                            <DownloadIcon />
                                        </button>
                                    </>
                                ) : (
                                    <span
                                        className={`${styles.scanBadge} ${
                                            attachment.scanStatus === 'QUARANTINED'
                                                ? styles.scanQuarantined
                                                : styles.scanPending
                                        }`}
                                    >
                                        {SUPPORT_ATTACHMENT_SCAN_STATUS_LABELS[attachment.scanStatus]}
                                    </span>
                                )}
                            </div>
                        </li>
                    );
                })}
            </ul>

            {actionError && (
                <p className={styles.errorText} role="alert">
                    {actionError}
                </p>
            )}

            {previewModal && (
                <div
                    className={styles.lightboxBackdrop}
                    role="dialog"
                    aria-modal="true"
                    aria-label={previewModal.fileName}
                    onClick={() => setPreviewModal(null)}
                >
                    <div className={styles.lightboxPanel} onClick={(e) => e.stopPropagation()}>
                        <div className={styles.lightboxHeader}>
                            <span className={styles.lightboxTitle}>{previewModal.fileName}</span>
                            <div className={styles.lightboxActions}>
                                <a
                                    href={previewModal.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={styles.lightboxIconBtn}
                                    aria-label={`Download ${previewModal.fileName}`}
                                    title="Download"
                                >
                                    <DownloadIcon />
                                </a>
                                <button
                                    type="button"
                                    className={styles.lightboxIconBtn}
                                    onClick={() => setPreviewModal(null)}
                                    aria-label="Close image preview"
                                >
                                    &times;
                                </button>
                            </div>
                        </div>
                        <img src={previewModal.url} alt={previewModal.fileName} className={styles.lightboxImg} />
                    </div>
                </div>
            )}
        </div>
    );
};
