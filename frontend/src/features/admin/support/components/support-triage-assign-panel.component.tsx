import React, { useEffect, useState } from 'react';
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

type ActiveModal = 'TRIAGE' | 'ASSIGN' | 'RELEASE' | null;

const isSafetyTopic = (topic: SupportTopic | ''): boolean => topic.startsWith('SAFETY_AND_APPEALS:');

const getTopicLabel = (topic: SupportTopic | null | undefined): string => {
    if (!topic) return 'Unclassified';
    return SUPPORT_TOPIC_OPTIONS.find((opt) => opt.value === topic)?.label ?? topic;
};

const formatAgentShort = (adminId: string | null | undefined): string => {
    if (!adminId) return 'Unassigned';
    return `${adminId.slice(0, 10)}…`;
};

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
    const [activeModal, setActiveModal] = useState<ActiveModal>(null);
    const [topic, setTopic] = useState<SupportTopic | ''>(ticket.classification.topic ?? '');
    const [priority, setPriority] = useState<TicketPriority>(ticket.priority);
    const [assigneeId, setAssigneeId] = useState<string>(ticket.assignment.assignedTo ?? '');
    const [capacityOverridden, setCapacityOverridden] = useState<boolean>(false);
    const [reason, setReason] = useState<string>('');
    const [confirmingReassign, setConfirmingReassign] = useState<boolean>(false);
    const [triageError, setTriageError] = useState<string | null>(null);
    const [assignError, setAssignError] = useState<string | null>(null);

    const terminal = isTicketTerminal(ticket.status);
    const isTriageConfirmed = ticket.classification.status === 'CONFIRMED';
    const isAssigned = ticket.assignment.status === 'ASSIGNED' && Boolean(ticket.assignment.assignedTo);
    const effectiveAssigneeId = assigneeId || ticket.assignment.assignedTo || workload[0]?.adminId || '';
    const isBusy = isTriaging || isAssigning || isReleasing;

    useEffect(() => {
        if (!activeModal) {
            return;
        }
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !isBusy) {
                setActiveModal(null);
                setConfirmingReassign(false);
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [activeModal, isBusy]);

    const openTriageModal = () => {
        setTopic(ticket.classification.topic ?? '');
        setPriority(ticket.priority);
        setTriageError(null);
        setActiveModal('TRIAGE');
    };

    const openAssignModal = () => {
        setAssigneeId(ticket.assignment.assignedTo ?? workload[0]?.adminId ?? '');
        setCapacityOverridden(false);
        setReason('');
        setAssignError(null);
        setConfirmingReassign(false);
        setActiveModal('ASSIGN');
    };

    const openReleaseModal = () => {
        setActiveModal('RELEASE');
    };

    const closeModal = () => {
        if (isBusy) return;
        setActiveModal(null);
        setConfirmingReassign(false);
    };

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
        setActiveModal(null);
    };

    const handleAssignSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!effectiveAssigneeId) {
            setAssignError('Select an admin agent to assign.');
            return;
        }
        if (capacityOverridden && !reason.trim()) {
            setAssignError('Override reason is required when overriding agent capacity.');
            return;
        }
        setAssignError(null);

        if (isAssigned && !confirmingReassign) {
            setConfirmingReassign(true);
            return;
        }

        await onAssignTicket(effectiveAssigneeId, capacityOverridden, reason.trim() || undefined);
        setReason('');
        setCapacityOverridden(false);
        setConfirmingReassign(false);
        setActiveModal(null);
    };

    const handleConfirmRelease = async () => {
        await onReleaseTicket();
        setActiveModal(null);
    };

    return (
        <div className={styles.sidebarStack}>
            {canTriage && (
                <section className={styles.card} aria-label="Triage summary">
                    <div className={styles.cardHeaderRow}>
                        <h3 className={styles.cardHeaderTitle}>Triage</h3>
                        <span
                            className={`${styles.statusChip} ${isTriageConfirmed ? styles.statusChipSuccess : styles.statusChipWarn}`}
                        >
                            {isTriageConfirmed ? 'Confirmed' : ticket.classification.status.replace(/_/g, ' ')}
                        </span>
                    </div>

                    <dl className={styles.metaList}>
                        <div className={styles.metaRow}>
                            <dt>Topic</dt>
                            <dd>{getTopicLabel(ticket.classification.topic)}</dd>
                        </div>
                        <div className={styles.metaRow}>
                            <dt>Priority</dt>
                            <dd>{TICKET_PRIORITY_LABELS[ticket.priority]}</dd>
                        </div>
                    </dl>

                    <button
                        type="button"
                        className={isTriageConfirmed ? styles.secondaryBtn : styles.primaryBtn}
                        onClick={openTriageModal}
                        disabled={terminal || isTriaging}
                    >
                        {isTriageConfirmed ? 'Edit Triage' : 'Confirm Triage'}
                    </button>
                </section>
            )}

            {canAssign && (
                <section className={styles.card} aria-label="Ticket assignment">
                    <div className={styles.cardHeaderRow}>
                        <h3 className={styles.cardHeaderTitle}>Assignment</h3>
                        <span
                            className={`${styles.statusChip} ${isAssigned ? styles.statusChipSuccess : styles.statusChipMuted}`}
                        >
                            {isAssigned ? 'Assigned' : 'Unassigned'}
                        </span>
                    </div>

                    <dl className={styles.metaList}>
                        <div className={styles.metaRow}>
                            <dt>Agent</dt>
                            <dd>{formatAgentShort(ticket.assignment.assignedTo)}</dd>
                        </div>
                        {isAssigned && (
                            <div className={styles.metaRow}>
                                <dt>Method</dt>
                                <dd>
                                    {ticket.assignment.assignmentMethod ?? 'MANUAL'}
                                    {ticket.assignment.capacityOverridden ? ' · Overridden' : ''}
                                </dd>
                            </div>
                        )}
                    </dl>

                    <div className={styles.buttonRow}>
                        <button
                            type="button"
                            className={isAssigned ? styles.secondaryBtn : styles.primaryBtn}
                            onClick={openAssignModal}
                            disabled={terminal || isAssigning}
                        >
                            {isAssigned ? 'Reassign' : 'Assign'}
                        </button>
                        {isAssigned && (
                            <button
                                type="button"
                                className={styles.dangerOutlineBtn}
                                onClick={openReleaseModal}
                                disabled={terminal || isReleasing}
                            >
                                Release
                            </button>
                        )}
                    </div>
                </section>
            )}

            {activeModal === 'TRIAGE' && (
                <div className={styles.modalBackdrop} role="dialog" aria-modal="true" onClick={closeModal}>
                    <form
                        className={styles.modalPanel}
                        onSubmit={handleTriageSubmit}
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className={styles.modalHeader}>
                            <div>
                                <h3 className={styles.modalTitle}>
                                    {isTriageConfirmed ? 'Edit Triage' : 'Confirm Triage'}
                                </h3>
                                <p className={styles.modalSubtitle}>
                                    Set the authoritative support topic and priority for {ticket.ticketCode}.
                                </p>
                            </div>
                            <button
                                type="button"
                                className={styles.modalCloseBtn}
                                onClick={closeModal}
                                disabled={isTriaging}
                                aria-label="Close triage dialog"
                            >
                                &times;
                            </button>
                        </div>

                        <div className={styles.modalBody}>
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
                        </div>

                        <div className={styles.modalFooter}>
                            <button
                                type="button"
                                className={styles.secondaryBtn}
                                onClick={closeModal}
                                disabled={isTriaging}
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className={styles.primaryBtn}
                                disabled={terminal || isTriaging || !topic}
                            >
                                {isTriaging ? 'Saving...' : isTriageConfirmed ? 'Save Triage' : 'Confirm Triage'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {activeModal === 'ASSIGN' && (
                <div className={styles.modalBackdrop} role="dialog" aria-modal="true" onClick={closeModal}>
                    <form
                        className={styles.modalPanel}
                        onSubmit={handleAssignSubmit}
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className={styles.modalHeader}>
                            <div>
                                <h3 className={styles.modalTitle}>
                                    {isAssigned ? 'Reassign Ticket' : 'Assign Ticket'}
                                </h3>
                                <p className={styles.modalSubtitle}>
                                    {isAssigned
                                        ? `Currently assigned to ${formatAgentShort(ticket.assignment.assignedTo)}.`
                                        : 'Select a support agent to take ownership of this ticket.'}
                                </p>
                            </div>
                            <button
                                type="button"
                                className={styles.modalCloseBtn}
                                onClick={closeModal}
                                disabled={isAssigning}
                                aria-label="Close assignment dialog"
                            >
                                &times;
                            </button>
                        </div>

                        <div className={styles.modalBody}>
                            {confirmingReassign ? (
                                <div className={styles.confirmBox}>
                                    <p className={styles.confirmTitle}>Confirm Reassignment</p>
                                    <p className={styles.confirmBody}>
                                        Reassign <strong>{ticket.ticketCode}</strong> from{' '}
                                        <strong>{formatAgentShort(ticket.assignment.assignedTo)}</strong> to{' '}
                                        <strong>{formatAgentShort(effectiveAssigneeId)}</strong>?
                                        {capacityOverridden ? ' Agent capacity cap will be overridden.' : ''}
                                    </p>
                                </div>
                            ) : (
                                <>
                                    <label className={styles.fieldLabel} htmlFor="support-assign-agent">
                                        Agent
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
                                </>
                            )}

                            {assignError && <p className={styles.errorText}>{assignError}</p>}
                        </div>

                        <div className={styles.modalFooter}>
                            {confirmingReassign ? (
                                <>
                                    <button
                                        type="button"
                                        className={styles.secondaryBtn}
                                        onClick={() => setConfirmingReassign(false)}
                                        disabled={isAssigning}
                                    >
                                        Back
                                    </button>
                                    <button
                                        type="submit"
                                        className={styles.primaryBtn}
                                        disabled={terminal || isAssigning}
                                    >
                                        {isAssigning ? 'Reassigning...' : 'Confirm Reassign'}
                                    </button>
                                </>
                            ) : (
                                <>
                                    <button
                                        type="button"
                                        className={styles.secondaryBtn}
                                        onClick={closeModal}
                                        disabled={isAssigning}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        className={styles.primaryBtn}
                                        disabled={terminal || isAssigning}
                                    >
                                        {isAssigning ? 'Assigning...' : isAssigned ? 'Continue' : 'Assign Ticket'}
                                    </button>
                                </>
                            )}
                        </div>
                    </form>
                </div>
            )}

            {activeModal === 'RELEASE' && (
                <div className={styles.modalBackdrop} role="dialog" aria-modal="true" onClick={closeModal}>
                    <div className={styles.modalPanel} onClick={(event) => event.stopPropagation()}>
                        <div className={styles.modalHeader}>
                            <div>
                                <h3 className={styles.modalTitle}>Release Ticket</h3>
                                <p className={styles.modalSubtitle}>
                                    Return {ticket.ticketCode} to the unassigned queue.
                                </p>
                            </div>
                            <button
                                type="button"
                                className={styles.modalCloseBtn}
                                onClick={closeModal}
                                disabled={isReleasing}
                                aria-label="Close release confirmation dialog"
                            >
                                &times;
                            </button>
                        </div>

                        <div className={styles.modalBody}>
                            <div className={styles.confirmBox}>
                                <p className={styles.confirmBody}>
                                    Are you sure you want to release this ticket from{' '}
                                    <strong>{formatAgentShort(ticket.assignment.assignedTo)}</strong>? Any on-duty agent
                                    will be able to claim it from the unassigned queue.
                                </p>
                            </div>
                        </div>

                        <div className={styles.modalFooter}>
                            <button
                                type="button"
                                className={styles.secondaryBtn}
                                onClick={closeModal}
                                disabled={isReleasing}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                className={styles.dangerBtn}
                                onClick={handleConfirmRelease}
                                disabled={terminal || isReleasing}
                            >
                                {isReleasing ? 'Releasing...' : 'Confirm Release'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
