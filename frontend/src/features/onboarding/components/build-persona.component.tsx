import React, { useState, useRef, useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAppSelector, useAppDispatch } from '../../../app/hooks';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { SelectDropdown } from '../../../shared/components/ui/select-dropdown/select-dropdown.component';
import { useUpdatePersonaMutation } from '../api/profile.api';
import { setCredentials } from '../../auth/slices/auth.slice';
import { getErrorMessage } from '../../../shared/utils/error.util';
import {
    PRONOUN_SUGGESTIONS,
    GENDER_IDENTITY_OPTIONS,
    LANGUAGE_SUGGESTIONS,
} from '../constants/profile-options.constant';
import { GLOBAL_LOCATION_DATA, SupportedCountry } from '../constants/location-data.constant';
import styles from './build-persona.module.css';
import type { BuildPersonaProps } from '../types';

export const BuildPersona: React.FC<BuildPersonaProps> = ({ onSuccess }) => {
    const dispatch = useAppDispatch();
    const reduced = useReducedMotion();

    // Extract user context & immutable KYC data
    const user = useAppSelector((state) => state.auth.user);
    const accessToken = useAppSelector((state) => state.auth.accessToken);
    const verifiedDOB = user?.kycVerification?.verifiedDOB;
    const savedProfile = user?.profile;

    const [updatePersona, { isLoading }] = useUpdatePersonaMutation();
    const [error, setError] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    // Dynamic Multi-Select & Autocomplete States
    const [selectedLanguages, setSelectedLanguages] = useState<string[]>(savedProfile?.languages || []);
    const [languageInput, setLanguageInput] = useState('');
    const [showLangSuggestions, setShowLangSuggestions] = useState(false);

    const [pronounInput, setPronounInput] = useState<string>(savedProfile?.pronouns || '');
    const [showPronounSuggestions, setShowPronounSuggestions] = useState(false);

    // Click-outside reference listeners
    const langWrapperRef = useRef<HTMLDivElement>(null);
    const pronounWrapperRef = useRef<HTMLDivElement>(null);

    const [formData, setFormData] = useState({
        displayName: savedProfile?.displayName || '',
        phoneNumber: savedProfile?.phoneNumber?.replace(/^\+91/, '') || '',
        genderIdentity: savedProfile?.genderIdentity || '',
        customLabel: savedProfile?.customLabel || '',
        country: savedProfile?.country || SupportedCountry.INDIA,
        state: savedProfile?.state || '',
        city: savedProfile?.city || '',
        heightCm: savedProfile?.heightCm ? savedProfile.heightCm.toString() : '',
        intersex: savedProfile?.intersex || 'NO',
        outnessLevel: savedProfile?.outnessLevel ?? 5,
        relationshipStatus: savedProfile?.relationshipStatus || 'SINGLE',
        relationshipGoal: savedProfile?.relationshipGoal || 'LONG_TERM_RELATIONSHIP',
        maritalStatus: savedProfile?.maritalStatus || 'NEVER_MARRIED',
        openToAdoption: savedProfile?.openToAdoption || 'MAYBE',
        immigrationReady: savedProfile?.immigrationReady || 'OPEN_TO_DISCUSSION',
    });

    const activeCountry = formData.country || SupportedCountry.INDIA;
    const locationMap: Record<string, string[]> = GLOBAL_LOCATION_DATA[activeCountry] || {};
    const availableStates = Object.keys(locationMap);
    const availableCities: string[] = formData.state ? locationMap[formData.state] || [] : [];

    // Close floating dropdowns on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (langWrapperRef.current && !langWrapperRef.current.contains(event.target as Node)) {
                setShowLangSuggestions(false);
            }
            if (pronounWrapperRef.current && !pronounWrapperRef.current.contains(event.target as Node)) {
                setShowPronounSuggestions(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Filter dynamic suggestions based on user input
    const filteredLanguages = LANGUAGE_SUGGESTIONS.filter(
        (lang) => lang.toLowerCase().includes(languageInput.toLowerCase().trim()) && !selectedLanguages.includes(lang),
    );

    const filteredPronouns = PRONOUN_SUGGESTIONS.filter((p) =>
        p.toLowerCase().includes(pronounInput.toLowerCase().trim()),
    );

    // Language Tag Handlers
    const handleAddLanguage = (lang: string) => {
        const trimmed = lang.trim();
        if (trimmed && !selectedLanguages.includes(trimmed)) {
            setSelectedLanguages([...selectedLanguages, trimmed]);
        }
        setLanguageInput('');
        setShowLangSuggestions(false);
        if (fieldErrors.languages) {
            setFieldErrors((prev) => ({ ...prev, languages: '' }));
        }
    };

    const handleRemoveLanguage = (langToRemove: string) => {
        setSelectedLanguages(selectedLanguages.filter((l) => l !== langToRemove));
    };

    const handleLanguageKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            if (languageInput.trim()) {
                handleAddLanguage(languageInput);
            }
        } else if (e.key === 'Backspace' && !languageInput && selectedLanguages.length > 0) {
            handleRemoveLanguage(selectedLanguages[selectedLanguages.length - 1]);
        }
    };

    // Form Field Validation
    const validateForm = (): boolean => {
        const errors: Record<string, string> = {};

        const cleanName = formData.displayName.trim();
        if (cleanName.length < 3 || cleanName.length > 30) {
            errors.displayName = 'Display name must be between 3 and 30 characters.';
        } else if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(cleanName)) {
            errors.displayName = 'Display name can only contain letters and single spaces between words.';
        }

        const rawPhone = formData.phoneNumber.trim().replace(/^(\+91|0)/, '');
        if (!/^[6-9]\d{9}$/.test(rawPhone)) {
            errors.phoneNumber = 'Please enter a valid 10-digit Indian phone number starting with 6-9.';
        }

        const heightNum = parseInt(formData.heightCm, 10);
        if (isNaN(heightNum) || heightNum < 100 || heightNum > 250) {
            errors.heightCm = 'Height must be a valid number between 100 cm and 250 cm.';
        }

        if (!formData.genderIdentity) {
            errors.genderIdentity = 'Gender identity is required.';
        }

        if (!formData.country) {
            errors.country = 'Country selection is required.';
        }

        if (!formData.state) {
            errors.state = 'State selection is required.';
        }

        if (!formData.city) {
            errors.city = 'City selection is required.';
        }

        if (selectedLanguages.length === 0 && !languageInput.trim()) {
            errors.languages = 'At least one language is required.';
        }

        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSelectChange = (name: keyof typeof formData, value: string) => {
        if (name === 'country') {
            setFormData((prev) => ({ ...prev, country: value, state: '', city: '' }));
        } else if (name === 'state') {
            setFormData((prev) => ({ ...prev, state: value, city: '' }));
        } else {
            setFormData((prev) => ({ ...prev, [name]: value }));
        }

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
            const finalLanguages = [...selectedLanguages];
            if (languageInput.trim() && !finalLanguages.includes(languageInput.trim())) {
                finalLanguages.push(languageInput.trim());
            }

            const cleanPhone = formData.phoneNumber.trim().replace(/^(\+91|0)/, '');
            const payload = {
                ...formData,
                pronouns: pronounInput.trim() || undefined,
                phoneNumber: `+91${cleanPhone}`,
                heightCm: parseInt(formData.heightCm.toString(), 10),
                outnessLevel: parseInt(formData.outnessLevel.toString(), 10),
                languages: finalLanguages,
            };

            const res = await updatePersona(payload).unwrap();

            // Hydrate Redux with onboardingStep progression
            if (user && accessToken && res.data) {
                dispatch(
                    setCredentials({
                        accessToken,
                        user: {
                            ...user,
                            onboardingStep: Math.max(user.onboardingStep ?? 0, 3),
                            profile: res.data.profile,
                        },
                    }),
                );
            }

            onSuccess();
        } catch (err: unknown) {
            setError(getErrorMessage(err, 'Failed to save persona details. Please try again.'));
        }
    };

    const displayDob = verifiedDOB
        ? new Date(verifiedDOB).toLocaleDateString(undefined, {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
          })
        : 'Loading verified data...';

    return (
        <motion.div
            className={styles.glassContainer}
            initial={reduced ? false : { opacity: 0, y: 12, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: reduced ? 0 : 0.36, ease: EXPO_EASE }}
        >
            <div className={styles.header}>
                <h1 className={styles.title}>Build Your Persona</h1>
                <p className={styles.subtitle}>
                    Let's start with the basics. How do you present yourself to the world?
                </p>
            </div>

            <AnimatePresence>
                {error && (
                    <motion.div
                        key="persona-error-banner"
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
                {/* Identity & Contact */}
                <motion.div
                    className={styles.formSection}
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : 0.04, ease: EXPO_EASE }}
                >
                    <h3 className={styles.sectionTitle}>Identity & Contact</h3>
                    <div className={styles.grid}>
                        <div className={styles.inputGroup}>
                            <label className={styles.label}>Display Name *</label>
                            <input
                                required
                                name="displayName"
                                value={formData.displayName}
                                onChange={handleChange}
                                className={styles.input}
                                placeholder="e.g. Rahul Sharma"
                            />
                            {fieldErrors.displayName && (
                                <span className={styles.fieldError}>{fieldErrors.displayName}</span>
                            )}
                        </div>

                        <div className={styles.inputGroup}>
                            <label className={styles.label}>
                                Date of Birth
                                <svg
                                    className={styles.lockIcon}
                                    width="14"
                                    height="14"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="#9CA3AF"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                >
                                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                                </svg>
                            </label>
                            <input
                                disabled
                                value={displayDob}
                                className={`${styles.input} ${styles.disabledInput}`}
                                title="Immutable: Extracted from verified government ID"
                            />
                        </div>

                        <div className={styles.inputGroup}>
                            <label className={styles.label}>Phone Number (India) *</label>
                            <input
                                required
                                name="phoneNumber"
                                type="tel"
                                value={formData.phoneNumber}
                                onChange={handleChange}
                                className={styles.input}
                                placeholder="10-digit mobile number"
                            />
                            {fieldErrors.phoneNumber && (
                                <span className={styles.fieldError}>{fieldErrors.phoneNumber}</span>
                            )}
                        </div>

                        <div className={styles.inputGroup}>
                            <label className={styles.label}>Height (cm) *</label>
                            <input
                                required
                                name="heightCm"
                                type="number"
                                min="100"
                                max="250"
                                value={formData.heightCm}
                                onChange={handleChange}
                                className={styles.input}
                                placeholder="175"
                            />
                            {fieldErrors.heightCm && <span className={styles.fieldError}>{fieldErrors.heightCm}</span>}
                        </div>
                    </div>
                </motion.div>

                {/* Gender & Orientation */}
                <motion.div
                    className={styles.formSection}
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : 0.08, ease: EXPO_EASE }}
                >
                    <h3 className={styles.sectionTitle}>Gender & Orientation</h3>
                    <div className={styles.grid}>
                        <div className={styles.inputGroup}>
                            <label id="persona-gender-label" className={styles.label}>
                                Gender Identity *
                            </label>
                            <SelectDropdown
                                ariaLabelledBy="persona-gender-label"
                                value={formData.genderIdentity}
                                options={GENDER_IDENTITY_OPTIONS.map((identity) => ({
                                    value: identity,
                                    label: identity,
                                }))}
                                includeEmptyOption
                                emptyOptionLabel="Select Gender Identity"
                                onChange={(val) => handleSelectChange('genderIdentity', val)}
                            />
                            {fieldErrors.genderIdentity && (
                                <span className={styles.fieldError}>{fieldErrors.genderIdentity}</span>
                            )}
                        </div>

                        {/* Custom Pronoun Autocomplete */}
                        <div className={styles.inputGroup}>
                            <label className={styles.label}>Pronouns</label>
                            <div className={styles.autocompleteWrapper} ref={pronounWrapperRef}>
                                <input
                                    name="pronouns"
                                    value={pronounInput}
                                    onChange={(e) => {
                                        setPronounInput(e.target.value);
                                        setShowPronounSuggestions(true);
                                    }}
                                    onFocus={() => setShowPronounSuggestions(true)}
                                    className={styles.input}
                                    placeholder="e.g. They/Them or type custom"
                                    autoComplete="off"
                                />
                                <AnimatePresence>
                                    {showPronounSuggestions && filteredPronouns.length > 0 && (
                                        <motion.div
                                            key="pronoun-suggestions"
                                            className={styles.suggestionDropdown}
                                            initial={reduced ? false : { opacity: 0, y: -6, scale: 0.98 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                                            transition={{ duration: reduced ? 0 : 0.16, ease: SILK_EASE }}
                                        >
                                            {filteredPronouns.map((pronoun) => (
                                                <button
                                                    key={pronoun}
                                                    type="button"
                                                    className={styles.suggestionItem}
                                                    onClick={() => {
                                                        setPronounInput(pronoun);
                                                        setShowPronounSuggestions(false);
                                                    }}
                                                >
                                                    {pronoun}
                                                </button>
                                            ))}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>

                        <div className={styles.inputGroup}>
                            <label id="persona-intersex-label" className={styles.label}>
                                Intersex Status
                            </label>
                            <SelectDropdown
                                ariaLabelledBy="persona-intersex-label"
                                value={formData.intersex}
                                options={[
                                    { value: 'NO', label: 'No' },
                                    { value: 'YES', label: 'Yes' },
                                ]}
                                onChange={(val) => {
                                    if (val) handleSelectChange('intersex', val);
                                }}
                            />
                        </div>

                        <div className={styles.inputGroup}>
                            <label className={styles.label}>Outness Level (1-5)</label>
                            <div className={styles.segmentedTrack} role="radiogroup" aria-label="Outness Level">
                                {[1, 2, 3, 4, 5].map((level) => {
                                    const isActive = Number(formData.outnessLevel) === level;
                                    return (
                                        <button
                                            key={level}
                                            type="button"
                                            role="radio"
                                            aria-checked={isActive}
                                            className={`${styles.segmentedItem} ${isActive ? styles.segmentedItemActive : ''}`}
                                            onClick={() =>
                                                setFormData((prev) => ({
                                                    ...prev,
                                                    outnessLevel: level,
                                                }))
                                            }
                                        >
                                            {isActive && (
                                                <motion.span
                                                    layoutId="persona-outness-active-pill"
                                                    className={styles.segmentedActivePill}
                                                    transition={
                                                        reduced
                                                            ? { duration: 0 }
                                                            : {
                                                                  type: 'spring',
                                                                  stiffness: 320,
                                                                  damping: 26,
                                                                  mass: 0.9,
                                                              }
                                                    }
                                                />
                                            )}
                                            <span className={styles.segmentedLabel}>{level}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>
                </motion.div>

                {/* Location & Languages */}
                <motion.div
                    className={styles.formSection}
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : 0.12, ease: EXPO_EASE }}
                >
                    <h3 className={styles.sectionTitle}>Location & Languages</h3>
                    <div className={styles.grid}>
                        <div className={styles.inputGroup}>
                            <label id="persona-country-label" className={styles.label}>
                                Country *
                            </label>
                            <SelectDropdown
                                ariaLabelledBy="persona-country-label"
                                value={formData.country}
                                options={Object.values(SupportedCountry).map((country) => ({
                                    value: country,
                                    label: country,
                                }))}
                                onChange={(val) => {
                                    if (val) handleSelectChange('country', val);
                                }}
                            />
                            {fieldErrors.country && <span className={styles.fieldError}>{fieldErrors.country}</span>}
                        </div>

                        <div className={styles.inputGroup}>
                            <label id="persona-state-label" className={styles.label}>
                                State *
                            </label>
                            <SelectDropdown
                                ariaLabelledBy="persona-state-label"
                                value={formData.state}
                                options={availableStates.map((st) => ({ value: st, label: st }))}
                                includeEmptyOption
                                emptyOptionLabel="Select State"
                                onChange={(val) => handleSelectChange('state', val)}
                            />
                            {fieldErrors.state && <span className={styles.fieldError}>{fieldErrors.state}</span>}
                        </div>

                        <div className={styles.inputGroup}>
                            <label id="persona-city-label" className={styles.label}>
                                City *
                            </label>
                            <SelectDropdown
                                ariaLabelledBy="persona-city-label"
                                value={formData.city}
                                disabled={!formData.state}
                                options={availableCities.map((city: string) => ({ value: city, label: city }))}
                                includeEmptyOption
                                emptyOptionLabel={formData.state ? 'Select City' : 'Select State First'}
                                onChange={(val) => handleSelectChange('city', val)}
                            />
                            {fieldErrors.city && <span className={styles.fieldError}>{fieldErrors.city}</span>}
                        </div>

                        {/* Chip-Based Multi-Select Language Field */}
                        <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
                            <label className={styles.label}>Languages Spoken *</label>
                            <div className={styles.autocompleteWrapper} ref={langWrapperRef}>
                                <div className={styles.tagContainer} onClick={() => setShowLangSuggestions(true)}>
                                    <AnimatePresence>
                                        {selectedLanguages.map((lang) => (
                                            <motion.span
                                                key={lang}
                                                className={styles.tagChip}
                                                initial={reduced ? false : { opacity: 0, scale: 0.85 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
                                                transition={{ duration: reduced ? 0 : 0.16, ease: SILK_EASE }}
                                            >
                                                <span>{lang}</span>
                                                <button
                                                    type="button"
                                                    className={styles.tagRemoveBtn}
                                                    aria-label={`Remove ${lang}`}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        handleRemoveLanguage(lang);
                                                    }}
                                                >
                                                    ×
                                                </button>
                                            </motion.span>
                                        ))}
                                    </AnimatePresence>
                                    <input
                                        className={styles.tagInput}
                                        value={languageInput}
                                        onChange={(e) => {
                                            setLanguageInput(e.target.value);
                                            setShowLangSuggestions(true);
                                        }}
                                        onFocus={() => setShowLangSuggestions(true)}
                                        onKeyDown={handleLanguageKeyDown}
                                        placeholder={
                                            selectedLanguages.length === 0 ? 'Type language & press comma or enter' : ''
                                        }
                                        autoComplete="off"
                                    />
                                </div>

                                <AnimatePresence>
                                    {showLangSuggestions && filteredLanguages.length > 0 && (
                                        <motion.div
                                            key="lang-suggestions"
                                            className={styles.suggestionDropdown}
                                            initial={reduced ? false : { opacity: 0, y: -6, scale: 0.98 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
                                            transition={{ duration: reduced ? 0 : 0.16, ease: SILK_EASE }}
                                        >
                                            {filteredLanguages.map((lang) => (
                                                <button
                                                    key={lang}
                                                    type="button"
                                                    className={styles.suggestionItem}
                                                    onClick={() => handleAddLanguage(lang)}
                                                >
                                                    {lang}
                                                </button>
                                            ))}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                            {fieldErrors.languages && (
                                <span className={styles.fieldError}>{fieldErrors.languages}</span>
                            )}
                        </div>
                    </div>
                </motion.div>

                {/* Relationship & Logistics */}
                <motion.div
                    className={styles.formSection}
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduced ? 0 : 0.3, delay: reduced ? 0 : 0.16, ease: EXPO_EASE }}
                >
                    <h3 className={styles.sectionTitle}>Relationship & Logistics</h3>
                    <div className={styles.grid}>
                        <div className={styles.inputGroup}>
                            <label id="persona-goal-label" className={styles.label}>
                                Relationship Goal *
                            </label>
                            <SelectDropdown
                                ariaLabelledBy="persona-goal-label"
                                value={formData.relationshipGoal}
                                options={[
                                    { value: 'LONG_TERM_RELATIONSHIP', label: 'Long Term Relationship' },
                                    { value: 'MARRIAGE', label: 'Marriage' },
                                    { value: 'CASUAL_DATING', label: 'Casual Dating' },
                                    { value: 'FRIENDSHIP', label: 'Friendship' },
                                    { value: 'OPEN_TO_OPTIONS', label: 'Open to Options' },
                                ]}
                                onChange={(val) => {
                                    if (val) handleSelectChange('relationshipGoal', val);
                                }}
                            />
                        </div>

                        <div className={styles.inputGroup}>
                            <label id="persona-marital-label" className={styles.label}>
                                Marital Status *
                            </label>
                            <SelectDropdown
                                ariaLabelledBy="persona-marital-label"
                                value={formData.maritalStatus}
                                options={[
                                    { value: 'NEVER_MARRIED', label: 'Never Married' },
                                    { value: 'DIVORCED', label: 'Divorced' },
                                    { value: 'SEPARATED', label: 'Separated' },
                                    { value: 'WIDOWED', label: 'Widowed' },
                                ]}
                                onChange={(val) => {
                                    if (val) handleSelectChange('maritalStatus', val);
                                }}
                            />
                        </div>

                        <div className={styles.inputGroup}>
                            <label id="persona-adoption-label" className={styles.label}>
                                Open to Adoption? *
                            </label>
                            <SelectDropdown
                                ariaLabelledBy="persona-adoption-label"
                                value={formData.openToAdoption}
                                options={[
                                    { value: 'YES', label: 'Yes' },
                                    { value: 'NO', label: 'No' },
                                    { value: 'MAYBE', label: 'Open to Discussion' },
                                ]}
                                onChange={(val) => {
                                    if (val) handleSelectChange('openToAdoption', val);
                                }}
                            />
                        </div>

                        <div className={styles.inputGroup}>
                            <label id="persona-immigration-label" className={styles.label}>
                                Immigration Ready? *
                            </label>
                            <SelectDropdown
                                ariaLabelledBy="persona-immigration-label"
                                value={formData.immigrationReady}
                                options={[
                                    { value: 'YES', label: 'Yes' },
                                    { value: 'NO', label: 'No' },
                                    { value: 'OPEN_TO_DISCUSSION', label: 'Open to Discussion' },
                                ]}
                                onChange={(val) => {
                                    if (val) handleSelectChange('immigrationReady', val);
                                }}
                            />
                        </div>
                    </div>
                </motion.div>

                <div className={styles.footer}>
                    <motion.button
                        type="submit"
                        className={styles.primaryBtn}
                        disabled={isLoading}
                        whileHover={isLoading || reduced ? undefined : { y: -1, scale: 1.015 }}
                        whileTap={isLoading || reduced ? undefined : { scale: 0.975 }}
                    >
                        {isLoading ? 'Saving Persona...' : 'Save & Continue'}
                    </motion.button>
                </div>
            </form>
        </motion.div>
    );
};
