import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { ConfirmModal } from '../../../shared/components/ui/modal/confirm-modal.component';
import { Modal } from '../../../shared/components/ui/modal/modal.component';
import { PageHeader } from '../../../shared/components/ui/page-header/page-header.component';
import { SkeletonDetailLayout } from '../../../shared/components/ui/skeleton/skeleton-presets.component';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { toast } from '../../../shared/utils/toast.util';
import { useGetProfileQuery, useSaveUserFullPreferencesMutation } from '../api/profile.api';
import {
    ADOPTION_PREFERENCE_OPTIONS,
    GENDER_ORIENTATION_OPTIONS,
    HEALTH_CATEGORIES,
    HEALTH_OPTION_VALUES,
    RELATIONSHIP_INTENT_OPTIONS,
} from '../constants/preference-form.constants';
import type { HealthPreferenceKey, PreferencesFormData, UpdateFullPreferencesRequest } from '../types/profile.types';
import styles from './user-preferences.module.css';

type PreferencesTabKey = 'discovery' | 'relationship' | 'health';

const PREFERENCES_TABS: readonly { key: PreferencesTabKey; label: string }[] = [
    { key: 'discovery', label: 'Discovery' },
    { key: 'relationship', label: 'Relationship' },
    { key: 'health', label: 'Health' },
];

const DEFAULT_PREFERENCES_FORM: PreferencesFormData = {
    preferredGender: [],
    preferredAgeMin: 18,
    preferredAgeMax: 45,
    relationshipGoals: 'LONG_TERM_RELATIONSHIP',
    openToAdoptionState: 'maybe',
    diabeteBpPreference: 'no_preference',
    fertilityPreference: 'no_preference',
    geneticPreference: 'no_preference',
    infectiousPreference: 'no_preference',
    disablilityPreferece: 'no_preference',
};

