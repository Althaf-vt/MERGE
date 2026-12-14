import { useEffect } from 'react';
import { CloseIcon } from './chat-icons.component';
import styles from './chat-image-lightbox-modal.module.css';

export interface ChatImageLightboxModalProps {
    isOpen: boolean;
    imageUrl: string | null;
    caption?: string | null;
    onClose: () => void;
}

export const ChatImageLightboxModal = ({ isOpen, imageUrl, caption, onClose }: ChatImageLightboxModalProps) => {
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

    if (!isOpen || !imageUrl) {
        return null;
    }

    const trimmedCaption = caption?.trim();

    return (
        <div className={styles.backdrop} role="dialog" aria-modal="true" aria-label="Image preview" onClick={onClose}>
            <button type="button" className={styles.closeButton} onClick={onClose} aria-label="Close image preview">
                <CloseIcon size={20} />
            </button>

            <div className={styles.stage} onClick={(event) => event.stopPropagation()}>
                <img src={imageUrl} alt={trimmedCaption || 'Chat attachment'} className={styles.mediaImage} />
                {trimmedCaption && <p className={styles.caption}>{trimmedCaption}</p>}
            </div>
        </div>
    );
};
