import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { ConfirmModal } from '../../../shared/components/ui/modal/confirm-modal.component';
import { PageHeader } from '../../../shared/components/ui/page-header/page-header.component';
import { SkeletonDetailLayout } from '../../../shared/components/ui/skeleton/skeleton-presets.component';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { toast } from '../../../shared/utils/toast.util';
import { useGetProfileQuery, useUpdateMedicalRecordMutation } from '../api/profile.api';
import {
    BLOOD_PRESSURE_OPTIONS,
    DIABETES_OPTIONS,
    FERTILITY_OPTIONS,
    GENETIC_OPTIONS,
    INFECTIOUS_STATUS_OPTIONS,
    INFECTIOUS_VISIBILITY_OPTIONS,
} from '../constants/medical-options.constant';
import type { MedicalFormData } from '../types/profile.types';
import styles from './medical-records.module.css';

type MedicalEditTabKey = 'vitals' | 'reproductive' | 'infectious' | 'disability';

const MEDICAL_EDIT_TABS: readonly { key: MedicalEditTabKey; label: string }[] = [
    { key: 'vitals', label: 'Vitals' },
    { key: 'reproductive', label: 'Fertility & Genetics' },
    { key: 'infectious', label: 'Infectious' },
    { key: 'disability', label: 'Disability' },
];

const DEFAULT_MEDICAL_FORM: MedicalFormData = {
    diabetes: 'Prefer not to say',
    bloodPressure: 'Prefer not to say',
    fertility: { status: 'Prefer not to say', details: '' },
    genetic: { status: 'Prefer not to say', details: '' },
    infectious: { hiv: 'Prefer not to say', hepatitis: 'Prefer not to say' },
    infectiousVisibility: 'MATCH_ONLY',
    disability: { hasDisability: false, details: '' },
};

const SelfDeclaredNotice: React.FC = () => (
    <div className={styles.noticeCallout}>
        <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
        >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
        <span>
            <strong>Self-Declared & Optional:</strong> Medical details are self-reported by you and not verified by
            MERGE.
        </span>
    </div>
);

