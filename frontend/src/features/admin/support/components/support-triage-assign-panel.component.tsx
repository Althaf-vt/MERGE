import React, { useState } from 'react';
import { SUPPORT_TOPIC_OPTIONS, TICKET_PRIORITY_LABELS } from '../constants/admin-support.constants';
import type {
    AdminSupportTicketDetailDto,
    SupportAgentWorkloadSummaryDto,
    SupportTopic,
    TicketPriority,
} from '../types/admin-support.types';
import { isTicketTerminal } from '../utils/admin-support.utils';
import styles from './support-detail-sidebar.module.css';

interface SupportTriageAssignPanelProps {
    ticket: AdminSupportTicketDetailDto;
    workload: SupportAgentWorkloadSummaryDto[];
    canTriage: boolean;
    canAssign: boolean;
    canReviewSafety: boolean;
    isTriaging: boolean;
    isAssigning: boolean;
    isReleasing: boolean;
    onConfirmTriage: (topic: SupportTopic, priority: TicketPriority) => Promise<void>;
    onAssignTicket: (assigneeId: string, capacityOverridden: boolean, reason?: string) => Promise<void>;
    onReleaseTicket: () => Promise<void>;
}

const isSafetyTopic = (topic: SupportTopic | ''): boolean => topic.startsWith('SAFETY_AND_APPEALS:');

