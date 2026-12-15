import { useId, useState, type FormEvent } from 'react';
import {
    ADMIN_DASHBOARD_DEFAULT_TIMEFRAME,
    ADMIN_DASHBOARD_MAX_RANGE_DAYS,
    ADMIN_DASHBOARD_TIMEFRAME_OPTIONS,
} from '../constants/admin-dashboard.constants';
import type { AdminDashboardFilterQuery, AdminDashboardTimeframe } from '../types/admin-dashboard.types';
import styles from './dashboard-filter-bar.module.css';

interface DashboardFilterBarProps {
    readonly onApply: (filter: AdminDashboardFilterQuery) => void;
}

const MILLISECONDS_PER_DAY = 86_400_000;

const validateDateRange = (from: string, to: string): string | null => {
    if (!from || !to) return 'Choose both a start date and an end date.';
    if (from > to) return 'The start date must be on or before the end date.';

    const startTime = Date.parse(`${from}T00:00:00.000Z`);
    const endTime = Date.parse(`${to}T00:00:00.000Z`);
    const rangeDays = Math.floor((endTime - startTime) / MILLISECONDS_PER_DAY) + 1;

    if (rangeDays > ADMIN_DASHBOARD_MAX_RANGE_DAYS) {
        return `Choose a date range of ${ADMIN_DASHBOARD_MAX_RANGE_DAYS} days or fewer.`;
    }

    return null;
};

export const DashboardFilterBar = ({ onApply }: DashboardFilterBarProps) => {
    const inputId = useId();
    const [timeframe, setTimeframe] = useState<AdminDashboardTimeframe>(ADMIN_DASHBOARD_DEFAULT_TIMEFRAME);
    const [isCustomRange, setIsCustomRange] = useState(false);
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [error, setError] = useState<string | null>(null);

    const handleApply = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (isCustomRange) {
            const validationError = validateDateRange(from, to);
            setError(validationError);
            if (validationError) return;

            onApply({ from, to });
            return;
        }

        setError(null);
        onApply({ timeframe });
    };

    const handleReset = () => {
        setTimeframe(ADMIN_DASHBOARD_DEFAULT_TIMEFRAME);
        setIsCustomRange(false);
        setFrom('');
        setTo('');
        setError(null);
        onApply({ timeframe: ADMIN_DASHBOARD_DEFAULT_TIMEFRAME });
    };

    const handleTimeframeSelect = (nextTimeframe: AdminDashboardTimeframe) => {
        setTimeframe(nextTimeframe);
        setIsCustomRange(false);
        setFrom('');
        setTo('');
        setError(null);
    };

    const handleDateChange = (nextFrom: string, nextTo: string) => {
        setIsCustomRange(true);
        setError(null);
        setFrom(nextFrom);
        setTo(nextTo);
    };

    return (
        <form className={styles.filterBar} onSubmit={handleApply} noValidate>
            <fieldset className={styles.timeframeFieldset}>
                <legend className={styles.fieldLabel}>Timeframe</legend>
                <div className={styles.timeframeOptions} role="group" aria-label="Preset timeframe">
                    {ADMIN_DASHBOARD_TIMEFRAME_OPTIONS.map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            className={`${styles.timeframeButton} ${
                                !isCustomRange && timeframe === option.value ? styles.timeframeButtonActive : ''
                            }`}
                            aria-pressed={!isCustomRange && timeframe === option.value}
                            onClick={() => handleTimeframeSelect(option.value)}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
            </fieldset>

            <div className={styles.dateRange}>
                <div className={styles.dateField}>
                    <label className={styles.fieldLabel} htmlFor={`${inputId}-from`}>
                        From
                    </label>
                    <input
                        id={`${inputId}-from`}
                        className={styles.dateInput}
                        type="date"
                        value={from}
                        aria-invalid={Boolean(error)}
                        aria-describedby={error ? `${inputId}-error` : undefined}
                        onChange={(event) => handleDateChange(event.target.value, to)}
                    />
                </div>
                <div className={styles.dateField}>
                    <label className={styles.fieldLabel} htmlFor={`${inputId}-to`}>
                        To
                    </label>
                    <input
                        id={`${inputId}-to`}
                        className={styles.dateInput}
                        type="date"
                        value={to}
                        aria-invalid={Boolean(error)}
                        aria-describedby={error ? `${inputId}-error` : undefined}
                        onChange={(event) => handleDateChange(from, event.target.value)}
                    />
                </div>
            </div>

            <div className={styles.actions}>
                <button className={styles.applyButton} type="submit">
                    Apply
                </button>
                <button className={styles.resetButton} type="button" onClick={handleReset}>
                    Reset
                </button>
            </div>

            {error && (
                <p className={styles.errorMessage} id={`${inputId}-error`} role="alert">
                    {error}
                </p>
            )}
        </form>
    );
};
