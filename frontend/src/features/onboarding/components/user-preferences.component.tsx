import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { useUpdatePreferencesMutation } from '../api/profile.api';
import { setCredentials } from '../../auth/slices/auth.slice';
import { getErrorMessage } from '../../../shared/utils/error.util';
import {
    DEFAULT_IDENTITY_TAGS,
    SUGGESTED_IDENTITY_TAGS,
    RELATIONSHIP_GOAL_BUTTONS,
} from '../constants/preference-options.constant';
import styles from './user-preferences.module.css';
import type { UserPreferencesProps } from '../types';

const MIN_AGE_BOUND = 18;
const MAX_AGE_BOUND = 70;

export const UserPreferences: React.FC<UserPreferencesProps> = ({ onSuccess }) => {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const reduced = useReducedMotion();
    const user = useAppSelector((state) => state.auth.user);
    const accessToken = useAppSelector((state) => state.auth.accessToken);

    const [updatePreferences, { isLoading }] = useUpdatePreferencesMutation();
    const [error, setError] = useState<string | null>(null);

    const savedPrefs = user?.preference;

    const initialRelationshipGoal = Array.isArray(savedPrefs?.relationshipGoals)
        ? savedPrefs.relationshipGoals[0] || 'LONG_TERM_RELATIONSHIP'
        : savedPrefs?.relationshipGoals || 'LONG_TERM_RELATIONSHIP';

    const [selectedGenders, setSelectedGenders] = useState<string[]>(
        savedPrefs?.preferredGender || ['Trans Man', 'Non-Binary'],
    );
    const [customGenderInput, setCustomGenderInput] = useState('');
    const [relationshipGoal, setRelationshipGoal] = useState<string>(initialRelationshipGoal);
    const [ageMin, setAgeMin] = useState<number>(savedPrefs?.preferredAgeMin ?? 24);
    const [ageMax, setAgeMax] = useState<number>(savedPrefs?.preferredAgeMax ?? 35);
    const [outnessTolerance, setOutnessTolerance] = useState<number>(savedPrefs?.minimumOutnessLevel ?? 3);
    const [openToAdoption, setOpenToAdoption] = useState<boolean>(Boolean(savedPrefs?.openToAdoption ?? true));
    const [immigrationReady, setImmigrationReady] = useState<boolean>(Boolean(savedPrefs?.immigrationReady ?? false));
    const [partnerExpectations, setPartnerExpectations] = useState<string>(savedPrefs?.partnerExpectations || '');
    const [prevSavedPrefs, setPrevSavedPrefs] = useState(savedPrefs);

    if (savedPrefs !== prevSavedPrefs) {
        setPrevSavedPrefs(savedPrefs);
        if (savedPrefs) {
            if (savedPrefs.preferredGender) {
                setSelectedGenders(savedPrefs.preferredGender);
            }
            const nextGoal = Array.isArray(savedPrefs.relationshipGoals)
                ? savedPrefs.relationshipGoals[0] || 'LONG_TERM_RELATIONSHIP'
                : savedPrefs.relationshipGoals || 'LONG_TERM_RELATIONSHIP';
            setRelationshipGoal(nextGoal);
            setAgeMin(savedPrefs.preferredAgeMin ?? 24);
            setAgeMax(savedPrefs.preferredAgeMax ?? 35);
            setOutnessTolerance(savedPrefs.minimumOutnessLevel ?? 3);
            setOpenToAdoption(Boolean(savedPrefs.openToAdoption ?? true));
            setImmigrationReady(Boolean(savedPrefs.immigrationReady ?? false));
            setPartnerExpectations(savedPrefs.partnerExpectations || '');
        }
    }

    const toggleGender = (gender: string) => {
        setSelectedGenders((prev) => (prev.includes(gender) ? prev.filter((g) => g !== gender) : [...prev, gender]));
    };

    const handleAddCustomGender = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && customGenderInput.trim()) {
            e.preventDefault();
            const trimmed = customGenderInput.trim();
            if (!selectedGenders.includes(trimmed)) {
                setSelectedGenders([...selectedGenders, trimmed]);
            }
            setCustomGenderInput('');
        }
    };

    const handleMinAgeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = Number(e.target.value);
        setAgeMin(Math.min(val, ageMax));
    };

    const handleMaxAgeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = Number(e.target.value);
        setAgeMax(Math.max(val, ageMin));
    };

    const ageSpan = MAX_AGE_BOUND - MIN_AGE_BOUND;
    const ageFillLeftPercent = ((ageMin - MIN_AGE_BOUND) / ageSpan) * 100;
    const ageFillRightPercent = 100 - ((ageMax - MIN_AGE_BOUND) / ageSpan) * 100;

    const customIdentities = selectedGenders.filter(
        (g) => !DEFAULT_IDENTITY_TAGS.includes(g) && !SUGGESTED_IDENTITY_TAGS.includes(g),
    );

    const handleSubmit = async () => {
        setError(null);
        if (selectedGenders.length === 0) {
            setError('Please select at least one identity you are looking for.');
            return;
        }

        try {
            const payload = {
                preferredGender: selectedGenders,
                preferredAgeMin: ageMin,
                preferredAgeMax: ageMax,
                relationshipGoals: relationshipGoal,
                minimumOutnessLevel: outnessTolerance,
                openToAdoption,
                immigrationReady,
                partnerExpectations: partnerExpectations.trim() || undefined,
            };

            const res = await updatePreferences(payload).unwrap();

            if (user && accessToken && res.data) {
                dispatch(
                    setCredentials({
                        accessToken,
                        user: {
                            ...user,
                            onboardingStep: Math.max(user.onboardingStep ?? 0, 5),
                            preference: res.data.preferences,
                        },
                    }),
                );
            }

            onSuccess();
        } catch (err: unknown) {
            setError(getErrorMessage(err, 'Failed to update preferences.'));
        }
    };

    return (
        <motion.div
            className={styles.glassContainer}
            initial={reduced ? false : { opacity: 0, y: 12, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: reduced ? 0 : 0.36, ease: EXPO_EASE }}
        >
            <div className={styles.header}>
                <h1 className={styles.title}>Who are you looking for?</h1>
                <p className={styles.subtitle}>Step 4 of 5: Help us refine your matches.</p>
            </div>

            <AnimatePresence>
                {error && (
                    <motion.div
                        key="preferences-error-banner"
                        className={styles.errorBanner}
                        role="alert"
                        initial={reduced ? false : { opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                        transition={{ duration: reduced ? 0 : 0.2, ease: SILK_EASE }}
                    >
                        {error}
                    </motion.div>
                )}
            </AnimatePresence>

            <div className={styles.cardGrid}>
                {/* 1. Identities */}
                <motion.div
                    className={styles.glassCard}
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : 0.04, ease: EXPO_EASE }}
                >
                    <h3 className={styles.cardTitle}>Identities</h3>
                    <div className={styles.pillGroup}>
                        {DEFAULT_IDENTITY_TAGS.map((gender) => {
                            const isActive = selectedGenders.includes(gender);
                            return (
                                <motion.button
                                    key={gender}
                                    type="button"
                                    whileHover={reduced ? undefined : { y: -1 }}
                                    whileTap={reduced ? undefined : { scale: 0.96 }}
                                    className={`${styles.pillBtn} ${isActive ? styles.pillBtnActive : ''}`}
                                    onClick={() => toggleGender(gender)}
                                >
                                    {gender}
                                </motion.button>
                            );
                        })}
                        {customIdentities.map((custom) => (
                            <motion.button
                                key={custom}
                                type="button"
                                whileHover={reduced ? undefined : { y: -1 }}
                                whileTap={reduced ? undefined : { scale: 0.96 }}
                                className={`${styles.pillBtn} ${styles.pillBtnActive}`}
                                onClick={() => toggleGender(custom)}
                            >
                                {custom} ×
                            </motion.button>
                        ))}
                    </div>

                    <div className={styles.searchInputWrapper}>
                        <svg
                            width="15"
                            height="15"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="#9CA3AF"
                            strokeWidth="2"
                            aria-hidden="true"
                        >
                            <circle cx="11" cy="11" r="8" />
                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                        <input
                            className={styles.searchInput}
                            placeholder="Add custom identity and press Enter..."
                            value={customGenderInput}
                            onChange={(e) => setCustomGenderInput(e.target.value)}
                            onKeyDown={handleAddCustomGender}
                        />
                    </div>

                    <div className={styles.suggestedArea}>
                        <span className={styles.suggestedLabel}>Suggested</span>
                        <div className={styles.pillGroup}>
                            {SUGGESTED_IDENTITY_TAGS.map((sug) => {
                                const isActive = selectedGenders.includes(sug);
                                return (
                                    <motion.button
                                        key={sug}
                                        type="button"
                                        whileHover={reduced ? undefined : { y: -1 }}
                                        whileTap={reduced ? undefined : { scale: 0.96 }}
                                        className={`${styles.pillBtn} ${isActive ? styles.pillBtnActive : ''}`}
                                        onClick={() => toggleGender(sug)}
                                    >
                                        {sug}
                                    </motion.button>
                                );
                            })}
                        </div>
                    </div>
                </motion.div>

                {/* 2. Relationship Goals */}
                <motion.div
                    className={styles.glassCard}
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : 0.08, ease: EXPO_EASE }}
                >
                    <h3 className={styles.cardTitle}>Relationship Goals</h3>
                    <div className={styles.pillGroup}>
                        {RELATIONSHIP_GOAL_BUTTONS.map((rg) => {
                            const isActive = relationshipGoal === rg.value;
                            return (
                                <motion.button
                                    key={rg.value}
                                    type="button"
                                    whileHover={reduced ? undefined : { y: -1 }}
                                    whileTap={reduced ? undefined : { scale: 0.96 }}
                                    className={`${styles.pillBtn} ${isActive ? styles.pillBtnActive : ''}`}
                                    onClick={() => setRelationshipGoal(rg.value)}
                                >
                                    {rg.label}
                                </motion.button>
                            );
                        })}
                    </div>
                </motion.div>

                {/* 3. Age Range (Unified Dual-Handle Slider) */}
                <motion.div
                    className={styles.glassCard}
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : 0.12, ease: EXPO_EASE }}
                >
                    <div className={styles.cardHeaderRow}>
                        <h3 className={styles.cardTitleInline}>Age Range</h3>
                        <span className={styles.rangeValueBadge}>
                            {ageMin} – {ageMax} yrs
                        </span>
                    </div>
                    <p className={styles.cardDescription}>Show potential matches within your preferred age range.</p>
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
                                min={MIN_AGE_BOUND}
                                max={MAX_AGE_BOUND}
                                value={ageMin}
                                onChange={handleMinAgeChange}
                                className={styles.rangeInput}
                            />
                            <input
                                type="range"
                                aria-label="Maximum age"
                                min={MIN_AGE_BOUND}
                                max={MAX_AGE_BOUND}
                                value={ageMax}
                                onChange={handleMaxAgeChange}
                                className={styles.rangeInput}
                            />
                        </div>
                        <div className={styles.sliderLabels}>
                            <span>{MIN_AGE_BOUND} yrs</span>
                            <span>{MAX_AGE_BOUND}+ yrs</span>
                        </div>
                    </div>
                </motion.div>

                {/* 4. Outness Tolerance (Segmented Pill Track) */}
                <motion.div
                    className={styles.glassCard}
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : 0.16, ease: EXPO_EASE }}
                >
                    <div className={styles.cardHeaderRow}>
                        <h3 className={styles.cardTitleInline}>Outness Tolerance</h3>
                        <span className={styles.rangeValueBadge}>Level {outnessTolerance}+</span>
                    </div>
                    <p className={styles.cardDescription}>
                        Match with people whose outness is at least level {outnessTolerance}.
                    </p>
                    <div className={styles.segmentedTrack} role="radiogroup" aria-label="Outness tolerance">
                        {[1, 2, 3, 4, 5].map((level) => {
                            const isActive = outnessTolerance === level;
                            return (
                                <button
                                    key={level}
                                    type="button"
                                    role="radio"
                                    aria-checked={isActive}
                                    className={`${styles.segmentedItem} ${isActive ? styles.segmentedItemActive : ''}`}
                                    onClick={() => setOutnessTolerance(level)}
                                >
                                    {isActive && (
                                        <motion.span
                                            layoutId="onboarding-outness-active-pill"
                                            className={styles.segmentedActivePill}
                                            transition={
                                                reduced
                                                    ? { duration: 0 }
                                                    : { type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }
                                            }
                                        />
                                    )}
                                    <span className={styles.segmentedLabel}>{level}</span>
                                </button>
                            );
                        })}
                    </div>
                </motion.div>

                {/* 5. Hard Choices */}
                <motion.div
                    className={styles.glassCard}
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : 0.2, ease: EXPO_EASE }}
                >
                    <h3 className={styles.cardTitle}>The Hard Choices</h3>
                    <div className={styles.toggleRow}>
                        <span className={styles.toggleLabel}>Open to Adoption</span>
                        <label className={styles.switch}>
                            <input
                                type="checkbox"
                                checked={openToAdoption}
                                onChange={(e) => setOpenToAdoption(e.target.checked)}
                            />
                            <span className={styles.sliderRound} />
                        </label>
                    </div>

                    <div className={styles.toggleRow}>
                        <span className={styles.toggleLabel}>Immigration Ready</span>
                        <label className={styles.switch}>
                            <input
                                type="checkbox"
                                checked={immigrationReady}
                                onChange={(e) => setImmigrationReady(e.target.checked)}
                            />
                            <span className={styles.sliderRound} />
                        </label>
                    </div>
                </motion.div>

                {/* 6. Partner Expectations */}
                <motion.div
                    className={styles.glassCard}
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : 0.24, ease: EXPO_EASE }}
                >
                    <h3 className={styles.cardTitle}>Partner Expectations</h3>
                    <textarea
                        className={styles.textarea}
                        placeholder="Describe what you're looking for in a partner..."
                        value={partnerExpectations}
                        onChange={(e) => setPartnerExpectations(e.target.value)}
                    />
                </motion.div>
            </div>

            <div className={styles.footer}>
                <motion.button
                    type="button"
                    className={styles.secondaryBtn}
                    onClick={() => navigate('/onboarding/lifestyle')}
                    whileHover={reduced ? undefined : { y: -1 }}
                    whileTap={reduced ? undefined : { scale: 0.975 }}
                >
                    Back
                </motion.button>

                <motion.button
                    type="button"
                    className={styles.primaryBtn}
                    onClick={handleSubmit}
                    disabled={isLoading}
                    whileHover={isLoading || reduced ? undefined : { y: -1, scale: 1.015 }}
                    whileTap={isLoading || reduced ? undefined : { scale: 0.975 }}
                >
                    {isLoading ? 'Saving Preference...' : 'Save & Continue'}
                </motion.button>
            </div>
        </motion.div>
    );
};
