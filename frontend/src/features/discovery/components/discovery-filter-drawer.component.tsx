import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { SelectDropdown } from '../../../shared/components/ui/select-dropdown/select-dropdown.component';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import { usePublicSettings } from '../../../shared/hooks/use-public-settings.hook';
import { GLOBAL_LOCATION_DATA } from '../../onboarding/constants/location-data.constant';
import {
    DISCOVERY_ADOPTION_OPTIONS,
    DISCOVERY_DIET_OPTIONS,
    DISCOVERY_DRINKING_OPTIONS,
    DISCOVERY_EDUCATION_OPTIONS,
    DISCOVERY_FILTER_BOUNDS,
    DISCOVERY_GENDER_OPTIONS,
    DISCOVERY_IMMIGRATION_OPTIONS,
    DISCOVERY_INCOME_OPTIONS,
    DISCOVERY_LOCKED_DEEP_COMPATIBILITY_SECTIONS,
    DISCOVERY_OUTNESS_LEVELS,
    DISCOVERY_RADIUS_OPTIONS,
    DISCOVERY_RELATIONSHIP_GOAL_OPTIONS,
    DISCOVERY_SMOKING_OPTIONS,
} from '../constants/discovery.constants';
import type { DiscoveryChipOption, DiscoveryFilterDrawerProps, DiscoveryFilters } from '../types/discovery.types';
import {
    sanitizeAppliedDiscoveryFilters,
    toDiscoveryChipOptions,
    toggleDiscoveryFilterValue,
} from '../utils/discovery-filter.util';
import styles from './discovery-filter-drawer.module.css';

export const DiscoveryFilterDrawer: React.FC<DiscoveryFilterDrawerProps> = (props) => {
    const reduced = useReducedMotion();

    return (
        <AnimatePresence>
            {props.isOpen && (
                <DiscoveryFilterDrawerContent key="discovery-filter-drawer" reduced={!!reduced} {...props} />
            )}
        </AnimatePresence>
    );
};

