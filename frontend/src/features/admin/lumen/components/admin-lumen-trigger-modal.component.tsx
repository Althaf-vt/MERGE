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
    onTriggeredSuccess?: (result: AdminTriggerLumenResponseDto, targetUserId: string) => void;
}

export const AdminLumenTriggerModal: React.FC<AdminLumenTriggerModalProps> = ({
    isOpen,
    onClose,
    onTriggeredSuccess,
}) => {
    const [userId, setUserId] = useState('');
    const [lastResult, setLastResult] = useState<AdminTriggerLumenResponseDto | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [triggerUser, { isLoading }] = useTriggerAdminLumenForUserMutation();

    const handleClose = () => {
        setUserId('');
        setLastResult(null);
        setErrorMsg(null);
        onClose();
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg(null);
        setLastResult(null);

        const trimmed = userId.trim();
        if (!trimmed) {
            setErrorMsg('Please enter a valid User ID.');
            return;
        }
        try {
            const res = await triggerUser(trimmed).unwrap();
            const outcome = res.data ?? null;
            if (outcome?.triggered) {
                toast.notify(
                    `Lumen recommendation generated${outcome.recommendationId ? ` (${outcome.recommendationId})` : ''}.`,
                    'success',
                );
                onTriggeredSuccess?.(outcome, trimmed);
                handleClose();
                return;
            }
            setLastResult(outcome);
        } catch (err: unknown) {
            setErrorMsg(getErrorMessage(err));
        }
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

                {errorMsg && <div className={styles.errorBox}>{errorMsg}</div>}

                {lastResult && !lastResult.triggered && (
                    <div className={styles.errorBox}>
                        Not triggered: <strong>{lastResult.reason}</strong>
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
