import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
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
import type {
    DiscoveryChipOption,
    DiscoveryFilterDrawerProps,
    DiscoveryFilters,
} from '../types/discovery.types';
import {
    sanitizeAppliedDiscoveryFilters,
    toDiscoveryChipOptions,
    toggleDiscoveryFilterValue,
} from '../utils/discovery-filter.util';
import styles from './discovery-filter-drawer.module.css';

export const DiscoveryFilterDrawer: React.FC<DiscoveryFilterDrawerProps> = ({
    isOpen,
    onClose,
    currentFilters,
    baselineFilters,
    hasAdvancedFilters = false,
    onApplyFilters,
}) => {
    const navigate = useNavigate();
    const [draft, setDraft] = useState<DiscoveryFilters>(currentFilters);

    useEffect(() => {
        if (isOpen) {
            setDraft(currentFilters);
        }
    }, [isOpen, currentFilters]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen) {
                onClose();
            }
        };

        if (isOpen) {
            window.addEventListener('keydown', handleKeyDown);
        }
        return () => window.removeEventListener('keydown', handleKeyDown);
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

    if (!isOpen) return null;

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
                        <button
                            key={option.value}
                            type="button"
                            className={`${styles.chipButton} ${
                                isActive ? styles.chipButtonActive : ''
                            }`}
                            onClick={() => onToggle(option.value)}
                        >
                            {option.label}
                        </button>
                    );
                })}
            </div>
        </div>
    );

    return (
        <div
            className={styles.drawerOverlay}
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-labelledby="discovery-filter-title"
        >
            <div className={styles.drawerPanel} onClick={(e) => e.stopPropagation()}>
                <div className={styles.drawerHeader}>
                    <div className={styles.headerTitleWrapper}>
                        <h2 id="discovery-filter-title" className={styles.title}>
                            Filters
                        </h2>
                        <span className={styles.subtitle}>
                            Refine your discovery experience
                        </span>
                    </div>
                    <button
                        type="button"
                        className={styles.closeButton}
                        onClick={onClose}
                        aria-label="Close filters"
                    >
                        <svg
                            width="20"
                            height="20"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>

                <div className={styles.drawerBody}>
                    <section className={styles.filterSection}>
                        <div className={styles.sectionHeader}>
                            <h3 className={styles.sectionTitle}>Discovery Scope</h3>
                            <span
                                className={`${styles.scopeBadge} ${
                                    !draft.isGlobal ? styles.scopeBadgeInactive : ''
                                }`}
                            >
                                {draft.isGlobal ? 'Worldwide' : 'Local Radius'}
                            </span>
                        </div>

                        <div
                            className={`${styles.cardControl} ${
                                draft.isGlobal ? styles.cardControlActive : ''
                            }`}
                        >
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
                                    onChange={(e) =>
                                        setDraft((prev) => ({ ...prev, isGlobal: e.target.checked }))
                                    }
                                />
                                <span className={styles.switchSlider} />
                            </label>
                        </div>
                    </section>

                    {!draft.isGlobal && (
                        <section className={styles.filterSection}>
                            <div className={styles.sectionHeader}>
                                <h3 className={styles.sectionTitle}>Location & Distance</h3>
                            </div>

                            <div className={styles.fieldStack}>
                                <label htmlFor="filter-radius" className={styles.fieldLabel}>
                                    Maximum Distance
                                </label>
                                <select
                                    id="filter-radius"
                                    className={styles.selectInput}
                                    value={draft.radiusKm ?? DISCOVERY_FILTER_BOUNDS.DEFAULT_RADIUS_KM}
                                    onChange={(e) =>
                                        setDraft((prev) => ({
                                            ...prev,
                                            radiusKm: Number(e.target.value),
                                        }))
                                    }
                                >
                                    {DISCOVERY_RADIUS_OPTIONS.map((km) => (
                                        <option key={km} value={km}>
                                            Within {km} km
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className={styles.fieldStack}>
                                <label htmlFor="filter-country" className={styles.fieldLabel}>
                                    Country (Optional)
                                </label>
                                <select
                                    id="filter-country"
                                    className={styles.selectInput}
                                    value={draft.country ?? ''}
                                    onChange={(e) => {
                                        const country = e.target.value || undefined;
                                        setDraft((prev) => ({
                                            ...prev,
                                            country,
                                            state: undefined,
                                            city: undefined,
                                        }));
                                    }}
                                >
                                    <option value="">Any Country</option>
                                    {countries.map((country) => (
                                        <option key={country} value={country}>
                                            {country}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className={styles.fieldGridTwo}>
                                <div className={styles.fieldStack}>
                                    <label htmlFor="filter-state" className={styles.fieldLabel}>
                                        State
                                    </label>
                                    <select
                                        id="filter-state"
                                        className={styles.selectInput}
                                        value={draft.state ?? ''}
                                        disabled={!draft.country}
                                        onChange={(e) => {
                                            const state = e.target.value || undefined;
                                            setDraft((prev) => ({
                                                ...prev,
                                                state,
                                                city: undefined,
                                            }));
                                        }}
                                    >
                                        <option value="">Any State</option>
                                        {states.map((state) => (
                                            <option key={state} value={state}>
                                                {state}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className={styles.fieldStack}>
                                    <label htmlFor="filter-city" className={styles.fieldLabel}>
                                        City
                                    </label>
                                    <select
                                        id="filter-city"
                                        className={styles.selectInput}
                                        value={draft.city ?? ''}
                                        disabled={!draft.state}
                                        onChange={(e) =>
                                            setDraft((prev) => ({
                                                ...prev,
                                                city: e.target.value || undefined,
                                            }))
                                        }
                                    >
                                        <option value="">Any City</option>
                                        {cities.map((city) => (
                                            <option key={city} value={city}>
                                                {city}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </section>
                    )}

                    <section className={styles.filterSection}>
                        <div className={styles.sectionHeader}>
                            <h3 className={styles.sectionTitle}>Age Range</h3>
                            <span className={styles.sectionValue}>
                                {ageMin} - {ageMax}
                            </span>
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
                    </section>

                    <section className={styles.filterSection}>
                        <div className={styles.sectionHeader}>
                            <h3 className={styles.sectionTitle}>Looking For</h3>
                            {(draft.preferredGenders?.length ?? 0) > 0 && (
                                <button
                                    type="button"
                                    className={styles.chipButton}
                                    onClick={() =>
                                        setDraft((prev) => ({ ...prev, preferredGenders: [] }))
                                    }
                                >
                                    Clear
                                </button>
                            )}
                        </div>
                        <p className={styles.helperText}>
                            Leave unselected to view all gender identities and orientations.
                        </p>
                        <div className={styles.chipGroup}>
                            {DISCOVERY_GENDER_OPTIONS.map((option) => {
                                const isActive = Boolean(draft.preferredGenders?.includes(option));
                                return (
                                    <button
                                        key={option}
                                        type="button"
                                        className={`${styles.chipButton} ${
                                            isActive ? styles.chipButtonActive : ''
                                        }`}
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
                                    </button>
                                );
                            })}
                        </div>
                    </section>

                    <section className={styles.filterSection}>
                        <div className={styles.sectionHeader}>
                            <h3 className={styles.sectionTitle}>Relationship Intent</h3>
                        </div>
                        <div className={styles.chipGroup}>
                            {DISCOVERY_RELATIONSHIP_GOAL_OPTIONS.map((option) => {
                                const isActive = Boolean(
                                    draft.relationshipGoals?.includes(option.value),
                                );
                                return (
                                    <button
                                        key={option.value}
                                        type="button"
                                        className={`${styles.chipButton} ${
                                            isActive ? styles.chipButtonActive : ''
                                        }`}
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
                                    </button>
                                );
                            })}
                        </div>
                    </section>

                    <section className={styles.filterSection}>
                        <div className={styles.sectionHeader}>
                            <h3 className={styles.sectionTitle}>Minimum Outness Level</h3>
                            <span className={styles.sectionValue}>
                                {draft.minimumOutnessLevel ? `${draft.minimumOutnessLevel}+ / 5` : 'Any'}
                            </span>
                        </div>
                        <div className={styles.chipGroup}>
                            <button
                                type="button"
                                className={`${styles.chipButton} ${
                                    !draft.minimumOutnessLevel ? styles.chipButtonActive : ''
                                }`}
                                onClick={() =>
                                    setDraft((prev) => ({
                                        ...prev,
                                        minimumOutnessLevel: undefined,
                                    }))
                                }
                            >
                                Any
                            </button>
                            {DISCOVERY_OUTNESS_LEVELS.map((level) => (
                                <button
                                    key={level}
                                    type="button"
                                    className={`${styles.chipButton} ${
                                        draft.minimumOutnessLevel === level
                                            ? styles.chipButtonActive
                                            : ''
                                    }`}
                                    onClick={() =>
                                        setDraft((prev) => ({
                                            ...prev,
                                            minimumOutnessLevel: level,
                                        }))
                                    }
                                >
                                    {level}+
                                </button>
                            ))}
                        </div>
                    </section>

                    <section className={styles.filterSection}>
                        <div
                            className={`${styles.cardControl} ${
                                draft.hasPhotosOnly ? styles.cardControlActive : ''
                            }`}
                        >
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
                                            immigrationReady: toggleDiscoveryFilterValue(
                                                prev.immigrationReady,
                                                value,
                                            ),
                                        })),
                                )}

                                {renderChipField(
                                    'Education Level',
                                    educationOptions,
                                    draft.educationLevels,
                                    (value) =>
                                        setDraft((prev) => ({
                                            ...prev,
                                            educationLevels: toggleDiscoveryFilterValue(
                                                prev.educationLevels,
                                                value,
                                            ),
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

                                {renderChipField(
                                    'Income Range',
                                    incomeOptions,
                                    draft.incomeRanges,
                                    (value) =>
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
                                            onChange={(e) =>
                                                handleHeightChange('heightMinCm', e.target.value)
                                            }
                                        />
                                        <input
                                            type="number"
                                            aria-label="Maximum height in cm"
                                            className={styles.textInput}
                                            placeholder={`Max (${DISCOVERY_FILTER_BOUNDS.MAX_HEIGHT_CM})`}
                                            min={DISCOVERY_FILTER_BOUNDS.MIN_HEIGHT_CM}
                                            max={DISCOVERY_FILTER_BOUNDS.MAX_HEIGHT_CM}
                                            value={draft.heightMaxCm ?? ''}
                                            onChange={(e) =>
                                                handleHeightChange('heightMaxCm', e.target.value)
                                            }
                                        />
                                    </div>
                                </div>

                                {renderChipField(
                                    'Diet',
                                    DISCOVERY_DIET_OPTIONS,
                                    draft.diets,
                                    (value) =>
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
                                            drinkingHabits: toggleDiscoveryFilterValue(
                                                prev.drinkingHabits,
                                                value,
                                            ),
                                        })),
                                )}
                            </div>
                        ) : (
                            <>
                                <div className={styles.lockedListCard}>
                                    {DISCOVERY_LOCKED_DEEP_COMPATIBILITY_SECTIONS.map((label) => (
                                        <div key={label} className={styles.lockedRow}>
                                            <span className={styles.lockedRowLabel}>
                                                <svg
                                                    width="15"
                                                    height="15"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    strokeWidth="2"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                >
                                                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                                </svg>
                                                <span>{label}</span>
                                            </span>
                                            <svg
                                                width="14"
                                                height="14"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            >
                                                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                            </svg>
                                        </div>
                                    ))}
                                </div>

                                <div className={styles.upsellCard}>
                                    <svg
                                        className={styles.upsellIcon}
                                        width="26"
                                        height="26"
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
                                    <h4 className={styles.upsellTitle}>Unlock MERGE Premium</h4>
                                    <p className={styles.upsellDescription}>
                                        Gain access to deep compatibility filters for lifestyle, education,
                                        adoption, and relocation readiness.
                                    </p>
                                    <button
                                        type="button"
                                        className={styles.upgradeButton}
                                        onClick={handleUpgradeClick}
                                    >
                                        Upgrade Now
                                    </button>
                                </div>
                            </>
                        )}
                    </section>
                </div>

                <div className={styles.drawerFooter}>
                    <button
                        type="button"
                        className={styles.resetButton}
                        onClick={handleReset}
                    >
                        Reset
                    </button>
                    <button
                        type="button"
                        className={styles.applyButton}
                        onClick={handleApply}
                    >
                        Apply Filters
                    </button>
                </div>
            </div>
        </div>
    );
};
