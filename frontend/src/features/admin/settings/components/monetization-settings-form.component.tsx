import React, { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useUpdateMonetizationSettingsMutation } from '../api/admin-settings.api';
import { ADMIN_SETTINGS_BOUNDS } from '../constants/admin-settings.constants';
import type { MonetizationSettingsDto } from '../types/admin-settings.types';
import { getSettingsErrorMessage, isSettingsConflictError } from '../utils/admin-settings-format.util';
import { monetizationSettingsSchema } from '../utils/admin-settings.schemas';
import { SettingsConfirmationModal } from './settings-confirmation-modal.component';
import styles from './settings-shared.module.css';

export interface MonetizationSettingsFormProps {
    initialValues: MonetizationSettingsDto;
    expectedRevision: number;
    canEdit: boolean;
    onConflictDetected: () => void;
    onSaveSuccess: (sectionLabel: string, version: string) => void;
}

const buildMonetizationImpactBullets = (
    initialValues: MonetizationSettingsDto,
    nextValues: MonetizationSettingsDto,
): string[] => {
    const bullets: string[] = [];
    if (initialValues.subscriptionsEnabled && !nextValues.subscriptionsEnabled) {
        bullets.push('Subscription features and new subscription purchases will be disabled.');
    }
    if (initialValues.priorityCreditsEnabled && !nextValues.priorityCreditsEnabled) {
        bullets.push('Priority Credits balance usage and credit pack purchases will be disabled.');
    }
    return bullets;
};

