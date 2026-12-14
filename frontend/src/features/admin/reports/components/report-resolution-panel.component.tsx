import React, { useState } from 'react';
import type { FormEvent } from 'react';
import { REPORT_REASON_LABELS } from '../../../reports/constants/report.constants';
import type { ReportResolutionDecision, ReportSanctionAction } from '../../../reports/types/report.types';
import {
    ADMIN_REPORT_POLICY,
    REPORT_CLAIM_STATUS_LABELS,
    REPORT_STATUS_LABELS,
    RESOLUTION_DECISION_LABELS,
    SANCTION_ACTION_LABELS,
} from '../constants/admin-reports.constants';
import type { AdminReportDetailResponseDto, ResolveReportPayload, SuspensionUnit } from '../types/admin-reports.types';
import styles from './report-detail-panels.module.css';

interface ReportResolutionPanelProps {
    detail: AdminReportDetailResponseDto;
    currentAdminId: string;
    isSuperAdmin: boolean;
    canManage: boolean;
    isMutating: boolean;
    onClaim: () => Promise<void>;
    onRelease: () => Promise<void>;
    onTakeover: () => Promise<void>;
    onResolve: (payload: ResolveReportPayload) => Promise<void>;
}

export const ReportResolutionPanel: React.FC<ReportResolutionPanelProps> = ({
    detail,
    currentAdminId,
    isSuperAdmin,
    canManage,
    isMutating,
    onClaim,
    onRelease,
    onTakeover,
    onResolve,
}) => {
    const { report, otherOpenReports } = detail;

    const [decision, setDecision] = useState<ReportResolutionDecision>('SANCTION');
    const [actionTaken, setActionTaken] = useState<ReportSanctionAction>('WARN');
    const [suspensionDuration, setSuspensionDuration] = useState<number>(
        ADMIN_REPORT_POLICY.DEFAULT_SUSPENSION_DURATION,
    );
    const [suspensionUnit, setSuspensionUnit] = useState<SuspensionUnit>(ADMIN_REPORT_POLICY.DEFAULT_SUSPENSION_UNIT);
    const [moderationNote, setModerationNote] = useState('');
    const [selectedSiblingIds, setSelectedSiblingIds] = useState<string[]>([]);
    const [validationError, setValidationError] = useState<string | null>(null);

    const isResolved = report.status !== 'PENDING';
    const isUnclaimed = report.claimDetails.status === 'UNCLAIMED';
    const isClaimedByMe =
        report.claimDetails.status === 'CLAIMED' && report.claimDetails.claimedByAdminId === currentAdminId;
    const isClaimedByOther = report.claimDetails.status === 'CLAIMED' && !isClaimedByMe;

    const noteRequired = decision !== 'DISMISS_NO_VIOLATION';

    const toggleSiblingId = (siblingId: string) => {
        setSelectedSiblingIds((prev) =>
            prev.includes(siblingId) ? prev.filter((id) => id !== siblingId) : [...prev, siblingId],
        );
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setValidationError(null);

        const trimmedNote = moderationNote.trim();
        if (noteRequired && !trimmedNote) {
            setValidationError('A moderation note is required for sanctions and false/abusive dismissals.');
            return;
        }

        if (
            decision === 'SANCTION' &&
            actionTaken === 'SUSPEND' &&
            (!Number.isInteger(suspensionDuration) || suspensionDuration < ADMIN_REPORT_POLICY.MIN_SUSPENSION_DURATION)
        ) {
            setValidationError('Suspension duration must be at least 1.');
            return;
        }

        const payload: ResolveReportPayload = {
            decision,
            moderationNote: trimmedNote || undefined,
        };

        if (decision === 'SANCTION') {
            payload.actionTaken = actionTaken;
            if (actionTaken === 'SUSPEND') {
                payload.suspensionDuration = suspensionDuration;
                payload.suspensionUnit = suspensionUnit;
            }
            if (selectedSiblingIds.length > 0) {
                payload.relatedReportIdsToClose = selectedSiblingIds;
            }
        }

        await onResolve(payload);
    };

    return (
        <aside className={styles.panelCard} aria-label="Claim and adjudication panel">
            <div className={styles.panelHeader}>
                <h2 className={styles.panelTitle}>Claim &amp; Adjudication</h2>
                <span className={styles.badge}>{REPORT_STATUS_LABELS[report.status]}</span>
            </div>

            {isResolved ? (
                <div className={styles.subCard}>
                    <span className={styles.subCardTitle}>Resolution Record</span>
                    <div className={styles.metaText}>Status: {REPORT_STATUS_LABELS[report.status]}</div>
                    {report.resolution?.actionTaken && (
                        <div className={styles.metaText}>
                            Sanction: {SANCTION_ACTION_LABELS[report.resolution.actionTaken]}
                        </div>
                    )}
                    {report.resolution?.moderationNote && (
                        <div className={styles.descriptionBox}>{report.resolution.moderationNote}</div>
                    )}
                    {report.resolution?.parentResolutionReportId && (
                        <div className={styles.metaText}>
                            Bulk-closed via report {report.resolution.parentResolutionReportId}
                        </div>
                    )}
                </div>
            ) : (
                <>
                    <div className={styles.claimBanner}>
                        <div>
                            <div className={styles.metaText}>
                                Claim Status: <strong>{REPORT_CLAIM_STATUS_LABELS[report.claimDetails.status]}</strong>
                            </div>
                            {report.claimDetails.claimedByAdminId && (
                                <div className={styles.metaText}>
                                    Owner: {isClaimedByMe ? 'You' : report.claimDetails.claimedByAdminId}
                                </div>
                            )}
                        </div>

                        {canManage && isUnclaimed && (
                            <button
                                type="button"
                                className={styles.primaryBtn}
                                onClick={() => void onClaim()}
                                disabled={isMutating}
                            >
                                Claim Report
                            </button>
                        )}

                        {canManage && isClaimedByMe && (
                            <button
                                type="button"
                                className={styles.secondaryBtn}
                                onClick={() => void onRelease()}
                                disabled={isMutating}
                            >
                                Release Claim
                            </button>
                        )}

                        {canManage && isClaimedByOther && isSuperAdmin && (
                            <button
                                type="button"
                                className={styles.dangerBtn}
                                onClick={() => void onTakeover()}
                                disabled={isMutating}
                            >
                                Take Over Claim
                            </button>
                        )}
                    </div>

                    {!canManage && (
                        <div className={styles.metaText}>
                            Read-only mode: `REPORTS_MANAGE` permission is required to claim or resolve reports.
                        </div>
                    )}

                    {canManage && isClaimedByOther && (
                        <div className={styles.metaText}>
                            This report is currently claimed by another moderator.
                            {isSuperAdmin
                                ? ' Use Take Over Claim above before taking action.'
                                : ' Wait for release or ask a Super Admin to take over.'}
                        </div>
                    )}

                    {canManage && isClaimedByMe && (
                        <form onSubmit={(e) => void handleSubmit(e)} className={styles.radioStack}>
                            {validationError && (
                                <div className={styles.errorBanner} role="alert">
                                    {validationError}
                                </div>
                            )}

                            <div className={styles.formGroup}>
                                <span className={styles.label}>Resolution Decision</span>
                                <div className={styles.radioStack}>
                                    {(Object.keys(RESOLUTION_DECISION_LABELS) as ReportResolutionDecision[]).map(
                                        (key) => (
                                            <label key={key} className={styles.radioOption}>
                                                <input
                                                    type="radio"
                                                    name="resolutionDecision"
                                                    value={key}
                                                    checked={decision === key}
                                                    onChange={() => setDecision(key)}
                                                    disabled={isMutating}
                                                />
                                                <span>{RESOLUTION_DECISION_LABELS[key]}</span>
                                            </label>
                                        ),
                                    )}
                                </div>
                            </div>

                            {decision === 'SANCTION' && (
                                <>
                                    <div className={styles.formGroup}>
                                        <span className={styles.label}>Sanction Action</span>
                                        <select
                                            className={styles.select}
                                            value={actionTaken}
                                            onChange={(e) => setActionTaken(e.target.value as ReportSanctionAction)}
                                            disabled={isMutating}
                                        >
                                            {(Object.keys(SANCTION_ACTION_LABELS) as ReportSanctionAction[]).map(
                                                (key) => (
                                                    <option key={key} value={key}>
                                                        {SANCTION_ACTION_LABELS[key]}
                                                    </option>
                                                ),
                                            )}
                                        </select>
                                    </div>

                                    {actionTaken === 'SUSPEND' && (
                                        <div className={styles.formGroup}>
                                            <span className={styles.label}>Suspension Duration</span>
                                            <div className={styles.inlineRow}>
                                                <input
                                                    type="number"
                                                    min={ADMIN_REPORT_POLICY.MIN_SUSPENSION_DURATION}
                                                    className={styles.input}
                                                    value={suspensionDuration}
                                                    onChange={(e) => setSuspensionDuration(Number(e.target.value))}
                                                    disabled={isMutating}
                                                />
                                                <select
                                                    className={styles.select}
                                                    value={suspensionUnit}
                                                    onChange={(e) =>
                                                        setSuspensionUnit(e.target.value as SuspensionUnit)
                                                    }
                                                    disabled={isMutating}
                                                >
                                                    <option value="DAYS">Days</option>
                                                    <option value="HOURS">Hours</option>
                                                </select>
                                            </div>
                                        </div>
                                    )}

                                    {otherOpenReports.length > 0 && (
                                        <div className={styles.formGroup}>
                                            <span className={styles.label}>
                                                Bulk-Close Related Open Reports (Unclaimed Only)
                                            </span>
                                            <div className={styles.radioStack}>
                                                {otherOpenReports.map((sibling) => {
                                                    const isClaimedSibling =
                                                        sibling.claimDetails.status !== 'UNCLAIMED';
                                                    return (
                                                        <label
                                                            key={sibling.id}
                                                            className={`${styles.radioOption} ${isClaimedSibling ? styles.radioOptionDisabled : ''}`}
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                checked={selectedSiblingIds.includes(sibling.id)}
                                                                onChange={() => toggleSiblingId(sibling.id)}
                                                                disabled={isMutating || isClaimedSibling}
                                                            />
                                                            <span>
                                                                {sibling.reportCode} ·{' '}
                                                                {REPORT_REASON_LABELS[sibling.reason]}
                                                                {isClaimedSibling ? ' (Claimed — Read-only)' : ''}
                                                            </span>
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}

                            <div className={styles.formGroup}>
                                <label htmlFor="admin-moderation-note" className={styles.label}>
                                    Moderation Note {noteRequired ? '(Required)' : '(Optional)'}
                                </label>
                                <textarea
                                    id="admin-moderation-note"
                                    className={styles.textarea}
                                    maxLength={ADMIN_REPORT_POLICY.MODERATION_NOTE_MAX_LENGTH}
                                    value={moderationNote}
                                    onChange={(e) => setModerationNote(e.target.value)}
                                    placeholder="Document rationale and evidence reviewed..."
                                    disabled={isMutating}
                                />
                            </div>

                            <button
                                type="submit"
                                className={decision === 'SANCTION' ? styles.dangerBtn : styles.primaryBtn}
                                disabled={isMutating}
                            >
                                {isMutating
                                    ? 'Submitting...'
                                    : decision === 'SANCTION'
                                      ? 'Confirm Sanction'
                                      : 'Confirm Dismissal'}
                            </button>
                        </form>
                    )}
                </>
            )}
        </aside>
    );
};