export const MedicalRecordsPage: React.FC = () => {
    const shouldReduceMotion = useReducedMotion();
    const { data: profileResponse, isLoading: isLoadingProfile } = useGetProfileQuery();
    const [updateMedicalRecord, { isLoading: isSaving }] = useUpdateMedicalRecordMutation();

    const [isEditing, setIsEditing] = useState(false);
    const [activeTab, setActiveTab] = useState<MedicalEditTabKey>('vitals');
    const [hoveredTab, setHoveredTab] = useState<MedicalEditTabKey | null>(null);
    const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);

    const [initialData, setInitialData] = useState<MedicalFormData>(DEFAULT_MEDICAL_FORM);
    const [formData, setFormData] = useState<MedicalFormData>(DEFAULT_MEDICAL_FORM);

    const medicalRecord = profileResponse?.data?.medicalRecord;
    const hasData = Boolean(medicalRecord && Object.keys(medicalRecord).length > 0);
    const [prevMedicalRecord, setPrevMedicalRecord] = useState<typeof medicalRecord | undefined>(undefined);

    if (profileResponse?.data && medicalRecord !== prevMedicalRecord) {
        setPrevMedicalRecord(medicalRecord);
        if (medicalRecord) {
            const mapped: MedicalFormData = {
                diabetes: medicalRecord.diabetes || 'Prefer not to say',
                bloodPressure: medicalRecord.bloodPressure || 'Prefer not to say',
                fertility: {
                    status: medicalRecord.fertility?.status || 'Prefer not to say',
                    details: medicalRecord.fertility?.details || '',
                },
                genetic: {
                    status: medicalRecord.genetic?.status || 'Prefer not to say',
                    details: medicalRecord.genetic?.details || '',
                },
                infectious: {
                    hiv: medicalRecord.infectious?.hiv || 'Prefer not to say',
                    hepatitis: medicalRecord.infectious?.hepatitis || 'Prefer not to say',
                },
                infectiousVisibility: medicalRecord.infectiousVisibility || 'MATCH_ONLY',
                disability: {
                    hasDisability: medicalRecord.disability?.hasDisability ?? false,
                    details: medicalRecord.disability?.details || '',
                },
            };
            setFormData(mapped);
            setInitialData(mapped);
        } else {
            setInitialData({ ...DEFAULT_MEDICAL_FORM });
        }
    }

    const isDirty = Boolean(initialData) && JSON.stringify(formData) !== JSON.stringify(initialData);

    const handleSave = async () => {
        if (!isDirty) return;
        try {
            await updateMedicalRecord(formData).unwrap();
            setInitialData({ ...formData });
            setIsEditing(false);
            toast.notify('Medical records updated successfully.', 'success');
        } catch (err: unknown) {
            toast.notify(getErrorMessage(err, 'Failed to update medical records.'), 'error');
        }
    };

    const handleRequestExitEdit = () => {
        if (isDirty) {
            setIsDiscardModalOpen(true);
            return;
        }
        setIsEditing(false);
    };

    const handleConfirmDiscard = () => {
        if (initialData) {
            setFormData(initialData);
        }
        setIsDiscardModalOpen(false);
        setIsEditing(false);
        toast.notify('Unsaved changes discarded.', 'info');
    };

    const renderPillOption = (label: string, isSelected: boolean, onClick: () => void) => (
        <motion.button
            key={label}
            type="button"
            onClick={onClick}
            whileHover={shouldReduceMotion ? undefined : { scale: 1.03 }}
            whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className={`${styles.pillBtn} ${isSelected ? styles.pillBtnActive : ''}`}
        >
            {label}
        </motion.button>
    );

    if (isLoadingProfile) {
        return (
            <div className={styles.pageContainer}>
                <PageHeader title="Medical Info" />
                <SkeletonDetailLayout tone="brand" />
            </div>
        );
    }

    return (
        <div className={styles.pageContainer}>
            <AnimatePresence mode="wait">
                {!isEditing ? (
                    <motion.div
                        key="medical-view-mode"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                        className={styles.modeStack}
                    >
                        <PageHeader
                            title="Medical Info"
                            inlineActions
                            actions={
                                <motion.button
                                    type="button"
                                    onClick={() => setIsEditing(true)}
                                    whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
                                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                                    className={styles.editBtnPrimary}
                                >
                                    {hasData ? 'Edit Medical Info' : 'Add Medical Info'}
                                </motion.button>
                            }
                        />

                        <SelfDeclaredNotice />

                        {!hasData ? (
                            <div className={styles.emptyStateCard}>
                                <div className={styles.emptyIconBadge} aria-hidden="true">
                                    <svg
                                        width="26"
                                        height="26"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                        <path d="M9 12h6" />
                                        <path d="M12 9v6" />
                                    </svg>
                                </div>
                                <h3>No Medical Info Added</h3>
                                <p>
                                    Share optional health context so matches have a clearer picture. Everything defaults
                                    to private unless you choose otherwise.
                                </p>
                            </div>
                        ) : (
                            <div className={styles.viewCard}>
                                <div className={styles.viewRow}>
                                    <span className={styles.viewLabel}>Diabetes & Blood Pressure</span>
                                    <div className={styles.pillGroupRight}>
                                        {formData.diabetes !== 'Prefer not to say' && (
                                            <span className={styles.viewPill}>{formData.diabetes}</span>
                                        )}
                                        {formData.bloodPressure !== 'Prefer not to say' && (
                                            <span className={styles.viewPill}>{formData.bloodPressure}</span>
                                        )}
                                        {formData.diabetes === 'Prefer not to say' &&
                                            formData.bloodPressure === 'Prefer not to say' && (
                                                <span className={styles.viewPillGray}>Prefer not to say</span>
                                            )}
                                    </div>
                                </div>
                                <div className={styles.viewRow}>
                                    <span className={styles.viewLabel}>Fertility & Reproductive Health</span>
                                    <span
                                        className={
                                            formData.fertility.status === 'Prefer not to say'
                                                ? styles.viewPillGray
                                                : styles.viewPill
                                        }
                                    >
                                        {formData.fertility.status}
                                    </span>
                                </div>
                                <div className={styles.viewRow}>
                                    <span className={styles.viewLabel}>Genetic / Hereditary Conditions</span>
                                    <span
                                        className={
                                            formData.genetic.status === 'Prefer not to say'
                                                ? styles.viewPillGray
                                                : styles.viewPill
                                        }
                                    >
                                        {formData.genetic.status === 'None' ? 'None reported' : formData.genetic.status}
                                    </span>
                                </div>
                                <div className={styles.viewRow}>
                                    <span className={styles.viewLabel}>Infectious Conditions</span>
                                    <div className={styles.pillGroupRight}>
                                        {formData.infectious.hiv !== 'Prefer not to say' && (
                                            <span className={styles.viewPill}>HIV {formData.infectious.hiv}</span>
                                        )}
                                        {formData.infectious.hepatitis !== 'Prefer not to say' && (
                                            <span className={styles.viewPill}>
                                                Hep B/C {formData.infectious.hepatitis}
                                            </span>
                                        )}
                                        {formData.infectious.hiv === 'Prefer not to say' &&
                                            formData.infectious.hepatitis === 'Prefer not to say' && (
                                                <span className={styles.viewPillGray}>Prefer not to say</span>
                                            )}
                                    </div>
                                </div>
                                <div className={styles.viewRow}>
                                    <span className={styles.viewLabel}>Disability</span>
                                    <span
                                        className={
                                            formData.disability.hasDisability ? styles.viewPill : styles.viewPillGray
                                        }
                                    >
                                        {formData.disability.hasDisability
                                            ? formData.disability.details || 'Disability reported'
                                            : 'No physical disabilities'}
                                    </span>
                                </div>
                            </div>
                        )}
                    </motion.div>
                ) : (
                    <motion.div
                        key="medical-edit-mode"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                        className={styles.modeStack}
                    >
                        <div className={styles.editTopBar}>
                            <motion.button
                                type="button"
                                onClick={handleRequestExitEdit}
                                whileHover={shouldReduceMotion ? undefined : { x: -2 }}
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                                className={styles.backPillBtn}
                            >
                                <svg
                                    width="15"
                                    height="15"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <path d="m15 18-6-6 6-6" />
                                </svg>
                                <span>Back to Medical Info</span>
                            </motion.button>

                            {isDirty && (
                                <span className={styles.unsavedPill}>
                                    <span className={styles.unsavedDot} aria-hidden="true" />
                                    Unsaved changes
                                </span>
                            )}
                        </div>

                        <SelfDeclaredNotice />

                        <div className={styles.tabsRow}>
                            <nav
                                className={styles.tabs}
                                role="tablist"
                                aria-label="Medical info sections"
                                onMouseLeave={() => setHoveredTab(null)}
                            >
                                {MEDICAL_EDIT_TABS.map((tab) => {
                                    const isActive = activeTab === tab.key;
                                    const isHovered = hoveredTab === tab.key;
                                    return (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            role="tab"
                                            aria-selected={isActive}
                                            onClick={() => setActiveTab(tab.key)}
                                            onMouseEnter={() => setHoveredTab(tab.key)}
                                            className={`${styles.tabButton} ${isActive ? styles.tabActive : ''}`}
                                        >
                                            {isHovered && !isActive && (
                                                <motion.span
                                                    layoutId="medical-hover-pill"
                                                    className={styles.tabHoverPill}
                                                    transition={
                                                        shouldReduceMotion
                                                            ? { duration: 0.01 }
                                                            : { type: 'spring', stiffness: 360, damping: 32 }
                                                    }
                                                />
                                            )}
                                            {isActive && (
                                                <motion.span
                                                    layoutId="medical-active-pill"
                                                    className={styles.tabActivePill}
                                                    transition={
                                                        shouldReduceMotion
                                                            ? { duration: 0.01 }
                                                            : { type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }
                                                    }
                                                />
                                            )}
                                            <span className={styles.tabLabel}>{tab.label}</span>
                                        </button>
                                    );
                                })}
                            </nav>
                        </div>

                        <AnimatePresence mode="wait">
                            {activeTab === 'vitals' && (
                                <motion.section
                                    key="vitals"
                                    role="tabpanel"
                                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                                    transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                                    className={styles.card}
                                >
                                    <h3 className={styles.cardTitle}>Diabetes & Blood Pressure</h3>
                                    <div className={styles.fieldBlock}>
                                        <label>Diabetes</label>
                                        <div className={styles.pillWrap}>
                                            {DIABETES_OPTIONS.map((opt) =>
                                                renderPillOption(opt, formData.diabetes === opt, () =>
                                                    setFormData((p) => ({ ...p, diabetes: opt })),
                                                ),
                                            )}
                                        </div>
                                    </div>
                                    <div className={styles.fieldBlock}>
                                        <label>Blood Pressure</label>
                                        <div className={styles.pillWrap}>
                                            {BLOOD_PRESSURE_OPTIONS.map((opt) =>
                                                renderPillOption(opt, formData.bloodPressure === opt, () =>
                                                    setFormData((p) => ({ ...p, bloodPressure: opt })),
                                                ),
                                            )}
                                        </div>
                                    </div>
                                </motion.section>
                            )}

                            {activeTab === 'reproductive' && (
                                <motion.section
                                    key="reproductive"
                                    role="tabpanel"
                                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                                    transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                                    className={styles.cardStack}
                                >
                                    <div className={styles.card}>
                                        <h3 className={styles.cardTitle}>Fertility & Reproductive Health</h3>
                                        <div className={styles.pillWrap}>
                                            {FERTILITY_OPTIONS.map((opt) =>
                                                renderPillOption(opt, formData.fertility.status === opt, () =>
                                                    setFormData((p) => ({
                                                        ...p,
                                                        fertility: { ...p.fertility, status: opt },
                                                    })),
                                                ),
                                            )}
                                        </div>
                                        <AnimatePresence initial={false}>
                                            {formData.fertility.status !== 'None' &&
                                                formData.fertility.status !== 'Prefer not to say' && (
                                                    <motion.input
                                                        key="fertility-details"
                                                        initial={shouldReduceMotion ? false : { opacity: 0, y: -4 }}
                                                        animate={{ opacity: 1, y: 0 }}
                                                        exit={
                                                            shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }
                                                        }
                                                        transition={{
                                                            duration: shouldReduceMotion ? 0.01 : 0.2,
                                                            ease: EXPO_EASE,
                                                        }}
                                                        className={styles.detailInput}
                                                        placeholder="Add more detail (optional)"
                                                        value={formData.fertility.details}
                                                        onChange={(e) =>
                                                            setFormData((p) => ({
                                                                ...p,
                                                                fertility: { ...p.fertility, details: e.target.value },
                                                            }))
                                                        }
                                                        maxLength={200}
                                                    />
                                                )}
                                        </AnimatePresence>
                                    </div>

                                    <div className={styles.card}>
                                        <h3 className={styles.cardTitle}>Genetic / Hereditary Conditions</h3>
                                        <div className={styles.pillWrap}>
                                            {GENETIC_OPTIONS.map((opt) =>
                                                renderPillOption(opt, formData.genetic.status === opt, () =>
                                                    setFormData((p) => ({
                                                        ...p,
                                                        genetic: { ...p.genetic, status: opt },
                                                    })),
                                                ),
                                            )}
                                        </div>
                                        <AnimatePresence initial={false}>
                                            {formData.genetic.status !== 'None' &&
                                                formData.genetic.status !== 'Prefer not to say' && (
                                                    <motion.input
                                                        key="genetic-details"
                                                        initial={shouldReduceMotion ? false : { opacity: 0, y: -4 }}
                                                        animate={{ opacity: 1, y: 0 }}
                                                        exit={
                                                            shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }
                                                        }
                                                        transition={{
                                                            duration: shouldReduceMotion ? 0.01 : 0.2,
                                                            ease: EXPO_EASE,
                                                        }}
                                                        className={styles.detailInput}
                                                        placeholder="Add more detail (optional)"
                                                        value={formData.genetic.details}
                                                        onChange={(e) =>
                                                            setFormData((p) => ({
                                                                ...p,
                                                                genetic: { ...p.genetic, details: e.target.value },
                                                            }))
                                                        }
                                                        maxLength={200}
                                                    />
                                                )}
                                        </AnimatePresence>
                                    </div>
                                </motion.section>
                            )}

                            {activeTab === 'infectious' && (
                                <motion.section
                                    key="infectious"
                                    role="tabpanel"
                                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                                    transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                                    className={styles.card}
                                >
                                    <h3 className={styles.cardTitle}>Infectious Conditions</h3>
                                    <div className={styles.fieldBlock}>
                                        <label>HIV Status</label>
                                        <div className={styles.pillWrap}>
                                            {INFECTIOUS_STATUS_OPTIONS.map((opt) =>
                                                renderPillOption(opt, formData.infectious.hiv === opt, () =>
                                                    setFormData((p) => ({
                                                        ...p,
                                                        infectious: { ...p.infectious, hiv: opt },
                                                    })),
                                                ),
                                            )}
                                        </div>
                                    </div>
                                    <div className={styles.fieldBlock}>
                                        <label>Hepatitis B/C</label>
                                        <div className={styles.pillWrap}>
                                            {INFECTIOUS_STATUS_OPTIONS.map((opt) =>
                                                renderPillOption(opt, formData.infectious.hepatitis === opt, () =>
                                                    setFormData((p) => ({
                                                        ...p,
                                                        infectious: { ...p.infectious, hepatitis: opt },
                                                    })),
                                                ),
                                            )}
                                        </div>
                                    </div>
                                    <div className={styles.fieldBlock}>
                                        <label>Who can see this information?</label>
                                        <div className={styles.pillWrap}>
                                            {INFECTIOUS_VISIBILITY_OPTIONS.map((opt) =>
                                                renderPillOption(
                                                    opt.label,
                                                    formData.infectiousVisibility === opt.value,
                                                    () =>
                                                        setFormData((p) => ({
                                                            ...p,
                                                            infectiousVisibility: opt.value,
                                                        })),
                                                ),
                                            )}
                                        </div>
                                        <p className={styles.helperText}>
                                            Sharing this is entirely your choice. Selecting &apos;Prefer not to
                                            say&apos; will never limit your use of MERGE.
                                        </p>
                                    </div>
                                </motion.section>
                            )}

                            {activeTab === 'disability' && (
                                <motion.section
                                    key="disability"
                                    role="tabpanel"
                                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                                    transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                                    className={styles.card}
                                >
                                    <div className={styles.toggleRow}>
                                        <div className={styles.toggleTextCol}>
                                            <h3 className={styles.cardTitle}>Disability</h3>
                                            <span className={styles.toggleLabel}>
                                                I have a disability I&apos;d like to mention
                                            </span>
                                        </div>
                                        <button
                                            type="button"
                                            role="switch"
                                            aria-checked={formData.disability.hasDisability}
                                            aria-label="Toggle disability mention"
                                            onClick={() =>
                                                setFormData((p) => ({
                                                    ...p,
                                                    disability: {
                                                        ...p.disability,
                                                        hasDisability: !p.disability.hasDisability,
                                                    },
                                                }))
                                            }
                                            className={`${styles.toggleSwitch} ${
                                                formData.disability.hasDisability ? styles.toggleSwitchActive : ''
                                            }`}
                                        >
                                            <motion.span
                                                className={styles.toggleKnob}
                                                initial={false}
                                                animate={{ x: formData.disability.hasDisability ? 18 : 0 }}
                                                transition={
                                                    shouldReduceMotion
                                                        ? { duration: 0.01 }
                                                        : { type: 'spring', stiffness: 400, damping: 34 }
                                                }
                                                aria-hidden="true"
                                            />
                                        </button>
                                    </div>

                                    <AnimatePresence initial={false}>
                                        {formData.disability.hasDisability && (
                                            <motion.input
                                                key="disability-details"
                                                initial={shouldReduceMotion ? false : { opacity: 0, y: -4 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                                                transition={{
                                                    duration: shouldReduceMotion ? 0.01 : 0.2,
                                                    ease: EXPO_EASE,
                                                }}
                                                className={styles.detailInput}
                                                placeholder="Describe in your own words (optional)"
                                                value={formData.disability.details}
                                                onChange={(e) =>
                                                    setFormData((p) => ({
                                                        ...p,
                                                        disability: { ...p.disability, details: e.target.value },
                                                    }))
                                                }
                                                maxLength={500}
                                            />
                                        )}
                                    </AnimatePresence>
                                </motion.section>
                            )}
                        </AnimatePresence>

                        <AnimatePresence>
                            {(isDirty || isSaving) && (
                                <motion.div
                                    key="medical-floating-bar"
                                    initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 14 }}
                                    transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                                    className={styles.floatingBar}
                                >
                                    <span className={styles.floatingStatus}>
                                        <span className={styles.unsavedDot} aria-hidden="true" />
                                        <span>You have unsaved changes</span>
                                    </span>
                                    <div className={styles.floatingActions}>
                                        <motion.button
                                            type="button"
                                            className={styles.cancelBtn}
                                            onClick={() => setIsDiscardModalOpen(true)}
                                            disabled={isSaving}
                                            whileHover={shouldReduceMotion || isSaving ? undefined : { scale: 1.02 }}
                                            whileTap={shouldReduceMotion || isSaving ? undefined : { scale: 0.97 }}
                                            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                                        >
                                            Discard
                                        </motion.button>
                                        <motion.button
                                            type="button"
                                            className={styles.saveBtn}
                                            onClick={handleSave}
                                            disabled={isSaving}
                                            whileHover={shouldReduceMotion || isSaving ? undefined : { scale: 1.02 }}
                                            whileTap={shouldReduceMotion || isSaving ? undefined : { scale: 0.97 }}
                                            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                                        >
                                            {isSaving ? 'Saving...' : 'Save Changes'}
                                        </motion.button>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </motion.div>
                )}
            </AnimatePresence>

            <ConfirmModal
                isOpen={isDiscardModalOpen}
                title="Discard unsaved changes?"
                description="Your medical info edits haven't been saved yet. Discarding will restore your last saved details."
                tone="danger"
                cancelLabel="Keep Editing"
                confirmLabel="Discard"
                onConfirm={handleConfirmDiscard}
                onClose={() => setIsDiscardModalOpen(false)}
            />
        </div>
    );
};
