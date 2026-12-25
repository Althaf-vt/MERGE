import type { ComponentType } from 'react';
import { ConfirmModal } from '../../../shared/components/ui/modal/confirm-modal.component';
import {
    BellIcon,
    BellOffIcon,
    EyeIcon,
    EyeOffIcon,
    ShieldBanIcon,
    ShieldCheckIcon,
    type IconProps,
} from './chat-icons.component';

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
    const config = action ? ACTION_CONFIG[action] : null;
    const Icon = config?.Icon;

    return (
        <ConfirmModal
            isOpen={Boolean(isOpen && config)}
            title={config ? config.getTitle(partnerName) : ''}
            description={config ? config.getDescription(partnerName) : ''}
            icon={Icon ? <Icon size={24} /> : undefined}
            tone={config?.tone ?? 'primary'}
            cancelLabel="Cancel"
            confirmLabel={config?.confirmLabel ?? 'Confirm'}
            loadingLabel={config?.pendingLabel ?? 'Processing...'}
            isConfirming={isSubmitting}
            onConfirm={onConfirm}
            onClose={onCancel}
        />
    );
};
