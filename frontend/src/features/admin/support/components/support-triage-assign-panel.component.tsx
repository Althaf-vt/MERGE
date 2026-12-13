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
    isTriaging: boolean;
    isAssigning: boolean;
    isReleasing: boolean;
    onConfirmTriage: (topic: SupportTopic, priority: TicketPriority) => Promise<void>;
    onAssignTicket: (assigneeId: string, capacityOverridden: boolean, reason?: string) => Promise<void>;
    onReleaseTicket: () => Promise<void>;
}

export const SupportTriageAssignPanel: React.FC<SupportTriageAssignPanelProps> = ({
    ticket,
    workload,
    canTriage,
    canAssign,
    isTriaging,
    isAssigning,
    isReleasing,
    onConfirmTriage,
    onAssignTicket,
    onReleaseTicket,
}) => {
    const [topic, setTopic] = useState<SupportTopic>(ticket.classification.topic ?? SUPPORT_TOPIC_OPTIONS[0].value);
    const [priority, setPriority] = useState<TicketPriority>(ticket.priority);
    const [assigneeId, setAssigneeId] = useState<string>(ticket.assignment.assignedTo ?? workload[0]?.adminId ?? '');
    const [capacityOverridden, setCapacityOverridden] = useState<boolean>(false);
    const [reason, setReason] = useState<string>('');
    const [error, setError] = useState<string | null>(null);

    const terminal = isTicketTerminal(ticket.status);

    const handleTriageSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        await onConfirmTriage(topic, priority);
    };

    const handleAssignSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!assigneeId) {
            setError('Select an admin agent to assign.');
            return;
        }
        if (capacityOverridden && !reason.trim()) {
            setError('Override reason is required when overriding agent capacity.');
            return;
        }
        setError(null);
        await onAssignTicket(assigneeId, capacityOverridden, reason.trim() || undefined);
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
                        onChange={(e) => setTopic(e.target.value as SupportTopic)}
                        disabled={terminal || isTriaging}
                    >
                        {SUPPORT_TOPIC_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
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
                        {(Object.keys(TICKET_PRIORITY_LABELS) as TicketPriority[]).map((p) => (
                            <option key={p} value={p}>
                                {TICKET_PRIORITY_LABELS[p]}
                            </option>
                        ))}
                    </select>

                    <button type="submit" className={styles.primaryBtn} disabled={terminal || isTriaging}>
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
                        value={assigneeId}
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
