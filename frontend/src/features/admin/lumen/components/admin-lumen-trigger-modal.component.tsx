import React, { useState } from 'react';
import { AdminModal } from '../../../../shared/admin/components/admin-modal.component';
import { getErrorMessage } from '../../../../shared/utils/error.util';
import { toast } from '../../../../shared/utils/toast.util';
import { useTriggerAdminLumenForUserMutation } from '../api/admin-lumen.api';
import type { AdminTriggerLumenResponseDto } from '../types/admin-lumen.types';
import styles from './admin-lumen-analytics.module.css';

interface AdminLumenTriggerModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const AdminLumenTriggerModal: React.FC<AdminLumenTriggerModalProps> = ({ isOpen, onClose }) => {
    const [userId, setUserId] = useState('');
    const [lastResult, setLastResult] = useState<AdminTriggerLumenResponseDto | null>(null);
    const [triggerUser, { isLoading }] = useTriggerAdminLumenForUserMutation();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = userId.trim();
        if (!trimmed) {
            toast.notify('Please enter a valid User ID.', 'error');
            return;
        }
        try {
            const res = await triggerUser(trimmed).unwrap();
            const outcome = res.data ?? null;
            setLastResult(outcome);
            toast.notify(
                outcome?.triggered
                    ? 'Lumen recommendation generated for user.'
                    : `Skipped: ${outcome?.reason ?? 'Not eligible'}`,
                outcome?.triggered ? 'success' : 'info',
            );
        } catch (err: unknown) {
            toast.notify(getErrorMessage(err), 'error');
        }
    };

    const handleClose = () => {
        setUserId('');
        setLastResult(null);
        onClose();
    };

    return (
        <AdminModal
            isOpen={isOpen}
            onClose={handleClose}
            title="Manual Lumen Trigger"
            subtitle="Run on-demand Lumen recommendation generation for a specific user."
            size="md"
        >
            <form onSubmit={handleSubmit} className={styles.modalBody}>
                <label className={styles.fieldGroup}>
                    <span className={styles.fieldLabel}>Target User ID</span>
                    <input
                        type="text"
                        value={userId}
                        onChange={(e) => setUserId(e.target.value)}
                        placeholder="e.g. 67a1b2c3d4e5f60012345678"
                        disabled={isLoading}
                        className={styles.input}
                    />
                    <span className={styles.helperText}>
                        Executes eligibility, quota, and compatibility scoring immediately without waiting for the
                        hourly scheduler.
                    </span>
                </label>

                {lastResult && (
                    <div className={styles.eventRow}>
                        <span>
                            {lastResult.triggered ? 'Triggered' : 'Skipped'} ({lastResult.reason})
                        </span>
                        {lastResult.recommendationId && <strong>{lastResult.recommendationId}</strong>}
                    </div>
                )}

                <div className={styles.modalFooter}>
                    <button type="button" onClick={handleClose} disabled={isLoading} className={styles.btnSecondary}>
                        Close
                    </button>
                    <button type="submit" disabled={isLoading} className={styles.btnPrimary}>
                        {isLoading ? 'Running...' : 'Trigger Generation'}
                    </button>
                </div>
            </form>
        </AdminModal>
    );
};