export const UserPreferencesPage: React.FC = () => {
    const shouldReduceMotion = useReducedMotion();
    const { data: profileResponse, isLoading: isLoadingProfile } = useGetProfileQuery();
    const [savePreferences, { isLoading: isSaving }] = useSaveUserFullPreferencesMutation();

    const [activeTab, setActiveTab] = useState<PreferencesTabKey>('discovery');
    const [hoveredTab, setHoveredTab] = useState<PreferencesTabKey | null>(null);
    const [isResetModalOpen, setIsResetModalOpen] = useState(false);
    const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);

    const [initialData, setInitialData] = useState<PreferencesFormData | null>(null);
    const [formData, setFormData] = useState<PreferencesFormData>(DEFAULT_PREFERENCES_FORM);
    const [prevProfileResponse, setPrevProfileResponse] = useState<typeof profileResponse | undefined>(undefined);

    if (profileResponse !== prevProfileResponse) {
        setPrevProfileResponse(profileResponse);
        if (profileResponse?.data) {
            const pref = profileResponse.data.preference || profileResponse.data.preferences;

            if (pref) {
                let adoptionVal = 'maybe';
                if (pref.openToAdoption === true) adoptionVal = 'true';
                if (pref.openToAdoption === false) adoptionVal = 'false';

                const resolvedGoals = Array.isArray(pref.relationshipGoals)
                    ? pref.relationshipGoals[0] || 'LONG_TERM_RELATIONSHIP'
                    : pref.relationShipGoals || pref.relationshipGoals || 'LONG_TERM_RELATIONSHIP';

                const mapped: PreferencesFormData = {
                    preferredGender: pref.preferredGender || ['Women', 'Non-Binary'],
                    preferredAgeMin: pref.preferredAgeMin ?? 18,
                    preferredAgeMax: pref.prefferedAgeMax ?? pref.preferredAgeMax ?? 45,
                    relationshipGoals: resolvedGoals,
                    openToAdoptionState: adoptionVal,
                    diabeteBpPreference: pref.diabeteBpPreference || 'no_preference',
                    fertilityPreference: pref.fertilityPreference || 'no_preference',
                    geneticPreference: pref.geneticPreference || 'no_preference',
                    infectiousPreference: pref.infectiousPreference || 'no_preference',
                    disablilityPreferece: pref.disablilityPreferece || 'no_preference',
                };
                setFormData(mapped);
                setInitialData(mapped);
            } else {
                setInitialData({ ...DEFAULT_PREFERENCES_FORM });
            }
        }
    }

    const getNormalizedString = (data: PreferencesFormData | null) => {
        if (!data) return '';
        return JSON.stringify({
            ...data,
            preferredGender: [...data.preferredGender].sort(),
        });
    };

    const isDirty = Boolean(initialData) && getNormalizedString(formData) !== getNormalizedString(initialData);

    const toggleGender = (item: string) => {
        setFormData((prev) => {
            const exists = prev.preferredGender.includes(item);
            const updated = exists ? prev.preferredGender.filter((g) => g !== item) : [...prev.preferredGender, item];
            return { ...prev, preferredGender: updated };
        });
    };

    const handleHealthChange = (key: HealthPreferenceKey, value: string) => {
        setFormData((prev) => ({ ...prev, [key]: value }));
    };

    const handleSave = async () => {
        if (!isDirty) return;
        if (formData.preferredGender.length === 0) {
            setActiveTab('discovery');
            toast.notify('Please select at least one identity in "I\'m looking for".', 'error');
            return;
        }

        const payload: UpdateFullPreferencesRequest = {
            preferredGender: formData.preferredGender,
            preferredAgeMin: Number(formData.preferredAgeMin),
            preferredAgeMax: Number(formData.preferredAgeMax),
            relationshipGoals: formData.relationshipGoals,
            diabeteBpPreference: formData.diabeteBpPreference,
            fertilityPreference: formData.fertilityPreference,
            geneticPreference: formData.geneticPreference,
            infectiousPreference: formData.infectiousPreference,
            disablilityPreferece: formData.disablilityPreferece,
            openToAdoption:
                formData.openToAdoptionState === 'maybe' ? undefined : formData.openToAdoptionState === 'true',
        };

        try {
            await savePreferences(payload).unwrap();
            setInitialData({ ...formData });
            toast.notify('Preferences saved successfully.', 'success');
        } catch (err: unknown) {
            toast.notify(getErrorMessage(err, 'Failed to update preferences.'), 'error');
        }
    };

    const handleConfirmReset = () => {
        if (initialData) {
            setFormData(initialData);
        }
        setIsResetModalOpen(false);
        toast.notify('Unsaved preference changes discarded.', 'info');
    };

    const renderIcon = (type: string) => {
        switch (type) {
            case 'activity':
                return (
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                    </svg>
                );
            case 'heart':
                return (
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                    </svg>
                );
            case 'git-commit':
                return (
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="12" cy="12" r="4" />
                        <line x1="1.05" y1="12" x2="7" y2="12" />
                        <line x1="17.01" y1="12" x2="22.96" y2="12" />
                    </svg>
                );
            case 'shield':
                return (
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                );
            default:
                return (
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                        <circle cx="8.5" cy="7" r="4" />
                        <polyline points="17 11 19 13 23 9" />
                    </svg>
                );
        }
    };

    const selectedIntentLabel =
        RELATIONSHIP_INTENT_OPTIONS.find((opt) => opt.value === formData.relationshipGoals)?.label ?? 'Not set';
    const selectedAdoptionLabel =
        ADOPTION_PREFERENCE_OPTIONS.find((opt) => opt.value === formData.openToAdoptionState)?.label ?? 'Flexible';

    const minPct = ((formData.preferredAgeMin - 18) / (80 - 18)) * 100;
    const maxPct = ((formData.preferredAgeMax - 18) / (80 - 18)) * 100;

    return (
        <div className={styles.pageContainer}>
            <PageHeader
                title="Preferences"
                badge={
                    isDirty ? (
                        <span className={styles.unsavedPill}>
                            <span className={styles.unsavedDot} aria-hidden="true" />
                            Unsaved changes
                        </span>
                    ) : undefined
                }
                actions={
                    <motion.button
                        type="button"
                        onClick={() => setIsSummaryModalOpen(true)}
                        whileHover={shouldReduceMotion ? undefined : { scale: 1.02 }}
                        whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                        className={styles.mobileSummaryBtn}
                    >
                        <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <line x1="4" y1="21" x2="4" y2="14" />
                            <line x1="4" y1="10" x2="4" y2="3" />
                            <line x1="12" y1="21" x2="12" y2="12" />
                            <line x1="12" y1="8" x2="12" y2="3" />
                            <line x1="20" y1="21" x2="20" y2="16" />
                            <line x1="20" y1="12" x2="20" y2="3" />
                            <line x1="1" y1="14" x2="7" y2="14" />
                            <line x1="9" y1="8" x2="15" y2="8" />
                            <line x1="17" y1="16" x2="23" y2="16" />
                        </svg>
                        <span>Summary</span>
                    </motion.button>
                }
            />

            <div className={styles.tabsRow}>
                <nav
                    className={styles.tabs}
                    role="tablist"
                    aria-label="Preference sections"
                    onMouseLeave={() => setHoveredTab(null)}
                >
                    {PREFERENCES_TABS.map((tab) => {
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
                                        layoutId="prefs-hover-pill"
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
                                        layoutId="prefs-active-pill"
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

            {isLoadingProfile ? (
                <SkeletonDetailLayout tone="brand" />
            ) : (
                <div className={styles.layoutGrid}>
                    <div className={styles.mainColumn}>
                        <AnimatePresence mode="wait">
                            {activeTab === 'discovery' && (
                                <motion.section
                                    key="discovery"
                                    role="tabpanel"
                                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                                    transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                                    className={styles.card}
                                >
                                    <div className={styles.cardHeader}>
                                        <h2 className={styles.cardTitle}>Discovery Preferences</h2>
                                    </div>

                                    <div className={styles.fieldSection}>
                                        <div className={styles.labelRow}>
                                            <label>Age Range</label>
                                            <span className={styles.accentBadge}>
                                                {formData.preferredAgeMin} – {formData.preferredAgeMax} yrs
                                            </span>
                                        </div>
                                        <div className={styles.rangeTrackWrap}>
                                            <div className={styles.rangeTrackBg}>
                                                <div
                                                    className={styles.rangeTrackFill}
                                                    style={{
                                                        left: `${minPct}%`,
                                                        width: `${Math.max(maxPct - minPct, 0)}%`,
                                                    }}
                                                />
                                            </div>
                                            <div className={styles.rangeSliders}>
                                                <input
                                                    type="range"
                                                    min="18"
                                                    max="80"
                                                    aria-label="Minimum age"
                                                    value={formData.preferredAgeMin}
                                                    onChange={(e) =>
                                                        setFormData((p) => ({
                                                            ...p,
                                                            preferredAgeMin: Math.min(
                                                                Number(e.target.value),
                                                                p.preferredAgeMax,
                                                            ),
                                                        }))
                                                    }
                                                    className={styles.rangeInput}
                                                />
                                                <input
                                                    type="range"
                                                    min="18"
                                                    max="80"
                                                    aria-label="Maximum age"
                                                    value={formData.preferredAgeMax}
                                                    onChange={(e) =>
                                                        setFormData((p) => ({
                                                            ...p,
                                                            preferredAgeMax: Math.max(
                                                                Number(e.target.value),
                                                                p.preferredAgeMin,
                                                            ),
                                                        }))
                                                    }
                                                    className={styles.rangeInput}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className={styles.fieldSection}>
                                        <label className={styles.sectionLabel}>I'm looking for</label>
                                        <div className={styles.pillWrap}>
                                            {GENDER_ORIENTATION_OPTIONS.map((item) => {
                                                const isSelected = formData.preferredGender.includes(item);
                                                return (
                                                    <motion.button
                                                        key={item}
                                                        type="button"
                                                        onClick={() => toggleGender(item)}
                                                        whileHover={shouldReduceMotion ? undefined : { scale: 1.03 }}
                                                        whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                                                        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                                                        className={`${styles.pillBtn} ${
                                                            isSelected ? styles.pillBtnActive : ''
                                                        }`}
                                                    >
                                                        {item}
                                                    </motion.button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </motion.section>
                            )}

                            {activeTab === 'relationship' && (
                                <motion.section
                                    key="relationship"
                                    role="tabpanel"
                                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                                    transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                                    className={styles.card}
                                >
                                    <div className={styles.cardHeader}>
                                        <h2 className={styles.cardTitle}>Relationship Preferences</h2>
                                    </div>

                                    <div className={styles.fieldSection}>
                                        <label className={styles.sectionLabel}>Intent</label>
                                        <div className={styles.intentGrid}>
                                            {RELATIONSHIP_INTENT_OPTIONS.map((intent) => {
                                                const isSelected = formData.relationshipGoals === intent.value;
                                                return (
                                                    <motion.button
                                                        key={intent.value}
                                                        type="button"
                                                        onClick={() =>
                                                            setFormData((p) => ({
                                                                ...p,
                                                                relationshipGoals: intent.value,
                                                            }))
                                                        }
                                                        whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                                                        whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                                                        transition={{ duration: 0.18, ease: EXPO_EASE }}
                                                        className={`${styles.intentCard} ${
                                                            isSelected ? styles.intentCardActive : ''
                                                        }`}
                                                    >
                                                        <div className={styles.intentHeader}>
                                                            <strong>{intent.label}</strong>
                                                            {isSelected && (
                                                                <span className={styles.intentCheck} aria-hidden="true">
                                                                    <svg
                                                                        width="12"
                                                                        height="12"
                                                                        viewBox="0 0 24 24"
                                                                        fill="none"
                                                                        stroke="currentColor"
                                                                        strokeWidth="3"
                                                                    >
                                                                        <polyline points="20 6 9 17 4 12" />
                                                                    </svg>
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p>{intent.desc}</p>
                                                    </motion.button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className={styles.fieldSection}>
                                        <label className={styles.sectionLabel}>Open to Adoption / Kids?</label>
                                        <div
                                            className={styles.segmentedControl}
                                            role="radiogroup"
                                            aria-label="Open to Adoption or Kids"
                                        >
                                            {ADOPTION_PREFERENCE_OPTIONS.map((opt) => {
                                                const isSelected = formData.openToAdoptionState === opt.value;
                                                return (
                                                    <button
                                                        key={opt.value}
                                                        type="button"
                                                        role="radio"
                                                        aria-checked={isSelected}
                                                        onClick={() =>
                                                            setFormData((p) => ({
                                                                ...p,
                                                                openToAdoptionState: opt.value,
                                                            }))
                                                        }
                                                        className={`${styles.segmentBtn} ${
                                                            isSelected ? styles.segmentBtnActive : ''
                                                        }`}
                                                    >
                                                        {isSelected && (
                                                            <motion.span
                                                                layoutId="prefs-adoption-pill"
                                                                className={styles.segmentActivePill}
                                                                transition={
                                                                    shouldReduceMotion
                                                                        ? { duration: 0.01 }
                                                                        : {
                                                                              type: 'spring',
                                                                              stiffness: 340,
                                                                              damping: 28,
                                                                          }
                                                                }
                                                            />
                                                        )}
                                                        <span className={styles.segmentLabel}>{opt.label}</span>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </motion.section>
                            )}

                            {activeTab === 'health' && (
                                <motion.section
                                    key="health"
                                    role="tabpanel"
                                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                                    transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                                    className={styles.card}
                                >
                                    <div className={styles.cardHeader}>
                                        <h2 className={styles.cardTitle}>Health & Medical Compatibility</h2>
                                    </div>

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
                                            Reflects your openness for match relevance — partner health details are
                                            self-declared.
                                        </span>
                                    </div>

                                    <div className={styles.healthList}>
                                        {HEALTH_CATEGORIES.map((cat) => {
                                            const categoryKey = cat.key as HealthPreferenceKey;
                                            return (
                                                <div key={cat.key} className={styles.healthCategory}>
                                                    <div className={styles.healthCategoryHeader}>
                                                        <span className={styles.healthIconBadge} aria-hidden="true">
                                                            {renderIcon(cat.icon)}
                                                        </span>
                                                        <h4>{cat.title}</h4>
                                                    </div>
                                                    <div className={styles.healthOptionsWrap}>
                                                        {HEALTH_OPTION_VALUES.map((opt) => {
                                                            const active = formData[categoryKey] === opt.value;
                                                            return (
                                                                <motion.button
                                                                    key={opt.value}
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleHealthChange(categoryKey, opt.value)
                                                                    }
                                                                    whileTap={
                                                                        shouldReduceMotion ? undefined : { scale: 0.96 }
                                                                    }
                                                                    className={`${styles.optionChip} ${
                                                                        active ? styles.optionChipActive : ''
                                                                    }`}
                                                                >
                                                                    {opt.label}
                                                                </motion.button>
                                                            );
                                                        })}
                                                    </div>
                                                    {'subtext' in cat && (
                                                        <p className={styles.subtext}>{cat.subtext}</p>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </motion.section>
                            )}
                        </AnimatePresence>
                    </div>

                    <motion.aside
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.3, delay: 0.04, ease: SILK_EASE }}
                        className={styles.sidebarColumn}
                    >
                        <div className={styles.sideCard}>
                            <h3 className={styles.sideCardTitle}>Active Summary</h3>
                            <div className={styles.summaryRows}>
                                <div className={styles.summaryRow}>
                                    <span className={styles.summaryLabel}>Age Range</span>
                                    <strong className={styles.summaryValue}>
                                        {formData.preferredAgeMin} – {formData.preferredAgeMax}
                                    </strong>
                                </div>
                                <div className={styles.summaryRow}>
                                    <span className={styles.summaryLabel}>Intent</span>
                                    <strong className={styles.summaryValue}>{selectedIntentLabel}</strong>
                                </div>
                                <div className={styles.summaryRow}>
                                    <span className={styles.summaryLabel}>Adoption / Kids</span>
                                    <strong className={styles.summaryValue}>{selectedAdoptionLabel}</strong>
                                </div>
                            </div>

                            {formData.preferredGender.length > 0 && (
                                <div className={styles.activeTagWrap}>
                                    {formData.preferredGender.map((g) => (
                                        <span key={g} className={styles.activeTag}>
                                            {g}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </motion.aside>
                </div>
            )}

            <AnimatePresence>
                {(isDirty || isSaving) && (
                    <motion.div
                        key="prefs-floating-bar"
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
                                className={styles.resetBtn}
                                onClick={() => setIsResetModalOpen(true)}
                                disabled={isSaving}
                                whileHover={shouldReduceMotion || isSaving ? undefined : { scale: 1.02 }}
                                whileTap={shouldReduceMotion || isSaving ? undefined : { scale: 0.97 }}
                                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                            >
                                Reset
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
                                {isSaving ? 'Saving...' : 'Save Preferences'}
                            </motion.button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <ConfirmModal
                isOpen={isResetModalOpen}
                title="Reset unsaved changes?"
                description="Your preference edits haven't been saved yet. Resetting will restore your last saved preferences."
                tone="danger"
                cancelLabel="Keep Editing"
                confirmLabel="Reset"
                onConfirm={handleConfirmReset}
                onClose={() => setIsResetModalOpen(false)}
            />

            <Modal
                isOpen={isSummaryModalOpen}
                onClose={() => setIsSummaryModalOpen(false)}
                size="sm"
                ariaLabel="Active Summary"
            >
                <div className={styles.summaryModalBody}>
                    <h3 className={styles.sideCardTitle}>Active Summary</h3>
                    <div className={styles.summaryRows}>
                        <div className={styles.summaryRow}>
                            <span className={styles.summaryLabel}>Age Range</span>
                            <strong className={styles.summaryValue}>
                                {formData.preferredAgeMin} – {formData.preferredAgeMax}
                            </strong>
                        </div>
                        <div className={styles.summaryRow}>
                            <span className={styles.summaryLabel}>Intent</span>
                            <strong className={styles.summaryValue}>{selectedIntentLabel}</strong>
                        </div>
                        <div className={styles.summaryRow}>
                            <span className={styles.summaryLabel}>Adoption / Kids</span>
                            <strong className={styles.summaryValue}>{selectedAdoptionLabel}</strong>
                        </div>
                    </div>

                    {formData.preferredGender.length > 0 && (
                        <div className={styles.activeTagWrap}>
                            {formData.preferredGender.map((g) => (
                                <span key={g} className={styles.activeTag}>
                                    {g}
                                </span>
                            ))}
                        </div>
                    )}
                </div>
            </Modal>
        </div>
    );
};
