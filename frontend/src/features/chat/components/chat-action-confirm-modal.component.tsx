import { useEffect, useId } from 'react';
import type { ComponentType } from 'react';
import {
    BellIcon,
    BellOffIcon,
    EyeIcon,
    EyeOffIcon,
    ShieldBanIcon,
    ShieldCheckIcon,
    type IconProps,
} from './chat-icons.component';
import styles from './chat-action-confirm-modal.module.css';

export type ChatConfirmActionType = 'mute' | 'unmute' | 'hide' | 'unhide' | 'block' | 'unblock';

export interface ChatActionConfirmModalProps {
    isOpen: boolean;
    action: ChatConfirmActionType | null;
    partnerName: string;
    isSubmitting?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

interface ConfirmActionConfig {
    getTitle: (name: string) => string;
    getDescription: (name: string) => string;
    confirmLabel: string;
    pendingLabel: string;
    tone: 'primary' | 'danger';
    Icon: ComponentType<IconProps>;
}

const ACTION_CONFIG: Record<ChatConfirmActionType, ConfirmActionConfig> = {
    mute: {
        getTitle: () => 'Mute notifications?',
        getDescription: (name) => `You will still receive messages from ${name}, without notification alerts.`,
        confirmLabel: 'Mute',
        pendingLabel: 'Muting...',
        tone: 'primary',
        Icon: BellOffIcon,
    },
    unmute: {
        getTitle: () => 'Unmute notifications?',
        getDescription: (name) => `You will resume receiving notification alerts from ${name}.`,
        confirmLabel: 'Unmute',
        pendingLabel: 'Unmuting...',
        tone: 'primary',
        Icon: BellIcon,
    },
    hide: {
        getTitle: () => 'Hide conversation?',
        getDescription: () => 'This chat will move to your Hidden tab. You can unhide it anytime.',
        confirmLabel: 'Hide',
        pendingLabel: 'Hiding...',
        tone: 'primary',
        Icon: EyeOffIcon,
    },
    unhide: {
        getTitle: () => 'Unhide conversation?',
        getDescription: () => 'This chat will move back to your Active inbox.',
        confirmLabel: 'Unhide',
        pendingLabel: 'Unhiding...',
        tone: 'primary',
        Icon: EyeIcon,
    },
    block: {
        getTitle: (name) => `Block ${name}?`,
        getDescription: () => 'They will no longer be able to message or call you, and this chat will be hidden.',
        confirmLabel: 'Block',
        pendingLabel: 'Blocking...',
        tone: 'danger',
        Icon: ShieldBanIcon,
    },
    unblock: {
        getTitle: (name) => `Unblock ${name}?`,
        getDescription: () => 'They will be able to message and interact with you again.',
        confirmLabel: 'Unblock',
        pendingLabel: 'Unblocking...',
        tone: 'primary',
        Icon: ShieldCheckIcon,
    },
};

export const ChatActionConfirmModal = ({
    isOpen,
    action,
    partnerName,
    isSubmitting = false,
    onConfirm,
    onCancel,
}: ChatActionConfirmModalProps) => {
    const titleId = useId();
    const descriptionId = useId();

    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !isSubmitting) {
                onCancel();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, isSubmitting, onCancel]);

    if (!isOpen || !action) {
        return null;
    }

    const config = ACTION_CONFIG[action];
    const { Icon, tone } = config;

    return (
        <div
            className={styles.backdrop}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            onClick={() => {
                if (!isSubmitting) onCancel();
            }}
        >
            <div className={styles.modalCard} onClick={(event) => event.stopPropagation()}>
                <div className={`${styles.iconBadge} ${tone === 'danger' ? styles.dangerBadge : styles.primaryBadge}`}>
                    <Icon size={22} />
                </div>

                <h3 id={titleId} className={styles.title}>
                    {config.getTitle(partnerName)}
                </h3>

                <p id={descriptionId} className={styles.description}>
                    {config.getDescription(partnerName)}
                </p>

                <div className={styles.actions}>
                    <button type="button" className={styles.cancelButton} disabled={isSubmitting} onClick={onCancel}>
                        Cancel
                    </button>

                    <button
                        type="button"
                        className={`${styles.confirmButton} ${tone === 'danger' ? styles.dangerButton : styles.primaryButton}`}
                        disabled={isSubmitting}
                        onClick={onConfirm}
                    >
                        {isSubmitting ? config.pendingLabel : config.confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
};
