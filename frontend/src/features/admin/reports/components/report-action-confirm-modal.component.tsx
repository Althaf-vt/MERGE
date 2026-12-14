import React from 'react';
import { AdminModal } from '../../../../shared/admin/components/admin-modal.component';
import { RESOLUTION_DECISION_LABELS, SANCTION_ACTION_LABELS } from '../constants/admin-reports.constants';
import type { ResolveReportPayload } from '../types/admin-reports.types';
import styles from './report-detail-panels.module.css';

export type PendingReportConfirmAction =
    { type: 'CLAIM' } | { type: 'RELEASE' } | { type: 'TAKEOVER' } | { type: 'RESOLVE'; payload: ResolveReportPayload };

interface ReportActionConfirmModalProps {
    action: PendingReportConfirmAction | null;
    reportCode: string;
    reportedUserLabel: string;
    isSubmitting: boolean;
    onCancel: () => void;
    onConfirm: (action: PendingReportConfirmAction) => Promise<void>;
}

interface ModalCopy {
    title: string;
    description: string;
    confirmLabel: string;
    variant: 'submit' | 'warning' | 'danger';
}

const getModalCopy = (action: PendingReportConfirmAction, reportedUserLabel: string): ModalCopy => {
    switch (action.type) {
        case 'CLAIM':
            return {
                title: 'CONFIRM REPORT CLAIM',
                description: `Claim this report to lock investigation ownership to your moderator account.`,
                confirmLabel: 'CONFIRM CLAIM',
                variant: 'submit',
            };
        case 'RELEASE':
            return {
                title: 'CONFIRM RELEASE CLAIM',
                description: `Release this report back to the unclaimed moderation queue so another moderator can pick it up.`,
                confirmLabel: 'CONFIRM RELEASE',
                variant: 'warning',
            };
        case 'TAKEOVER':
            return {
                title: 'CONFIRM CLAIM TAKEOVER',
                description: `Take over active claim ownership from the current moderator. This action is audited.`,
                confirmLabel: 'CONFIRM TAKEOVER',
                variant: 'warning',
            };
        case 'RESOLVE': {
            const { payload } = action;
            if (payload.decision === 'SANCTION' && payload.actionTaken) {
                const actionLabel = SANCTION_ACTION_LABELS[payload.actionTaken];
                if (payload.actionTaken === 'BAN') {
                    return {
                        title: `CONFIRM PERMANENT BAN`,
                        description: `You are about to permanently BAN ${reportedUserLabel}. This revokes account access immediately.`,
                        confirmLabel: 'EXECUTE BAN',
                        variant: 'danger',
                    };
                }
                if (payload.actionTaken === 'SUSPEND') {
                    return {
                        title: `CONFIRM USER SUSPENSION`,
                        description: `You are about to SUSPEND ${reportedUserLabel} for ${payload.suspensionDuration} ${payload.suspensionUnit?.toLowerCase() ?? 'days'}.`,
                        confirmLabel: 'EXECUTE SUSPENSION',
                        variant: 'warning',
                    };
                }
                return {
                    title: `CONFIRM ${actionLabel.toUpperCase()}`,
                    description: `You are about to issue an official moderation warning to ${reportedUserLabel}.`,
                    confirmLabel: 'ISSUE WARNING',
                    variant: 'submit',
                };
            }
            if (payload.decision === 'DISMISS_FALSE_OR_ABUSIVE') {
                return {
                    title: 'CONFIRM FALSE / ABUSIVE DISMISSAL',
                    description: `Dismiss this report as false or abusive and increment the reporter's false-report trust counter.`,
                    confirmLabel: 'CONFIRM DISMISSAL',
                    variant: 'danger',
                };
            }
            return {
                title: `CONFIRM ${RESOLUTION_DECISION_LABELS[payload.decision].toUpperCase()}`,
                description: `Close this report with no policy violation recorded against ${reportedUserLabel}.`,
                confirmLabel: 'CONFIRM DISMISSAL',
                variant: 'submit',
            };
        }
    }
};

export const ReportActionConfirmModal: React.FC<ReportActionConfirmModalProps> = ({
    action,
    reportCode,
    reportedUserLabel,
    isSubmitting,
    onCancel,
    onConfirm,
}) => {
    if (!action) {
        return null;
    }

    const copy = getModalCopy(action, reportedUserLabel);
    const confirmClassName =
        copy.variant === 'danger'
            ? styles.btnDanger
            : copy.variant === 'warning'
              ? styles.btnWarning
              : styles.btnSubmit;

    return (
        <AdminModal
            isOpen={true}
            onClose={() => {
                if (!isSubmitting) {
                    onCancel();
                }
            }}
            title={copy.title}
            subtitle={`${reportCode} · TARGET: ${reportedUserLabel}`}
            showCloseButton={false}
            size="sm"
        >
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <p className={styles.metaText} style={{ margin: 0, fontSize: '12px' }}>
                    {copy.description}
                </p>

                {action.type === 'RESOLVE' && action.payload.moderationNote && (
                    <div className={styles.subCard}>
                        <span className={styles.label}>MODERATION NOTE</span>
                        <div className={styles.metaText}>{action.payload.moderationNote}</div>
                    </div>
                )}

                {action.type === 'RESOLVE' &&
                    action.payload.relatedReportIdsToClose &&
                    action.payload.relatedReportIdsToClose.length > 0 && (
                        <div className={styles.metaText}>
                            BULK-CLOSING {action.payload.relatedReportIdsToClose.length} RELATED UNCLAIMED REPORT(S).
                        </div>
                    )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px' }}>
                    <button type="button" className={styles.actionBtn} onClick={onCancel} disabled={isSubmitting}>
                        CANCEL
                    </button>
                    <button
                        type="button"
                        className={confirmClassName}
                        onClick={() => void onConfirm(action)}
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? 'EXECUTING...' : copy.confirmLabel}
                    </button>
                </div>
            </div>
        </AdminModal>
    );
};