const DiscoveryFilterDrawerContent: React.FC<DiscoveryFilterDrawerProps & { reduced: boolean }> = ({
    isOpen,
    onClose,
    currentFilters,
    baselineFilters,
    hasAdvancedFilters = false,
    onApplyFilters,
    reduced,
}) => {
    const navigate = useNavigate();
    const { publicSettings } = usePublicSettings();
    const platformName = publicSettings?.platformName?.trim() || 'MERGE';
    const subscriptionsEnabled = publicSettings?.subscriptionsEnabled ?? true;
    const allowSubscriptionPurchases = publicSettings?.allowSubscriptionPurchases ?? true;
    const canPurchaseSubscriptions = subscriptionsEnabled && allowSubscriptionPurchases;
    const [draft, setDraft] = useState<DiscoveryFilters>(currentFilters);

    useEffect(() => {
        if (!isOpen) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, onClose]);

    const countries = useMemo(() => Object.keys(GLOBAL_LOCATION_DATA), []);
    const states = useMemo(() => {
        if (!draft.country || !GLOBAL_LOCATION_DATA[draft.country]) return [];
        return Object.keys(GLOBAL_LOCATION_DATA[draft.country]);
    }, [draft.country]);
    const cities = useMemo(() => {
        if (!draft.country || !draft.state) return [];
        return GLOBAL_LOCATION_DATA[draft.country]?.[draft.state] ?? [];
    }, [draft.country, draft.state]);

    const educationOptions = useMemo(() => toDiscoveryChipOptions(DISCOVERY_EDUCATION_OPTIONS), []);
    const incomeOptions = useMemo(() => toDiscoveryChipOptions(DISCOVERY_INCOME_OPTIONS), []);

    const ageMin = draft.ageMin ?? DISCOVERY_FILTER_BOUNDS.DEFAULT_AGE_MIN;
    const ageMax = draft.ageMax ?? DISCOVERY_FILTER_BOUNDS.DEFAULT_AGE_MAX;
    const ageSpan = DISCOVERY_FILTER_BOUNDS.MAX_AGE - DISCOVERY_FILTER_BOUNDS.MIN_AGE;
    const ageFillLeftPercent = ((ageMin - DISCOVERY_FILTER_BOUNDS.MIN_AGE) / ageSpan) * 100;
    const ageFillRightPercent = 100 - ((ageMax - DISCOVERY_FILTER_BOUNDS.MIN_AGE) / ageSpan) * 100;

    const handleReset = () => {
        setDraft(
            baselineFilters ?? {
                isGlobal: false,
                radiusKm: DISCOVERY_FILTER_BOUNDS.DEFAULT_RADIUS_KM,
                ageMin: DISCOVERY_FILTER_BOUNDS.DEFAULT_AGE_MIN,
                ageMax: DISCOVERY_FILTER_BOUNDS.DEFAULT_AGE_MAX,
                hasPhotosOnly: false,
            },
        );
    };

    const handleApply = () => {
        onApplyFilters(sanitizeAppliedDiscoveryFilters(draft, hasAdvancedFilters));
        onClose();
    };

    const handleUpgradeClick = () => {
        if (!canPurchaseSubscriptions) return;
        onClose();
        navigate(APP_ROUTES.PROFILE.BILLING);
    };

    const handleHeightChange = (key: 'heightMinCm' | 'heightMaxCm', rawValue: string) => {
        if (!rawValue.trim()) {
            setDraft((prev) => ({ ...prev, [key]: undefined }));
            return;
        }
        const parsed = Number(rawValue);
        if (!Number.isNaN(parsed)) {
            setDraft((prev) => ({ ...prev, [key]: parsed }));
        }
    };

    const renderChipField = <T extends string>(
        label: string,
        options: ReadonlyArray<DiscoveryChipOption<T>>,
        selected: T[] | undefined,
        onToggle: (value: T) => void,
    ) => (
        <div className={styles.fieldStack}>
            <span className={styles.fieldLabel}>{label}</span>
            <div className={styles.chipGroup}>
                {options.map((option) => {
                    const isActive = Boolean(selected?.includes(option.value));
                    return (
                        <motion.button
                            key={option.value}
                            type="button"
                            whileTap={reduced ? undefined : { scale: 0.96 }}
                            className={`${styles.chipButton} ${isActive ? styles.chipButtonActive : ''}`}
                            onClick={() => onToggle(option.value)}
                        >
                            {option.label}
                        </motion.button>
                    );
                })}
            </div>
        </div>
    );

    return (
        <motion.div
            className={styles.drawerOverlay}
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-labelledby="discovery-filter-title"
            initial={reduced ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.24, ease: SILK_EASE }}
        >
            <motion.div
                className={styles.drawerPanel}
                onClick={(e) => e.stopPropagation()}
                initial={reduced ? false : { x: '100%' }}
                animate={{ x: 0 }}
                exit={reduced ? { opacity: 0 } : { x: '100%' }}
                transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 32, mass: 0.85 }}
            >
                <div className={styles.drawerHeader}>
                    <div className={styles.headerTitleWrapper}>
                        <h2 id="discovery-filter-title" className={styles.title}>
                            Filters
                        </h2>
                        <span className={styles.subtitle}>Refine your discovery preferences</span>
                    </div>
                    <motion.button
                        type="button"
                        className={styles.closeButton}
                        onClick={onClose}
                        aria-label="Close filters"
                        whileHover={reduced ? undefined : { scale: 1.08 }}
                        whileTap={reduced ? undefined : { scale: 0.92 }}
                    >
                        <svg
                            width="16"
                            height="16"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </motion.button>
                </div>

                <div className={styles.drawerBody}>
                    <motion.section
                        className={styles.filterSection}
                        initial={reduced ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: 0.05, ease: EXPO_EASE }}
                    >
                        <div className={styles.sectionHeader}>
                            <h3 className={styles.sectionTitle}>Discovery Scope</h3>
                            <AnimatePresence mode="wait" initial={false}>
                                <motion.span
                                    key={draft.isGlobal ? 'worldwide' : 'local'}
                                    initial={reduced ? false : { opacity: 0, y: 4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                                    transition={{ duration: 0.18, ease: SILK_EASE }}
                                    className={`${styles.scopeBadge} ${!draft.isGlobal ? styles.scopeBadgeInactive : ''}`}
                                >
                                    {draft.isGlobal ? 'Worldwide' : 'Local Radius'}
                                </motion.span>
                            </AnimatePresence>
                        </div>

                        <div className={`${styles.cardControl} ${draft.isGlobal ? styles.cardControlActive : ''}`}>
                            <div className={styles.controlText}>
                                <label htmlFor="global-discovery-toggle" className={styles.controlLabel}>
                                    Global Vector Matching
                                </label>
                                <p className={styles.controlDescription}>
                                    Discover compatible profiles worldwide beyond local distance.
                                </p>
                            </div>
                            <label className={styles.switchWrapper}>
                                <input
                                    id="global-discovery-toggle"
                                    type="checkbox"
                                    className={styles.switchInput}
                                    checked={Boolean(draft.isGlobal)}
                                    onChange={(e) => setDraft((prev) => ({ ...prev, isGlobal: e.target.checked }))}
                                />
                                <span className={styles.switchSlider} />
                            </label>
                        </div>
                    </motion.section>

                    <AnimatePresence initial={false}>
                        {!draft.isGlobal && (
                            <motion.section
                                key="location-distance-section"
                                className={styles.filterSection}
                                initial={reduced ? false : { opacity: 0, y: -8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
                                transition={{ duration: reduced ? 0 : 0.24, ease: EXPO_EASE }}
                            >
                                <div className={styles.sectionHeader}>
                                    <h3 className={styles.sectionTitle}>Location & Distance</h3>
                                </div>

                                <div className={styles.fieldStack}>
                                    <label
                                        id="filter-radius-label"
                                        htmlFor="filter-radius"
                                        className={styles.fieldLabel}
                                    >
                                        Maximum Distance
                                    </label>
                                    <SelectDropdown
                                        id="filter-radius"
                                        ariaLabelledBy="filter-radius-label filter-radius"
                                        size="sm"
                                        value={String(draft.radiusKm ?? DISCOVERY_FILTER_BOUNDS.DEFAULT_RADIUS_KM)}
                                        options={DISCOVERY_RADIUS_OPTIONS.map((km) => ({
                                            value: String(km),
                                            label: `Within ${km} km`,
                                        }))}
                                        onChange={(val) => {
                                            if (!val) return;
                                            setDraft((prev) => ({
                                                ...prev,
                                                radiusKm: Number(val),
                                            }));
                                        }}
                                    />
                                </div>

                                <div className={styles.fieldStack}>
                                    <label
                                        id="filter-country-label"
                                        htmlFor="filter-country"
                                        className={styles.fieldLabel}
                                    >
                                        Country (Optional)
                                    </label>
                                    <SelectDropdown
                                        id="filter-country"
                                        ariaLabelledBy="filter-country-label filter-country"
                                        size="sm"
                                        value={draft.country ?? ''}
                                        options={countries.map((country) => ({ value: country, label: country }))}
                                        includeEmptyOption
                                        emptyOptionLabel="Any Country"
                                        onChange={(val) => {
                                            const country = val || undefined;
                                            setDraft((prev) => ({
                                                ...prev,
                                                country,
                                                state: undefined,
                                                city: undefined,
                                            }));
                                        }}
                                    />
                                </div>

                                <div className={styles.fieldGridTwo}>
                                    <div className={styles.fieldStack}>
                                        <label
                                            id="filter-state-label"
                                            htmlFor="filter-state"
                                            className={styles.fieldLabel}
                                        >
                                            State
                                        </label>
                                        <SelectDropdown
                                            id="filter-state"
                                            ariaLabelledBy="filter-state-label filter-state"
                                            size="sm"
                                            value={draft.state ?? ''}
                                            disabled={!draft.country}
                                            options={states.map((state) => ({ value: state, label: state }))}
                                            includeEmptyOption
                                            emptyOptionLabel="Any State"
                                            onChange={(val) => {
                                                const state = val || undefined;
                                                setDraft((prev) => ({
                                                    ...prev,
                                                    state,
                                                    city: undefined,
                                                }));
                                            }}
                                        />
                                    </div>

                                    <div className={styles.fieldStack}>
                                        <label
                                            id="filter-city-label"
                                            htmlFor="filter-city"
                                            className={styles.fieldLabel}
                                        >
                                            City
                                        </label>
                                        <SelectDropdown
                                            id="filter-city"
                                            ariaLabelledBy="filter-city-label filter-city"
                                            size="sm"
                                            value={draft.city ?? ''}
                                            disabled={!draft.state}
                                            options={cities.map((city) => ({ value: city, label: city }))}
                                            includeEmptyOption
                                            emptyOptionLabel="Any City"
                                            onChange={(val) =>
                                                setDraft((prev) => ({
                                                    ...prev,
                                                    city: val || undefined,
                                                }))
                                            }
                                        />
                                    </div>
                                </div>
                            </motion.section>
                        )}
                    </AnimatePresence>

                    <motion.section
                        className={styles.filterSection}
                        initial={reduced ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: 0.1, ease: EXPO_EASE }}
                    >
                        <div className={styles.sectionHeader}>
                            <h3 className={styles.sectionTitle}>Age Range</h3>
                            <motion.span
                                key={`${ageMin}-${ageMax}`}
                                initial={reduced ? false : { scale: 0.94, opacity: 0.7 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ duration: 0.16, ease: SILK_EASE }}
                                className={styles.sectionValue}
                            >
                                {ageMin} - {ageMax}
                            </motion.span>
                        </div>

                        <div className={styles.dualRangeWrapper}>
                            <div className={styles.dualRangeTrack}>
                                <div
                                    className={styles.dualRangeFill}
                                    style={{
                                        left: `${ageFillLeftPercent}%`,
                                        right: `${ageFillRightPercent}%`,
                                    }}
                                />
                                <input
                                    type="range"
                                    aria-label="Minimum age"
                                    min={DISCOVERY_FILTER_BOUNDS.MIN_AGE}
                                    max={DISCOVERY_FILTER_BOUNDS.MAX_AGE}
                                    value={ageMin}
                                    className={styles.rangeInput}
                                    onChange={(e) => {
                                        const nextMin = Math.min(Number(e.target.value), ageMax);
                                        setDraft((prev) => ({ ...prev, ageMin: nextMin }));
                                    }}
                                />
                                <input
                                    type="range"
                                    aria-label="Maximum age"
                                    min={DISCOVERY_FILTER_BOUNDS.MIN_AGE}
                                    max={DISCOVERY_FILTER_BOUNDS.MAX_AGE}
                                    value={ageMax}
                                    className={styles.rangeInput}
                                    onChange={(e) => {
                                        const nextMax = Math.max(Number(e.target.value), ageMin);
                                        setDraft((prev) => ({ ...prev, ageMax: nextMax }));
                                    }}
                                />
                            </div>
                        </div>
                    </motion.section>

                    <motion.section
                        className={styles.filterSection}
                        initial={reduced ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: 0.14, ease: EXPO_EASE }}
                    >
                        <div className={styles.sectionHeader}>
                            <h3 className={styles.sectionTitle}>Looking For</h3>
                            <AnimatePresence>
                                {(draft.preferredGenders?.length ?? 0) > 0 && (
                                    <motion.button
                                        key="clear-genders"
                                        type="button"
                                        className={styles.clearButton}
                                        onClick={() => setDraft((prev) => ({ ...prev, preferredGenders: [] }))}
                                        initial={reduced ? false : { opacity: 0, scale: 0.9 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                                        transition={{ duration: 0.16, ease: SILK_EASE }}
                                        whileHover={reduced ? undefined : { y: -1 }}
                                        whileTap={reduced ? undefined : { scale: 0.95 }}
                                    >
                                        Clear
                                    </motion.button>
                                )}
                            </AnimatePresence>
                        </div>
                        <p className={styles.helperText}>
                            Leave unselected to view all gender identities and orientations.
                        </p>
                        <div className={styles.chipGroup}>
                            {DISCOVERY_GENDER_OPTIONS.map((option) => {
                                const isActive = Boolean(draft.preferredGenders?.includes(option));
                                return (
                                    <motion.button
                                        key={option}
                                        type="button"
                                        whileHover={reduced ? undefined : { y: -1 }}
                                        whileTap={reduced ? undefined : { scale: 0.96 }}
                                        className={`${styles.chipButton} ${isActive ? styles.chipButtonActive : ''}`}
                                        onClick={() =>
                                            setDraft((prev) => ({
                                                ...prev,
                                                preferredGenders: toggleDiscoveryFilterValue(
                                                    prev.preferredGenders,
                                                    option,
                                                ),
                                            }))
                                        }
                                    >
                                        {option}
                                    </motion.button>
                                );
                            })}
                        </div>
                    </motion.section>

                    <motion.section
                        className={styles.filterSection}
                        initial={reduced ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: 0.18, ease: EXPO_EASE }}
                    >
                        <div className={styles.sectionHeader}>
                            <h3 className={styles.sectionTitle}>Relationship Intent</h3>
                        </div>
                        <div className={styles.chipGroup}>
                            {DISCOVERY_RELATIONSHIP_GOAL_OPTIONS.map((option) => {
                                const isActive = Boolean(draft.relationshipGoals?.includes(option.value));
                                return (
                                    <motion.button
                                        key={option.value}
                                        type="button"
                                        whileHover={reduced ? undefined : { y: -1 }}
                                        whileTap={reduced ? undefined : { scale: 0.96 }}
                                        className={`${styles.chipButton} ${isActive ? styles.chipButtonActive : ''}`}
                                        onClick={() =>
                                            setDraft((prev) => ({
                                                ...prev,
                                                relationshipGoals: toggleDiscoveryFilterValue(
                                                    prev.relationshipGoals,
                                                    option.value,
                                                ),
                                            }))
                                        }
                                    >
                                        {option.label}
                                    </motion.button>
                                );
                            })}
                        </div>
                    </motion.section>

                    <motion.section
                        className={styles.filterSection}
                        initial={reduced ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.35, delay: 0.22, ease: EXPO_EASE }}
                    >
                        <div className={styles.sectionHeader}>
                            <h3 className={styles.sectionTitle}>Minimum Outness Level</h3>
                            <span className={styles.sectionValue}>
                                {draft.minimumOutnessLevel ? `${draft.minimumOutnessLevel}+ / 5` : 'Any'}
                            </span>
                        </div>
                        <div className={styles.segmentedTrack}>
                            {[undefined, ...DISCOVERY_OUTNESS_LEVELS].map((level) => {
                                const isActive = draft.minimumOutnessLevel === level;
                                const label = level === undefined ? 'Any' : `${level}+`;
                                return (
                                    <button
                                        key={label}
                                        type="button"
                                        className={`${styles.segmentedItem} ${isActive ? styles.segmentedItemActive : ''}`}
                                        onClick={() =>
                                            setDraft((prev) => ({
                                                ...prev,
                                                minimumOutnessLevel: level,
                                            }))
                                        }
                                    >
                                        {isActive && (
                                            <motion.span
                                                layoutId="discovery-outness-active-pill"
                                                className={styles.segmentedActivePill}
                                                transition={
                                                    reduced
                                                        ? { duration: 0 }
                                                        : { type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }
                                                }
                                            />
                                        )}
                                        <span className={styles.segmentedLabel}>{label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </motion.section>

                    <section className={styles.filterSection}>
                        <div className={`${styles.cardControl} ${draft.hasPhotosOnly ? styles.cardControlActive : ''}`}>
                            <div className={styles.controlText}>
                                <label htmlFor="has-photos-toggle" className={styles.controlLabel}>
                                    Has Profile Photos
                                </label>
                                <p className={styles.controlDescription}>
                                    Only show profiles with at least one approved photo.
                                </p>
                            </div>
                            <label className={styles.switchWrapper}>
                                <input
                                    id="has-photos-toggle"
                                    type="checkbox"
                                    className={styles.switchInput}
                                    checked={Boolean(draft.hasPhotosOnly)}
                                    onChange={(e) =>
                                        setDraft((prev) => ({
                                            ...prev,
                                            hasPhotosOnly: e.target.checked,
                                        }))
                                    }
                                />
                                <span className={styles.switchSlider} />
                            </label>
                        </div>
                    </section>

                    <div className={styles.sectionDivider} />

                    <section className={styles.filterSection}>
                        <div className={styles.premiumHeadingRow}>
                            <h3 className={styles.premiumHeading}>Deep Compatibility</h3>
                            <span className={styles.premiumBadge}>PREMIUM</span>
                        </div>

                        {hasAdvancedFilters ? (
                            <div className={styles.premiumFieldsStack}>
                                {renderChipField(
                                    'Adoption Readiness',
                                    DISCOVERY_ADOPTION_OPTIONS,
                                    draft.openToAdoption,
                                    (value) =>
                                        setDraft((prev) => ({
                                            ...prev,
                                            openToAdoption: toggleDiscoveryFilterValue(prev.openToAdoption, value),
                                        })),
                                )}

                                {renderChipField(
                                    'Immigration Readiness',
                                    DISCOVERY_IMMIGRATION_OPTIONS,
                                    draft.immigrationReady,
                                    (value) =>
                                        setDraft((prev) => ({
                                            ...prev,
                                            immigrationReady: toggleDiscoveryFilterValue(prev.immigrationReady, value),
                                        })),
                                )}

                                {renderChipField('Education Level', educationOptions, draft.educationLevels, (value) =>
                                    setDraft((prev) => ({
                                        ...prev,
                                        educationLevels: toggleDiscoveryFilterValue(prev.educationLevels, value),
                                    })),
                                )}

                                <div className={styles.fieldStack}>
                                    <label htmlFor="filter-occupation" className={styles.fieldLabel}>
                                        Occupation
                                    </label>
                                    <input
                                        id="filter-occupation"
                                        type="text"
                                        className={styles.textInput}
                                        placeholder="e.g. Software Engineer, Designer"
                                        maxLength={DISCOVERY_FILTER_BOUNDS.MAX_OCCUPATION_LENGTH}
                                        value={draft.occupation ?? ''}
                                        onChange={(e) =>
                                            setDraft((prev) => ({
                                                ...prev,
                                                occupation: e.target.value,
                                            }))
                                        }
                                    />
                                </div>

                                {renderChipField('Income Range', incomeOptions, draft.incomeRanges, (value) =>
                                    setDraft((prev) => ({
                                        ...prev,
                                        incomeRanges: toggleDiscoveryFilterValue(prev.incomeRanges, value),
                                    })),
                                )}

                                <div className={styles.fieldStack}>
                                    <span className={styles.fieldLabel}>Height Range (cm)</span>
                                    <div className={styles.fieldGridTwo}>
                                        <input
                                            type="number"
                                            aria-label="Minimum height in cm"
                                            className={styles.textInput}
                                            placeholder={`Min (${DISCOVERY_FILTER_BOUNDS.MIN_HEIGHT_CM})`}
                                            min={DISCOVERY_FILTER_BOUNDS.MIN_HEIGHT_CM}
                                            max={DISCOVERY_FILTER_BOUNDS.MAX_HEIGHT_CM}
                                            value={draft.heightMinCm ?? ''}
                                            onChange={(e) => handleHeightChange('heightMinCm', e.target.value)}
                                        />
                                        <input
                                            type="number"
                                            aria-label="Maximum height in cm"
                                            className={styles.textInput}
                                            placeholder={`Max (${DISCOVERY_FILTER_BOUNDS.MAX_HEIGHT_CM})`}
                                            min={DISCOVERY_FILTER_BOUNDS.MIN_HEIGHT_CM}
                                            max={DISCOVERY_FILTER_BOUNDS.MAX_HEIGHT_CM}
                                            value={draft.heightMaxCm ?? ''}
                                            onChange={(e) => handleHeightChange('heightMaxCm', e.target.value)}
                                        />
                                    </div>
                                </div>

                                {renderChipField('Diet', DISCOVERY_DIET_OPTIONS, draft.diets, (value) =>
                                    setDraft((prev) => ({
                                        ...prev,
                                        diets: toggleDiscoveryFilterValue(prev.diets, value),
                                    })),
                                )}

                                {renderChipField(
                                    'Smoking Habit',
                                    DISCOVERY_SMOKING_OPTIONS,
                                    draft.smokingHabits,
                                    (value) =>
                                        setDraft((prev) => ({
                                            ...prev,
                                            smokingHabits: toggleDiscoveryFilterValue(prev.smokingHabits, value),
                                        })),
                                )}

                                {renderChipField(
                                    'Drinking Habit',
                                    DISCOVERY_DRINKING_OPTIONS,
                                    draft.drinkingHabits,
                                    (value) =>
                                        setDraft((prev) => ({
                                            ...prev,
                                            drinkingHabits: toggleDiscoveryFilterValue(prev.drinkingHabits, value),
                                        })),
                                )}
                            </div>
                        ) : (
                            <>
                                <div className={styles.lockedListCard}>
                                    {DISCOVERY_LOCKED_DEEP_COMPATIBILITY_SECTIONS.map((label) => (
                                        <div key={label} className={styles.lockedRow}>
                                            <span className={styles.lockedRowLabel}>{label}</span>
                                            <svg
                                                width="14"
                                                height="14"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                aria-hidden="true"
                                            >
                                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                            </svg>
                                        </div>
                                    ))}
                                </div>

                                {canPurchaseSubscriptions && (
                                    <div className={styles.upsellCard}>
                                        <div className={styles.upsellIconBadge} aria-hidden="true">
                                            <svg
                                                className={styles.upsellIcon}
                                                width="22"
                                                height="22"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            >
                                                <polygon points="6 3 18 3 22 9 12 22 2 9 6 3" />
                                                <line x1="2" y1="9" x2="22" y2="9" />
                                                <line x1="12" y1="22" x2="8" y2="9" />
                                                <line x1="12" y1="22" x2="16" y2="9" />
                                            </svg>
                                        </div>
                                        <h4 className={styles.upsellTitle}>Unlock {platformName} Premium</h4>
                                        <p className={styles.upsellDescription}>
                                            Filter by lifestyle, education, adoption, and relocation readiness.
                                        </p>
                                        <motion.button
                                            type="button"
                                            className={styles.upgradeButton}
                                            onClick={handleUpgradeClick}
                                            whileHover={reduced ? undefined : { y: -1, scale: 1.01 }}
                                            whileTap={reduced ? undefined : { scale: 0.97 }}
                                        >
                                            Upgrade Now
                                        </motion.button>
                                    </div>
                                )}
                            </>
                        )}
                    </section>
                </div>

                <div className={styles.drawerFooter}>
                    <motion.button
                        type="button"
                        className={styles.resetButton}
                        onClick={handleReset}
                        whileHover={reduced ? undefined : { y: -1 }}
                        whileTap={reduced ? undefined : { scale: 0.97 }}
                    >
                        Reset
                    </motion.button>
                    <motion.button
                        type="button"
                        className={styles.applyButton}
                        onClick={handleApply}
                        whileHover={reduced ? undefined : { y: -1, scale: 1.01 }}
                        whileTap={reduced ? undefined : { scale: 0.97 }}
                    >
                        Apply Filters
                    </motion.button>
                </div>
            </motion.div>
        </motion.div>
    );
};
