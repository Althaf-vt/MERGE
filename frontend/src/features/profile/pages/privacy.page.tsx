import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../../shared/components/motion';
import { ConfirmModal } from '../../../shared/components/ui/modal/confirm-modal.component';
import { PageHeader } from '../../../shared/components/ui/page-header/page-header.component';
import { SkeletonDetailLayout } from '../../../shared/components/ui/skeleton/skeleton-presets.component';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { toast } from '../../../shared/utils/toast.util';
import { useGetProfileQuery, useUpdatePrivacySettingsMutation } from '../api/profile.api';
import type { PrivacyFormData } from '../types/profile.types';
import styles from './privacy.module.css';

type PrivacyTabKey = 'visibility' | 'discovery' | 'safety';

const PRIVACY_TABS: readonly { key: PrivacyTabKey; label: string }[] = [
    { key: 'visibility', label: 'Visibility' },
    { key: 'discovery', label: 'Discovery & Photos' },
    { key: 'safety', label: 'Safety Tips' },
];

export const PrivacyPage: React.FC = () => {
    const shouldReduceMotion = useReducedMotion();
    const { data: profileResponse, isLoading: isLoadingProfile } = useGetProfileQuery();
    const [updatePrivacySettings, { isLoading: isSaving }] = useUpdatePrivacySettingsMutation();

    const [activeTab, setActiveTab] = useState<PrivacyTabKey>('visibility');
    const [hoveredTab, setHoveredTab] = useState<PrivacyTabKey | null>(null);
    const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);
    const [initialData, setInitialData] = useState<PrivacyFormData | null>(null);

    const [formData, setFormData] = useState<PrivacyFormData>({
        outnessLevel: 3,
        showAge: true,
        showOccupation: true,
        blurPhotos: false,
        profileVisibility: 'VISIBLE',
    });
    const [prevProfileResponse, setPrevProfileResponse] = useState<typeof profileResponse | undefined>(undefined);

    if (profileResponse !== prevProfileResponse) {
        setPrevProfileResponse(profileResponse);
        const privacy = profileResponse?.data?.privacySettings;
        const profile = profileResponse?.data?.profile;

        if (profileResponse?.data) {
            const mapped: PrivacyFormData = {
                outnessLevel: profile?.outnessLevel ?? 3,
                showAge: privacy?.showAge ?? true,
                showOccupation: privacy?.showOccupation ?? true,
                blurPhotos: privacy?.blurPhotos ?? false,
                profileVisibility: privacy?.profileVisibility ?? 'VISIBLE',
            };
            setFormData(mapped);
            setInitialData(mapped);
        }
    }

    const isDirty = Boolean(initialData) && JSON.stringify(formData) !== JSON.stringify(initialData);

    const handleSave = async () => {
        if (!isDirty) return;
        try {
            await updatePrivacySettings(formData).unwrap();
            setInitialData({ ...formData });
            toast.notify('Privacy settings updated successfully.', 'success');
        } catch (err: unknown) {
            toast.notify(getErrorMessage(err, 'Failed to update privacy settings.'), 'error');
        }
    };

    const handleConfirmDiscard = () => {
        if (initialData) {
            setFormData(initialData);
        }
        setIsDiscardModalOpen(false);
        toast.notify('Unsaved privacy changes discarded.', 'info');
    };

    const isHidden = formData.profileVisibility === 'HIDDEN';
    const isPaused = formData.profileVisibility === 'PAUSED';

    const handleDiscoveryToggle = (type: 'HIDE' | 'PAUSE') => {
        if (type === 'HIDE') {
            setFormData((prev) => ({
                ...prev,
                profileVisibility: prev.profileVisibility === 'HIDDEN' ? 'VISIBLE' : 'HIDDEN',
            }));
        } else if (type === 'PAUSE') {
            if (isHidden) return;
            setFormData((prev) => ({
                ...prev,
                profileVisibility: prev.profileVisibility === 'PAUSED' ? 'VISIBLE' : 'PAUSED',
            }));
        }
    };

    const renderSpringSwitch = (checked: boolean, label: string, onToggle: () => void, disabled = false) => (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            onClick={onToggle}
            className={`${styles.toggleSwitch} ${checked ? styles.toggleSwitchActive : ''}`}
        >
            <motion.span
                className={styles.toggleKnob}
                initial={false}
                animate={{ x: checked ? 18 : 0 }}
                transition={shouldReduceMotion ? { duration: 0.01 } : { type: 'spring', stiffness: 400, damping: 34 }}
                aria-hidden="true"
            />
        </button>
    );

    if (isLoadingProfile) {
        return (
            <div className={styles.pageContainer}>
                <PageHeader title="Privacy" />
                <SkeletonDetailLayout tone="brand" />
            </div>
        );
    }

    return (
        <div className={styles.pageContainer}>
            <PageHeader
                title="Privacy"
                badge={
                    isDirty ? (
                        <span className={styles.unsavedPill}>
                            <span className={styles.unsavedDot} aria-hidden="true" />
                            Unsaved changes
                        </span>
                    ) : undefined
                }
            />

            <motion.div
                initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: shouldReduceMotion ? 0.01 : 0.28, ease: SILK_EASE }}
                className={styles.overviewCard}
            >
                <div className={styles.pillWrap}>
                    <span className={styles.overviewPillPurple}>Outness: Level {formData.outnessLevel}</span>
                    <span className={formData.showAge ? styles.overviewPillPurple : styles.overviewPillGray}>
                        {formData.showAge ? 'Age Visible' : 'Age Hidden'}
                    </span>
                    <span
                        className={
                            formData.profileVisibility === 'VISIBLE'
                                ? styles.overviewPillPurple
                                : styles.overviewPillGray
                        }
                    >
                        {formData.profileVisibility === 'VISIBLE'
                            ? 'Discovery Active'
                            : formData.profileVisibility === 'PAUSED'
                              ? 'Discovery Paused'
                              : 'Profile Hidden'}
                    </span>
                    <span className={formData.showOccupation ? styles.overviewPillPurple : styles.overviewPillGray}>
                        {formData.showOccupation ? 'Occupation Visible' : 'Occupation Hidden'}
                    </span>
                    <span className={formData.blurPhotos ? styles.overviewPillGray : styles.overviewPillPurple}>
                        {formData.blurPhotos ? 'Photos Blurred' : 'Photos Visible'}
                    </span>
                </div>
            </motion.div>

            <div className={styles.tabsRow}>
                <nav
                    className={styles.tabs}
                    role="tablist"
                    aria-label="Privacy sections"
                    onMouseLeave={() => setHoveredTab(null)}
                >
                    {PRIVACY_TABS.map((tab) => {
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
                                        layoutId="privacy-hover-pill"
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
                                        layoutId="privacy-active-pill"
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
                {activeTab === 'visibility' && (
                    <motion.section
                        key="visibility"
                        role="tabpanel"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                        className={styles.card}
                    >
                        <div className={styles.cardHeader}>
                            <h2 className={styles.cardTitle}>Visibility Settings</h2>
                        </div>

                        <div className={styles.fieldSection}>
                            <div className={styles.labelRow}>
                                <label htmlFor="outnessRange">Outness Level</label>
                                <span className={styles.accentBadge}>Level {formData.outnessLevel}</span>
                            </div>
                            <div className={styles.rangeTrackWrap}>
                                <input
                                    id="outnessRange"
                                    type="range"
                                    min="1"
                                    max="5"
                                    value={formData.outnessLevel}
                                    onChange={(e) =>
                                        setFormData((p) => ({ ...p, outnessLevel: Number(e.target.value) }))
                                    }
                                    className={styles.rangeInput}
                                />
                                <div className={styles.sliderLabels}>
                                    <span>Closeted</span>
                                    <span>Fully Out</span>
                                </div>
                            </div>
                        </div>

                        <div className={styles.divider} />

                        <div className={styles.toggleRow}>
                            <span className={styles.toggleLabel}>Show Age</span>
                            {renderSpringSwitch(formData.showAge, 'Show Age', () =>
                                setFormData((p) => ({ ...p, showAge: !p.showAge })),
                            )}
                        </div>
                        <div className={styles.toggleRow}>
                            <span className={styles.toggleLabel}>Show Occupation</span>
                            {renderSpringSwitch(formData.showOccupation, 'Show Occupation', () =>
                                setFormData((p) => ({ ...p, showOccupation: !p.showOccupation })),
                            )}
                        </div>
                    </motion.section>
                )}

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
                            <h2 className={styles.cardTitle}>Discovery & Photo Privacy</h2>
                        </div>
                        <div className={styles.discoveryGrid}>
                            <div className={`${styles.discoveryBox} ${isHidden ? styles.discoveryBoxActive : ''}`}>
                                <div className={styles.discoveryHeader}>
                                    <strong>Hide Profile</strong>
                                    {renderSpringSwitch(isHidden, 'Hide Profile', () => handleDiscoveryToggle('HIDE'))}
                                </div>
                                <p>Completely invisible to everyone in discovery.</p>
                            </div>

                            <div className={`${styles.discoveryBox} ${isPaused ? styles.discoveryBoxActive : ''}`}>
                                <div className={styles.discoveryHeader}>
                                    <strong>Pause Discovery</strong>
                                    {renderSpringSwitch(
                                        isPaused,
                                        'Pause Discovery',
                                        () => handleDiscoveryToggle('PAUSE'),
                                        isHidden,
                                    )}
                                </div>
                                <p>Keep existing matches while pausing new ones.</p>
                            </div>

                            <div
                                className={`${styles.discoveryBox} ${
                                    formData.blurPhotos ? styles.discoveryBoxActive : ''
                                }`}
                            >
                                <div className={styles.discoveryHeader}>
                                    <strong>Blur Photos Until Match</strong>
                                    {renderSpringSwitch(formData.blurPhotos, 'Blur Photos Until Match', () =>
                                        setFormData((p) => ({ ...p, blurPhotos: !p.blurPhotos })),
                                    )}
                                </div>
                                <p>Require an approved connection to view photos clearly.</p>
                            </div>
                        </div>
                    </motion.section>
                )}

                {activeTab === 'safety' && (
                    <motion.section
                        key="safety"
                        role="tabpanel"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                        className={styles.card}
                    >
                        <div className={styles.cardHeader}>
                            <h2 className={styles.cardTitle}>Safety & Privacy Tips</h2>
                        </div>
                        <ul className={styles.tipsList}>
                            <li>
                                <span className={styles.tipCheck} aria-hidden="true">
                                    ✓
                                </span>
                                <span>Keep conversations on the platform until you feel completely safe.</span>
                            </li>
                            <li>
                                <span className={styles.tipCheck} aria-hidden="true">
                                    ✓
                                </span>
                                <span>Use the Report feature if anyone makes you uncomfortable.</span>
                            </li>
                            <li>
                                <span className={styles.tipCheck} aria-hidden="true">
                                    ✓
                                </span>
                                <span>Never share financial information or exact home addresses.</span>
                            </li>
                            <li>
                                <span className={styles.tipCheck} aria-hidden="true">
                                    ✓
                                </span>
                                <span>Look for photo-verified badges when getting to know new matches.</span>
                            </li>
                        </ul>
                    </motion.section>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {(isDirty || isSaving) && (
                    <motion.div
                        key="privacy-floating-bar"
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
                                {isSaving ? 'Saving...' : 'Save Settings'}
                            </motion.button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            <ConfirmModal
                isOpen={isDiscardModalOpen}
                title="Discard unsaved changes?"
                description="Your privacy edits haven't been saved yet. Discarding will restore your last saved settings."
                tone="danger"
                cancelLabel="Keep Editing"
                confirmLabel="Discard"
                onConfirm={handleConfirmDiscard}
                onClose={() => setIsDiscardModalOpen(false)}
            />
        </div>
    );
};