export const SupportTriageAssignPanel: React.FC<SupportTriageAssignPanelProps> = ({
    ticket,
    workload,
    canTriage,
    canAssign,
    canReviewSafety,
    isTriaging,
    isAssigning,
    isReleasing,
    onConfirmTriage,
    onAssignTicket,
    onReleaseTicket,
}) => {
    const [topic, setTopic] = useState<SupportTopic | ''>(ticket.classification.topic ?? '');
    const [priority, setPriority] = useState<TicketPriority>(ticket.priority);
    const [assigneeId, setAssigneeId] = useState<string>(ticket.assignment.assignedTo ?? '');
    const [capacityOverridden, setCapacityOverridden] = useState<boolean>(false);
    const [reason, setReason] = useState<string>('');
    const [triageError, setTriageError] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const effectiveAssigneeId = assigneeId || ticket.assignment.assignedTo || workload[0]?.adminId || '';
    const terminal = isTicketTerminal(ticket.status);

    const handleTriageSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!topic) {
            setTriageError('Select a support topic before confirming triage.');
            return;
        }
        if (!canReviewSafety && (isSafetyTopic(topic) || priority === 'P0')) {
            setTriageError('Explicit support:safety_review permission is required for Safety topics or P0.');
            return;
        }
        setTriageError(null);
        await onConfirmTriage(topic, priority);
    };

    const handleAssignSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!effectiveAssigneeId) {
            setError('Select an admin agent to assign.');
            return;
        }
        if (capacityOverridden && !reason.trim()) {
            setError('Override reason is required when overriding agent capacity.');
            return;
        }
        setError(null);
        await onAssignTicket(effectiveAssigneeId, capacityOverridden, reason.trim() || undefined);
        setReason('');
        setCapacityOverridden(false);
    };

    return (
        <div className={styles.sidebarStack}>
            {canTriage && (
                <form className={styles.card} onSubmit={handleTriageSubmit}>
                    <h3 className={styles.cardTitle}>Triage Confirmation</h3>
                    <label className={styles.fieldLabel} htmlFor="support-triage-topic">
                        Topic
                    </label>
                    <select
                        id="support-triage-topic"
                        className={styles.input}
                        value={topic}
                        onChange={(e) => setTopic(e.target.value as SupportTopic | '')}
                        disabled={terminal || isTriaging}
                    >
                        <option value="" disabled>
                            Select topic...
                        </option>
                        {SUPPORT_TOPIC_OPTIONS.map((opt) => {
                            const locked = !canReviewSafety && isSafetyTopic(opt.value);
                            return (
                                <option key={opt.value} value={opt.value} disabled={locked}>
                                    {opt.label}
                                    {locked ? ' (requires safety review)' : ''}
                                </option>
                            );
                        })}
                    </select>

                    <label className={styles.fieldLabel} htmlFor="support-triage-priority">
                        Priority
                    </label>
                    <select
                        id="support-triage-priority"
                        className={styles.input}
                        value={priority}
                        onChange={(e) => setPriority(e.target.value as TicketPriority)}
                        disabled={terminal || isTriaging}
                    >
                        {(Object.keys(TICKET_PRIORITY_LABELS) as TicketPriority[]).map((p) => {
                            const locked = !canReviewSafety && p === 'P0';
                            return (
                                <option key={p} value={p} disabled={locked}>
                                    {TICKET_PRIORITY_LABELS[p]}
                                    {locked ? ' (requires safety review)' : ''}
                                </option>
                            );
                        })}
                    </select>

                    {!canReviewSafety && (
                        <p className={styles.helperText}>
                            Safety topics and P0 escalation require explicit support:safety_review permission.
                        </p>
                    )}
                    {triageError && <p className={styles.errorText}>{triageError}</p>}

                    <button type="submit" className={styles.primaryBtn} disabled={terminal || isTriaging || !topic}>
                        {isTriaging ? 'Confirming...' : 'Confirm Triage'}
                    </button>
                </form>
            )}

            {canAssign && (
                <form className={styles.card} onSubmit={handleAssignSubmit}>
                    <h3 className={styles.cardTitle}>Assignment &amp; Override</h3>
                    <p className={styles.helperText}>
                        Current:{' '}
                        {ticket.assignment.assignedTo
                            ? `${ticket.assignment.assignedTo.slice(0, 10)}… (${ticket.assignment.assignmentMethod ?? 'MANUAL'})`
                            : 'Unassigned'}
                        {ticket.assignment.capacityOverridden ? ' · Capacity Overridden' : ''}
                    </p>

                    <label className={styles.fieldLabel} htmlFor="support-assign-agent">
                        Assign To Agent
                    </label>
                    <select
                        id="support-assign-agent"
                        className={styles.input}
                        value={effectiveAssigneeId}
                        onChange={(e) => setAssigneeId(e.target.value)}
                        disabled={terminal || isAssigning}
                    >
                        <option value="">Select agent...</option>
                        {workload.map((agent) => (
                            <option key={agent.adminId} value={agent.adminId}>
                                {agent.adminId.slice(0, 10)}… ({agent.activeCount}/{agent.maxCapacity})
                                {agent.isAvailableForSupport ? ' · On Duty' : ' · Off Duty'}
                            </option>
                        ))}
                    </select>

                    <label className={styles.checkboxRow}>
                        <input
                            type="checkbox"
                            checked={capacityOverridden}
                            onChange={(e) => setCapacityOverridden(e.target.checked)}
                            disabled={terminal || isAssigning}
                        />
                        <span>Override agent capacity cap</span>
                    </label>

                    <label className={styles.fieldLabel} htmlFor="support-assign-reason">
                        Reason {capacityOverridden ? '(required)' : '(optional)'}
                    </label>
                    <textarea
                        id="support-assign-reason"
                        className={styles.textarea}
                        rows={2}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Supervisor assignment or override rationale..."
                        disabled={terminal || isAssigning}
                    />

                    {error && <p className={styles.errorText}>{error}</p>}

                    <div className={styles.buttonRow}>
                        <button type="submit" className={styles.primaryBtn} disabled={terminal || isAssigning}>
                            {isAssigning ? 'Assigning...' : 'Assign / Reassign'}
                        </button>
                        {ticket.assignment.status === 'ASSIGNED' && (
                            <button
                                type="button"
                                className={styles.secondaryBtn}
                                disabled={terminal || isReleasing}
                                onClick={onReleaseTicket}
                            >
                                {isReleasing ? 'Releasing...' : 'Release'}
                            </button>
                        )}
                    </div>
                </form>
            )}
        </div>
    );
};
