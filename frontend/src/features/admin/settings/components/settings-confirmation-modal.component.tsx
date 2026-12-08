import React from 'react';
import { AdminModal } from '../../../../shared/admin/components/admin-modal.component';

export interface SettingsConfirmationModalProps {
    isOpen: boolean;
    title: string;
    subtitle?: string;
    warningMessage: string;
    impactBullets?: string[];
    confirmLabel?: string;
    isConfirming?: boolean;
    variant?: 'danger' | 'warning';
    onConfirm: () => void;
    onCancel: () => void;
}

export const SettingsConfirmationModal: React.FC<SettingsConfirmationModalProps> = ({
    isOpen,
    title,
    subtitle = 'HIGH-IMPACT PLATFORM CONFIGURATION CHANGE',
    warningMessage,
    impactBullets = [],
    confirmLabel = 'Confirm & Save',
    isConfirming = false,
    variant = 'danger',
    onConfirm,
    onCancel,
}) => {
    const isDanger = variant === 'danger';
    const accentBg = isDanger ? 'var(--admin-danger-bg)' : 'var(--badge-suspend-bg)';
    const accentBorder = isDanger ? 'var(--admin-danger-border)' : 'rgba(234, 88, 12, 0.35)';
    const accentText = isDanger ? 'var(--admin-danger-text)' : 'var(--badge-suspend-text)';

    return (
        <AdminModal
            isOpen={isOpen}
            onClose={isConfirming ? () => {} : onCancel}
            title={title}
            subtitle={subtitle}
            size="sm"
        >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', paddingTop: '4px' }}>
                <div
                    style={{
                        backgroundColor: accentBg,
                        border: `1px solid ${accentBorder}`,
                        color: accentText,
                        borderRadius: '6px',
                        padding: '12px 14px',
                        fontSize: '13px',
                        lineHeight: 1.5,
                    }}
                >
                    {warningMessage}
                </div>

                {impactBullets.length > 0 && (
                    <ul
                        style={{
                            margin: 0,
                            paddingLeft: '18px',
                            color: 'var(--admin-text-secondary)',
                            fontSize: '12px',
                            lineHeight: 1.6,
                        }}
                    >
                        {impactBullets.map((item) => (
                            <li key={item}>{item}</li>
                        ))}
                    </ul>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '8px' }}>
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={isConfirming}
                        style={{
                            padding: '8px 16px',
                            borderRadius: '4px',
                            border: '1px solid var(--admin-border)',
                            background: 'transparent',
                            color: 'var(--admin-text-secondary)',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: isConfirming ? 'not-allowed' : 'pointer',
                        }}
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={isConfirming}
                        style={{
                            padding: '8px 16px',
                            borderRadius: '4px',
                            border: `1px solid ${accentBorder}`,
                            background: accentBg,
                            color: accentText,
                            fontSize: '12px',
                            fontWeight: 700,
                            cursor: isConfirming ? 'not-allowed' : 'pointer',
                        }}
                    >
                        {isConfirming ? 'Applying...' : confirmLabel}
                    </button>
                </div>
            </div>
        </AdminModal>
    );
};
