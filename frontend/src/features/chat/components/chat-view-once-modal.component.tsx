import { useEffect } from 'react';
import { LoadingState } from '../../../shared/components/ui/loader/loading-state.component';
import type { ChatMediaPresignResponseDto } from '../types/chat.types';
import { CloseIcon, ViewOnceIcon } from './chat-icons.component';
import styles from './chat-view-once-modal.module.css';

export interface ChatViewOnceModalProps {
    isOpen: boolean;
    media: ChatMediaPresignResponseDto | null;
    isLoading: boolean;
    errorMessage: string | null;
    onClose: () => void;
}

export const ChatViewOnceModal = ({ isOpen, media, isLoading, errorMessage, onClose }: ChatViewOnceModalProps) => {
    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) {
        return null;
    }

    return (
        <div className={styles.backdrop} role="dialog" aria-modal="true" aria-label="View-once photo" onClick={onClose}>
            <div className={styles.modalCard} onClick={(event) => event.stopPropagation()}>
                <div className={styles.modalHeader}>
                    <div className={styles.modalTitleGroup}>
                        <span className={styles.viewOnceBadge}>
                            <ViewOnceIcon size={16} />
                        </span>
                        <span className={styles.modalTitle}>View-Once Photo</span>
                    </div>
                    <button
                        type="button"
                        className={styles.closeButton}
                        onClick={onClose}
                        aria-label="Close view-once photo"
                    >
                        <CloseIcon size={18} />
                    </button>
                </div>

                <div className={styles.modalBody}>
                    {isLoading ? (
                        <LoadingState variant="panel" label="Opening view-once photo..." tone="brand" minHeight={200} />
                    ) : errorMessage ? (
                        <p className={styles.errorText} role="alert">
                            {errorMessage}
                        </p>
                    ) : media?.mediaUrl ? (
                        <>
                            <img src={media.mediaUrl} alt="View-once attachment" className={styles.mediaImage} />
                            <p className={styles.noticeText}>View once · Disappears after closing</p>
                        </>
                    ) : (
                        <p className={styles.statusText}>This view-once photo is no longer available.</p>
                    )}
                </div>
            </div>
        </div>
    );
};
