import React, { useId, useMemo, useState } from 'react';
import listStyles from '../../../../shared/admin/styles/admin-list-page.module.css';
import { ADMIN_AUDIT_RESOURCE_OPTIONS } from '../constants/admin-audit-log.constants';
import type { GetAdminAuditLogsQuery } from '../types/admin-audit-log.types';
import {
    buildAuditLogsFilterQuery,
    getCompatibleActionOptions,
    getLocalTimezoneLabel,
    INITIAL_AUDIT_LOG_FILTER_FORM_STATE,
    isActionCompatibleWithResource,
    type AuditLogFilterFormState,
} from '../utils/admin-audit-log-filters.util';
import styles from './admin-audit-log-filters.module.css';

interface AdminAuditLogFiltersProps {
    initialState?: AuditLogFilterFormState;
    onApply: (query: GetAdminAuditLogsQuery) => void;
    onClear: () => void;
}

export const AdminAuditLogFilters: React.FC<AdminAuditLogFiltersProps> = ({
    initialState = INITIAL_AUDIT_LOG_FILTER_FORM_STATE,
    onApply,
    onClear,
}) => {
    const [form, setForm] = useState<AuditLogFilterFormState>(initialState);
    const [validationError, setValidationError] = useState<string | null>(null);

    const idPrefix = useId();
    const resourceTypeId = `${idPrefix}-resource-type`;
    const actionId = `${idPrefix}-action`;
    const resourceIdInputId = `${idPrefix}-resource-id`;
    const adminIdInputId = `${idPrefix}-admin-id`;
    const startDateId = `${idPrefix}-start-date`;
    const endDateId = `${idPrefix}-end-date`;

    const timezoneLabel = useMemo(() => getLocalTimezoneLabel(), []);
    const actionOptions = useMemo(() => getCompatibleActionOptions(form.resourceType), [form.resourceType]);

    const handleResourceTypeChange = (nextResourceType: string) => {
        setValidationError(null);
        setForm((prev) => ({
            ...prev,
            resourceType: nextResourceType,
            action: isActionCompatibleWithResource(prev.action, nextResourceType) ? prev.action : '',
        }));
    };

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const result = buildAuditLogsFilterQuery(form);
        if (result.error) {
            setValidationError(result.error);
            return;
        }
        setValidationError(null);
        onApply(result.query ?? {});
    };

    const handleClear = () => {
        setForm(INITIAL_AUDIT_LOG_FILTER_FORM_STATE);
        setValidationError(null);
        onClear();
    };

    return (
        <form className={styles.form} onSubmit={handleSubmit} aria-label="Audit log filters" noValidate>
            <div className={styles.grid}>
                <div className={styles.field}>
                    <label htmlFor={resourceTypeId} className={styles.label}>
                        Resource
                    </label>
                    <select
                        id={resourceTypeId}
                        className={listStyles.control}
                        value={form.resourceType}
                        onChange={(event) => handleResourceTypeChange(event.target.value)}
                    >
                        <option value="">All resources</option>
                        {ADMIN_AUDIT_RESOURCE_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div className={styles.field}>
                    <label htmlFor={actionId} className={styles.label}>
                        Action
                    </label>
                    <select
                        id={actionId}
                        className={listStyles.control}
                        value={form.action}
                        onChange={(event) => {
                            setValidationError(null);
                            setForm((prev) => ({ ...prev, action: event.target.value }));
                        }}
                    >
                        <option value="">All actions</option>
                        {actionOptions.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div className={styles.field}>
                    <label htmlFor={resourceIdInputId} className={styles.label}>
                        Resource ID
                    </label>
                    <input
                        id={resourceIdInputId}
                        type="text"
                        className={listStyles.control}
                        value={form.resourceId}
                        placeholder="Resource or activity ID"
                        onChange={(event) => {
                            setValidationError(null);
                            setForm((prev) => ({ ...prev, resourceId: event.target.value }));
                        }}
                    />
                </div>

                <div className={styles.field}>
                    <label htmlFor={adminIdInputId} className={styles.label}>
                        Actor ID
                    </label>
                    <input
                        id={adminIdInputId}
                        type="text"
                        className={listStyles.control}
                        value={form.adminId}
                        placeholder="Exact admin ID or SYSTEM"
                        onChange={(event) => {
                            setValidationError(null);
                            setForm((prev) => ({ ...prev, adminId: event.target.value }));
                        }}
                    />
                </div>

                <div className={styles.field}>
                    <label htmlFor={startDateId} className={styles.label}>
                        From Date
                    </label>
                    <input
                        id={startDateId}
                        type="date"
                        className={listStyles.control}
                        value={form.startDate}
                        onChange={(event) => {
                            setValidationError(null);
                            setForm((prev) => ({ ...prev, startDate: event.target.value }));
                        }}
                    />
                </div>

                <div className={styles.field}>
                    <label htmlFor={endDateId} className={styles.label}>
                        To Date
                    </label>
                    <input
                        id={endDateId}
                        type="date"
                        className={listStyles.control}
                        value={form.endDate}
                        onChange={(event) => {
                            setValidationError(null);
                            setForm((prev) => ({ ...prev, endDate: event.target.value }));
                        }}
                    />
                </div>
            </div>

            {validationError && (
                <div role="alert" className={styles.errorBanner}>
                    {validationError}
                </div>
            )}

            <div className={styles.footer}>
                <span className={styles.timezoneNote}>
                    Date bounds are inclusive in your local timezone ({timezoneLabel}).
                </span>
                <div className={styles.actions}>
                    <button type="button" className={listStyles.actionButton} onClick={handleClear}>
                        Clear
                    </button>
                    <button type="submit" className={`${listStyles.actionButton} ${styles.applyButton}`}>
                        Apply filters
                    </button>
                </div>
            </div>
        </form>
    );
};
