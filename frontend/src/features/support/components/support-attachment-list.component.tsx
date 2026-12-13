import { useState } from 'react';
import { SUPPORT_ATTACHMENT_SCAN_STATUS_LABELS } from '../constants/support.constants';
import type { SupportAttachmentResponseDto } from '../types/support.types';
import styles from './support-attachment-list.module.css';

export interface SupportAttachmentListProps {
    messageId: string;
    attachments: SupportAttachmentResponseDto[];
    onDownloadAttachment: (messageId: string, attachmentIndex: number) => Promise<void>;
}

const formatBytes = (bytes: number): string => {
    if (bytes < 1024) {
        return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
        return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const SupportAttachmentList = ({ messageId, attachments, onDownloadAttachment }: SupportAttachmentListProps) => {
    const [downloadingIndex, setDownloadingIndex] = useState<number | null>(null);
    const [downloadError, setDownloadError] = useState<string | null>(null);

    if (attachments.length === 0) {
        return null;
    }

    const handleDownload = async (index: number) => {
        setDownloadError(null);
        setDownloadingIndex(index);
        try {
            await onDownloadAttachment(messageId, index);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : 'Unable to generate download link. Please try again.';
            setDownloadError(message);
        } finally {
            setDownloadingIndex(null);
        }
    };

    return (
        <div>
            <ul className={styles.attachmentList}>
                {attachments.map((attachment, index) => (
                    <li key={`${messageId}-${index}-${attachment.fileName}`} className={styles.attachmentItem}>
                        <div className={styles.fileMeta}>
                            <span className={styles.fileName}>{attachment.fileName}</span>
                            <span className={styles.fileSize}>({formatBytes(attachment.sizeBytes)})</span>
                        </div>

                        <div className={styles.actionSlot}>
                            {attachment.scanStatus === 'CLEAN' ? (
                                <button
                                    type="button"
                                    className={styles.downloadBtn}
                                    onClick={() => handleDownload(index)}
                                    disabled={downloadingIndex === index}
                                >
                                    {downloadingIndex === index ? 'Preparing...' : 'Download'}
                                </button>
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
                ))}
            </ul>
            {downloadError && (
                <p className={styles.errorText} role="alert">
                    {downloadError}
                </p>
            )}
        </div>
    );
};
