import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAppSelector, useAppDispatch } from '../../../app/hooks';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { SelectDropdown } from '../../../shared/components/ui/select-dropdown/select-dropdown.component';
import { useUpdateLifestyleMutation } from '../api/profile.api';
import { setCredentials } from '../../auth/slices/auth.slice';
import { getErrorMessage } from '../../../shared/utils/error.util';
import {
    EDUCATION_LEVELS,
    INCOME_RANGES,
    RELIGION_OPTIONS,
    DIET_OPTIONS,
    SMOKING_HABITS,
    DRINKING_HABITS,
    DISABILITY_OPTIONS,
    RELATIONSHIP_STATUS_OPTIONS,
    MARITAL_STATUS_OPTIONS,
} from '../constants/lifestyle-options.constant';
import styles from './lifestyle-background.module.css';
import { useNavigate } from 'react-router-dom';
import type { LifestyleBackgroundProps } from '../types';

export const LifestyleBackground: React.FC<LifestyleBackgroundProps> = ({ onSuccess }) => {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const reduced = useReducedMotion();
    const user = useAppSelector((state) => state.auth.user);
    const accessToken = useAppSelector((state) => state.auth.accessToken);
    // Reference previously saved profile fields if user returns to this screen
    const savedProfile = user?.profile;

    const [updateLifestyle, { isLoading }] = useUpdateLifestyleMutation();
    const [error, setError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    // Pre-populate education tags from saved data if present
    const [educationTags, setEducationTags] = useState<string[]>(savedProfile?.education || []);
    const [educationInput, setEducationInput] = useState('');

    // Initialize state directly from savedProfile fallbacking to defaults
    const [formData, setFormData] = useState({
        occupation: savedProfile?.occupation || '',
        incomeRange: Array.isArray(savedProfile?.incomeRange)
            ? savedProfile.incomeRange[0] || ''
            : savedProfile?.incomeRange || '',
        religion: savedProfile?.religion || '',
        disability: savedProfile?.disability || 'NO',
        diet: savedProfile?.diet || 'VEGETARIAN',
        smokingHabit: savedProfile?.smokingHabit || 'NO',
        drinkingHabit: savedProfile?.drinkingHabit || 'NO',
        relationshipStatus: savedProfile?.relationshipStatus || 'SINGLE',
        maritalStatus: savedProfile?.maritalStatus || 'NEVER_MARRIED',
    });

    const [prevSavedProfile, setPrevSavedProfile] = useState(savedProfile);
    if (savedProfile !== prevSavedProfile) {
        setPrevSavedProfile(savedProfile);
        if (savedProfile) {
            if (savedProfile.education) {
                setEducationTags(savedProfile.education);
            }
            setFormData({
                occupation: savedProfile.occupation || '',
                incomeRange: Array.isArray(savedProfile.incomeRange)
                    ? savedProfile.incomeRange[0] || ''
                    : savedProfile.incomeRange || '',
                religion: savedProfile.religion || '',
                disability: savedProfile.disability || 'NO',
                diet: savedProfile.diet || 'VEGETARIAN',
                smokingHabit: savedProfile.smokingHabit || 'NO',
                drinkingHabit: savedProfile.drinkingHabit || 'NO',
                relationshipStatus: savedProfile.relationshipStatus || 'SINGLE',
                maritalStatus: savedProfile.maritalStatus || 'NEVER_MARRIED',
            });
        }
    }

    const validateForm = (): boolean => {
        const errors: Record<string, string> = {};

        if (educationTags.length === 0 && !educationInput.trim()) {
            errors.education = 'Provide at least one educational qualification.';
        }

        if (!formData.occupation.trim()) {
            errors.occupation = 'Occupation is required.';
        } else if (formData.occupation.trim().length < 2) {
            errors.occupation = 'Occupation must be at least 2 characters.';
        }

        if (!formData.incomeRange) {
            errors.incomeRange = 'Income range is required.';
        }

        if (!formData.religion) {
            errors.religion = 'Religious or philosophical belief is required.';
        }

        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleAddEducation = (qual: string) => {
        const trimmed = qual.trim();
        if (trimmed && !educationTags.includes(trimmed)) {
            setEducationTags([...educationTags, trimmed]);
        }
        setEducationInput('');
        if (fieldErrors.education) {
            setFieldErrors((prev) => ({ ...prev, education: '' }));
        }
    };

    const handleRemoveEducation = (tagToRemove: string) => {
        setEducationTags(educationTags.filter((t) => t !== tagToRemove));
    };

    const handleEducationKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            if (educationInput.trim()) {
                handleAddEducation(educationInput);
            }
        } else if (e.key === 'Backspace' && !educationInput && educationTags.length > 0) {
            handleRemoveEducation(educationTags[educationTags.length - 1]);
        }
    };

    const handleSelectChange = (name: keyof typeof formData, value: string) => {
        setFormData((prev) => ({ ...prev, [name]: value }));
        if (fieldErrors[name]) {
            setFieldErrors((prev) => ({ ...prev, [name]: '' }));
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        handleSelectChange(e.target.name as keyof typeof formData, e.target.value);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!validateForm()) return;

        try {
            const finalEducation = [...educationTags];
            if (educationInput.trim() && !finalEducation.includes(educationInput.trim())) {
                finalEducation.push(educationInput.trim());
            }

            const payload = {
                ...formData,
                education: finalEducation,
                incomeRange: [formData.incomeRange],
            };

            const res = await updateLifestyle(payload).unwrap();

            if (user && accessToken && res.data) {
                dispatch(
                    setCredentials({
                        accessToken,
                        user: {
                            ...user,
                            onboardingStep: Math.max(user.onboardingStep ?? 0, 4),
                            profile: res.data.profile,
                        },
                    }),
                );
            }

            onSuccess();
        } catch (err: unknown) {
            setError(getErrorMessage(err, 'Failed to save lifestyle and background details.'));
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
                <h1 className={styles.title}>Lifestyle & Background</h1>
                <p className={styles.subtitle}>
                    Help us understand your day-to-day rhythm, background, and life values.
                </p>
            </div>

            <AnimatePresence>
                {error && (
                    <motion.div
                        key="lifestyle-error-banner"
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

            <form onSubmit={handleSubmit} noValidate>
                <motion.div
                    className={styles.formSection}
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : 0.04, ease: EXPO_EASE }}
                >
                    <h3 className={styles.sectionTitle}>Career & Education</h3>
                    <div className={styles.grid}>
                        <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
                            <label className={styles.label}>Education / Degrees *</label>
                            <div className={styles.tagContainer}>
                                <AnimatePresence>
                                    {educationTags.map((tag) => (
                                        <motion.span
                                            key={tag}
                                            className={styles.tagChip}
                                            initial={reduced ? false : { opacity: 0, scale: 0.85 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
                                            transition={{ duration: reduced ? 0 : 0.16, ease: SILK_EASE }}
                                        >
                                            <span>{tag}</span>
                                            <button
                                                type="button"
                                                className={styles.tagRemoveBtn}
                                                aria-label={`Remove ${tag}`}
                                                onClick={() => handleRemoveEducation(tag)}
                                            >
                                                ×
                                            </button>
                                        </motion.span>
                                    ))}
                                </AnimatePresence>
                                <input
                                    className={styles.tagInput}
                                    value={educationInput}
                                    onChange={(e) => setEducationInput(e.target.value)}
                                    onKeyDown={handleEducationKeyDown}
                                    placeholder={
                                        educationTags.length === 0 ? 'Type degree & press Enter (or select below)' : ''
                                    }
                                    list="education-defaults"
                                />
                                <datalist id="education-defaults">
                                    {EDUCATION_LEVELS.map((lvl) => (
                                        <option key={lvl} value={lvl} />
                                    ))}
                                </datalist>
                            </div>
                            {fieldErrors.education && (
                                <span className={styles.fieldError}>{fieldErrors.education}</span>
                            )}
                        </div>

                        <div className={styles.inputGroup}>
                            <label className={styles.label}>Occupation / Field *</label>
                            <input
                                required
                                name="occupation"
                                value={formData.occupation}
                                onChange={handleChange}
                                className={styles.input}
                                placeholder="e.g. Software Engineer, Architect"
                            />
                            {fieldErrors.occupation && (
                                <span className={styles.fieldError}>{fieldErrors.occupation}</span>
                            )}
                        </div>

                        <div className={styles.inputGroup}>
                            <label id="lifestyle-income-label" className={styles.label}>
                                Income Range (Annual) *
                            </label>
                            <SelectDropdown
                                ariaLabelledBy="lifestyle-income-label"
                                value={formData.incomeRange}
                                options={INCOME_RANGES.map((inc) => ({ value: inc, label: inc }))}
                                includeEmptyOption
                                emptyOptionLabel="Select Annual Income"
                                onChange={(val) => handleSelectChange('incomeRange', val)}
                            />
                            {fieldErrors.incomeRange && (
                                <span className={styles.fieldError}>{fieldErrors.incomeRange}</span>
                            )}
                        </div>
                    </div>
                </motion.div>

                <motion.div
                    className={styles.formSection}
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : 0.08, ease: EXPO_EASE }}
                >
                    <h3 className={styles.sectionTitle}>Values & Accessibility</h3>
                    <div className={styles.grid}>
                        <div className={styles.inputGroup}>
                            <label id="lifestyle-religion-label" className={styles.label}>
                                Religion / Worldview *
                            </label>
                            <SelectDropdown
                                ariaLabelledBy="lifestyle-religion-label"
                                value={formData.religion}
                                options={RELIGION_OPTIONS.map((rel) => ({ value: rel, label: rel }))}
                                includeEmptyOption
                                emptyOptionLabel="Select Belief System"
                                onChange={(val) => handleSelectChange('religion', val)}
                            />
                            {fieldErrors.religion && <span className={styles.fieldError}>{fieldErrors.religion}</span>}
                        </div>

                        <div className={styles.inputGroup}>
                            <label id="lifestyle-disability-label" className={styles.label}>
                                Disability Option *
                            </label>
                            <SelectDropdown
                                ariaLabelledBy="lifestyle-disability-label"
                                value={formData.disability}
                                options={DISABILITY_OPTIONS}
                                onChange={(val) => {
                                    if (val) handleSelectChange('disability', val);
                                }}
                            />
                        </div>
                    </div>
                </motion.div>

                <motion.div
                    className={styles.formSection}
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : 0.12, ease: EXPO_EASE }}
                >
                    <h3 className={styles.sectionTitle}>Daily Habits</h3>
                    <div className={styles.grid}>
                        <div className={styles.inputGroup}>
                            <label id="lifestyle-diet-label" className={styles.label}>
                                Dietary Preference *
                            </label>
                            <SelectDropdown
                                ariaLabelledBy="lifestyle-diet-label"
                                value={formData.diet}
                                options={DIET_OPTIONS}
                                onChange={(val) => {
                                    if (val) handleSelectChange('diet', val);
                                }}
                            />
                        </div>

                        <div className={styles.inputGroup}>
                            <label id="lifestyle-smoking-label" className={styles.label}>
                                Smoking Habit *
                            </label>
                            <SelectDropdown
                                ariaLabelledBy="lifestyle-smoking-label"
                                value={formData.smokingHabit}
                                options={SMOKING_HABITS}
                                onChange={(val) => {
                                    if (val) handleSelectChange('smokingHabit', val);
                                }}
                            />
                        </div>

                        <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
                            <label id="lifestyle-drinking-label" className={styles.label}>
                                Drinking Habit *
                            </label>
                            <SelectDropdown
                                ariaLabelledBy="lifestyle-drinking-label"
                                value={formData.drinkingHabit}
                                options={DRINKING_HABITS}
                                onChange={(val) => {
                                    if (val) handleSelectChange('drinkingHabit', val);
                                }}
                            />
                        </div>
                    </div>
                </motion.div>

                <motion.div
                    className={styles.formSection}
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : 0.16, ease: EXPO_EASE }}
                >
                    <h3 className={styles.sectionTitle}>Relationship Context</h3>
                    <div className={styles.grid}>
                        <div className={styles.inputGroup}>
                            <label id="lifestyle-rel-status-label" className={styles.label}>
                                Relationship Status *
                            </label>
                            <SelectDropdown
                                ariaLabelledBy="lifestyle-rel-status-label"
                                value={formData.relationshipStatus}
                                options={RELATIONSHIP_STATUS_OPTIONS}
                                onChange={(val) => {
                                    if (val) handleSelectChange('relationshipStatus', val);
                                }}
                            />
                        </div>

                        <div className={styles.inputGroup}>
                            <label id="lifestyle-marital-label" className={styles.label}>
                                Marital Status *
                            </label>
                            <SelectDropdown
                                ariaLabelledBy="lifestyle-marital-label"
                                value={formData.maritalStatus}
                                options={MARITAL_STATUS_OPTIONS}
                                onChange={(val) => {
                                    if (val) handleSelectChange('maritalStatus', val);
                                }}
                            />
                        </div>
                    </div>
                </motion.div>

                <div className={styles.footer}>
                    <motion.button
                        type="button"
                        className={styles.secondaryBtn}
                        onClick={() => navigate('/onboarding/profile')}
                        whileHover={reduced ? undefined : { y: -1 }}
                        whileTap={reduced ? undefined : { scale: 0.975 }}
                    >
                        Back
                    </motion.button>

                    <motion.button
                        type="submit"
                        className={styles.primaryBtn}
                        disabled={isLoading}
                        whileHover={isLoading || reduced ? undefined : { y: -1, scale: 1.015 }}
                        whileTap={isLoading || reduced ? undefined : { scale: 0.975 }}
                    >
                        {isLoading ? 'Saving Background...' : 'Save & Continue'}
                    </motion.button>
                </div>
            </form>
        </motion.div>
    );
};
