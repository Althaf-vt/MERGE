import React, { useState } from 'react';
import { ADMIN_PERMISSIONS, ADMIN_ROLES } from '../../../../shared/admin/constants/admin-rbac.constants';
import { getErrorMessage } from '../../../../shared/utils/error.util';
import { useToggleOwnSupportAvailabilityMutation } from '../api/admin-account.api';
import type { AdminAccountProfileDto } from '../types/admin-account.types';
import styles from './admin-account-cards.module.css';

export interface SupportDutyCardProps {
    profile: AdminAccountProfileDto;
}

export const SupportDutyCard: React.FC<SupportDutyCardProps> = ({ profile }) => {
    const [toggleAvailability, { isLoading }] = useToggleOwnSupportAvailabilityMutation();
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    const isSuperAdmin = profile.role === ADMIN_ROLES.SUPER_ADMIN;
    const canManageSupportDuty =
        isSuperAdmin ||
        (profile.permissions.includes(ADMIN_PERMISSIONS.SUPPORT_VIEW) &&
            profile.permissions.includes(ADMIN_PERMISSIONS.SUPPORT_MANAGE));

    if (!canManageSupportDuty) return null;

    const handleToggle = async () => {
        setErrorMsg(null);
        try {
            await toggleAvailability({ isAvailable: !profile.isAvailableForSupport }).unwrap();
        } catch (err: unknown) {
            setErrorMsg(getErrorMessage(err, 'Failed to update support duty status.'));
        }
    };

    return (
        <section className={styles.card}>
            <div className={styles.cardHeader}>
                <div>
                    <h2 className={styles.cardTitle}>Support Duty Availability</h2>
                    <p className={styles.cardSubtitle}>
                        Control whether your account participates in Round-Robin support ticket assignment.
                    </p>
                </div>
                <span
                    className={`${styles.dutyStatusPill} ${
                        profile.isAvailableForSupport ? styles.dutyOnPill : styles.dutyOffPill
                    }`}
                >
                    {profile.isAvailableForSupport ? 'On Duty · Accepting Tickets' : 'Off Duty · Paused'}
                </span>
            </div>

            {errorMsg && <div className={styles.errorBanner}>{errorMsg}</div>}

            <div className={styles.dutyRow}>
                <div className={styles.toggleMeta}>
                    <span className={styles.toggleTitle}>
                        {profile.isAvailableForSupport
                            ? 'Available for Support Queue Assignment'
                            : 'Unavailable for New Support Tickets'}
                    </span>
                    <span className={styles.helperText}>
                        Toggle duty availability off before stepping away to prevent unassigned SLA delays.
                    </span>
                </div>

                <button
                    type="button"
                    className={profile.isAvailableForSupport ? styles.btnSecondary : styles.btnPrimary}
                    disabled={isLoading}
                    onClick={() => void handleToggle()}
                >
                    {isLoading ? 'Updating...' : profile.isAvailableForSupport ? 'Go Off Duty' : 'Go On Duty'}
                </button>
            </div>
        </section>
    );
};