export const MonetizationSettingsForm: React.FC<MonetizationSettingsFormProps> = ({
    initialValues,
    expectedRevision,
    canEdit,
    onConflictDetected,
    onSaveSuccess,
}) => {
    const [updateMonetization, { isLoading }] = useUpdateMonetizationSettingsMutation();
    const [serverError, setServerError] = useState<string | null>(null);
    const [pendingConfirmValues, setPendingConfirmValues] = useState<MonetizationSettingsDto | null>(null);

    const {
        register,
        handleSubmit,
        reset,
        setValue,
        control,
        formState: { errors, isDirty },
    } = useForm<MonetizationSettingsDto>({
        resolver: zodResolver(monetizationSettingsSchema),
        defaultValues: initialValues,
    });

    const [subscriptionsEnabled, priorityCreditsEnabled] = useWatch({
        control,
        name: ['subscriptionsEnabled', 'priorityCreditsEnabled'],
    });
    const isReadOnly = !canEdit || isLoading;

    const persistMonetizationSettings = async (values: MonetizationSettingsDto) => {
        setServerError(null);
        try {
            const response = await updateMonetization({
                ...values,
                expectedRevision,
            }).unwrap();
            setPendingConfirmValues(null);
            if (response.data) {
                reset(response.data.monetization);
                onSaveSuccess('Monetization & Credits', response.data.version);
            }
        } catch (err: unknown) {
            setPendingConfirmValues(null);
            if (isSettingsConflictError(err)) {
                onConflictDetected();
            }
            setServerError(getSettingsErrorMessage(err, 'Failed to update Monetization & Credits settings.'));
        }
    };

    const onSubmit = (values: MonetizationSettingsDto) => {
        if (!canEdit) return;
        const impactBullets = buildMonetizationImpactBullets(initialValues, values);
        if (impactBullets.length > 0) {
            setPendingConfirmValues(values);
            return;
        }
        void persistMonetizationSettings(values);
    };

    const confirmBullets = pendingConfirmValues
        ? buildMonetizationImpactBullets(initialValues, pendingConfirmValues)
        : [];

    return (
        <form className={styles.sectionForm} onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className={styles.sectionHeader}>
                <div>
                    <h2 className={styles.sectionTitle}>Monetization & Credits</h2>
                    <p className={styles.sectionSubtitle}>
                        Manage platform subscription master switches, credit pack purchasing, and Priority Intro
                        pricing.
                    </p>
                </div>
            </div>

            {serverError && <div className={styles.errorBanner}>{serverError}</div>}

            <div className={styles.dividerGroup}>
                <h3 className={styles.groupTitle}>Subscriptions</h3>
                <label className={styles.toggleRow}>
                    <div className={styles.toggleMeta}>
                        <span className={styles.toggleTitle}>Enable Subscriptions</span>
                        <span className={styles.toggleDesc}>
                            Master switch controlling subscription entitlements and checkout availability.
                        </span>
                    </div>
                    <input
                        type="checkbox"
                        className={styles.checkboxControl}
                        disabled={isReadOnly}
                        {...register('subscriptionsEnabled', {
                            onChange: (e) => {
                                if (!e.target.checked) {
                                    setValue('allowSubscriptionPurchases', false, {
                                        shouldDirty: true,
                                        shouldValidate: true,
                                    });
                                }
                            },
                        })}
                    />
                </label>

                <label className={styles.toggleRow}>
                    <div className={styles.toggleMeta}>
                        <span className={styles.toggleTitle}>Allow New Subscription Purchases</span>
                        <span className={styles.toggleDesc}>
                            Permits members to initiate new subscription checkout sessions while Subscriptions are
                            enabled.
                        </span>
                    </div>
                    <input
                        type="checkbox"
                        className={styles.checkboxControl}
                        disabled={isReadOnly || !subscriptionsEnabled}
                        {...register('allowSubscriptionPurchases')}
                    />
                </label>
                {errors.allowSubscriptionPurchases && (
                    <span className={styles.fieldError}>{errors.allowSubscriptionPurchases.message}</span>
                )}
            </div>

            <div className={styles.dividerGroup}>
                <h3 className={styles.groupTitle}>Priority Credits & Cost</h3>
                <label className={styles.toggleRow}>
                    <div className={styles.toggleMeta}>
                        <span className={styles.toggleTitle}>Enable Priority Credits</span>
                        <span className={styles.toggleDesc}>
                            Master switch controlling Priority Intro credit spending and wallet purchases.
                        </span>
                    </div>
                    <input
                        type="checkbox"
                        className={styles.checkboxControl}
                        disabled={isReadOnly}
                        {...register('priorityCreditsEnabled', {
                            onChange: (e) => {
                                if (!e.target.checked) {
                                    setValue('allowCreditPurchases', false, {
                                        shouldDirty: true,
                                        shouldValidate: true,
                                    });
                                }
                            },
                        })}
                    />
                </label>

                <label className={styles.toggleRow}>
                    <div className={styles.toggleMeta}>
                        <span className={styles.toggleTitle}>Allow Credit Pack Purchases</span>
                        <span className={styles.toggleDesc}>
                            Permits members to buy top-up credit packs while Priority Credits are enabled.
                        </span>
                    </div>
                    <input
                        type="checkbox"
                        className={styles.checkboxControl}
                        disabled={isReadOnly || !priorityCreditsEnabled}
                        {...register('allowCreditPurchases')}
                    />
                </label>
                {errors.allowCreditPurchases && (
                    <span className={styles.fieldError}>{errors.allowCreditPurchases.message}</span>
                )}

                <div className={styles.fieldGroup}>
                    <label htmlFor="priorityIntroCreditCost" className={styles.label}>
                        Priority Intro Credit Cost <span className={styles.required}>*</span>
                    </label>
                    <input
                        id="priorityIntroCreditCost"
                        type="number"
                        min={ADMIN_SETTINGS_BOUNDS.PRIORITY_CREDIT_COST_MIN}
                        className={styles.input}
                        disabled={isReadOnly}
                        {...register('priorityIntroCreditCost', { valueAsNumber: true })}
                    />
                    <span className={styles.helperText}>
                        Minimum {ADMIN_SETTINGS_BOUNDS.PRIORITY_CREDIT_COST_MIN} credit required per Priority
                        Introduction.
                    </span>
                    {errors.priorityIntroCreditCost && (
                        <span className={styles.fieldError}>{errors.priorityIntroCreditCost.message}</span>
                    )}
                </div>
            </div>

            <div className={styles.footerBar}>
                <span className={`${styles.dirtyIndicator} ${isDirty ? styles.dirtyIndicatorActive : ''}`}>
                    {!canEdit
                        ? 'Read-only view (settings:edit permission required)'
                        : isDirty
                          ? 'Unsaved changes in Monetization & Credits'
                          : 'All changes saved'}
                </span>

                <div className={styles.actionRow}>
                    <button
                        type="button"
                        className={styles.btnSecondary}
                        disabled={!isDirty || isReadOnly}
                        onClick={() => {
                            setServerError(null);
                            reset(initialValues);
                        }}
                    >
                        Reset Changes
                    </button>
                    <button type="submit" className={styles.btnPrimary} disabled={!isDirty || isReadOnly}>
                        {isLoading ? 'Saving...' : 'Save Monetization Settings'}
                    </button>
                </div>
            </div>

            <SettingsConfirmationModal
                isOpen={pendingConfirmValues !== null}
                title="Disable Monetization Feature?"
                warningMessage="Turning off monetization master switches immediately pauses paid access or purchases for users."
                impactBullets={confirmBullets}
                confirmLabel="Confirm & Apply"
                isConfirming={isLoading}
                variant="warning"
                onCancel={() => setPendingConfirmValues(null)}
                onConfirm={() => {
                    if (pendingConfirmValues) {
                        void persistMonetizationSettings(pendingConfirmValues);
                    }
                }}
            />
        </form>
    );
};
