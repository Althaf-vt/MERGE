import React, { useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAppSelector } from '../../../app/hooks';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { ConfirmModal } from '../../../shared/components/ui/modal/confirm-modal.component';
import { PageHeader } from '../../../shared/components/ui/page-header/page-header.component';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { toast } from '../../../shared/utils/toast.util';
import { useUpdateFullProfileMutation } from '../api/profile.api';
import {
    ADOPTION_OPTIONS,
    BIO_INTERESTS,
    BIO_TRAITS,
    DIET_OPTIONS,
    DISABILITY_OPTIONS,
    DRINKING_HABITS,
    EDUCATION_LEVELS,
    GENDER_IDENTITY_OPTIONS,
    IMMIGRATION_OPTIONS,
    INCOME_RANGES,
    INTERSEX_OPTIONS,
    LANGUAGE_SUGGESTIONS,
    MARITAL_STATUS_OPTIONS,
    OCCUPATION_SUGGESTIONS,
    PRONOUN_SUGGESTIONS,
    RELATIONSHIP_GOALS,
    RELATIONSHIP_STATUS_OPTIONS,
    RELIGION_OPTIONS,
    SEXUAL_ORIENTATIONS,
    SMOKING_HABITS,
} from '../constants/profile-form.constants';
import type { EditProfileFormData } from '../types/profile.types';
import styles from './edit-profile.module.css';

type EditProfileTabKey = 'basics' | 'identity' | 'lifestyle' | 'relationship' | 'interests';

const EDIT_PROFILE_TABS: readonly { key: EditProfileTabKey; label: string }[] = [
    { key: 'basics', label: 'Basics' },
    { key: 'identity', label: 'Identity & Work' },
    { key: 'lifestyle', label: 'Lifestyle' },
    { key: 'relationship', label: 'Relationship' },
    { key: 'interests', label: 'Traits & Interests' },
];

export const EditProfilePage: React.FC = () => {
    const { user } = useAppSelector((state) => state.auth);
    const profile = user?.profile;
    const shouldReduceMotion = useReducedMotion();

    const [updateFullProfile] = useUpdateFullProfileMutation();

    const [activeTab, setActiveTab] = useState<EditProfileTabKey>('basics');
    const [hoveredTab, setHoveredTab] = useState<EditProfileTabKey | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isDiscardModalOpen, setIsDiscardModalOpen] = useState(false);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    const bioRef = useRef<HTMLTextAreaElement | null>(null);

    const [initialData, setInitialData] = useState<EditProfileFormData | null>(null);
    const [formData, setFormData] = useState<EditProfileFormData>({
        displayName: '',
        customLabel: '',
        bio: '',
        pronouns: '',
        genderIdentity: '',
        sexualOrientation: '',
        intersex: '',
        heightCm: 170,
        languages: [],
        religion: '',
        education: [],
        occupation: '',
        incomeRange: [],
        diet: '',
        smokingHabit: '',
        drinkingHabit: '',
        disability: '',
        relationshipGoal: '',
        relationshipStatus: '',
        maritalStatus: '',
        openToAdoption: '',
        immigrationReady: '',
        selectedTraits: [],
        interests: [],
    });

    const [inputStates, setInputStates] = useState({
        languages: '',
        education: '',
        traits: '',
        interests: '',
    });
    const [prevProfile, setPrevProfile] = useState<typeof profile | undefined>(undefined);

    if (profile !== prevProfile) {
        setPrevProfile(profile);
        if (profile) {
            const mappedData: EditProfileFormData = {
                displayName: profile.displayName || '',
                customLabel: profile.customLabel || '',
                bio: profile.bio || '',
                pronouns: profile.pronouns || '',
                genderIdentity: profile.genderIdentity || '',
                sexualOrientation: profile.sexualOrientation || '',
                intersex: profile.intersex || '',
                heightCm: profile.heightCm || 170,
                languages: profile.languages || [],
                religion: profile.religion || '',
                education: profile.education || [],
                occupation: profile.occupation || '',
                incomeRange: profile.incomeRange || [],
                diet: profile.diet || '',
                smokingHabit: profile.smokingHabit || '',
                drinkingHabit: profile.drinkingHabit || '',
                disability: profile.disability || '',
                relationshipGoal: profile.relationshipGoal || '',
                relationshipStatus: profile.relationshipStatus || '',
                maritalStatus: profile.maritalStatus || '',
                openToAdoption: profile.openToAdoption || '',
                immigrationReady: profile.immigrationReady || '',
                selectedTraits: profile.selectedTraits || [],
                interests: profile.interests || [],
            };
            setFormData(mappedData);
            setInitialData(mappedData);
        }
    }

    useLayoutEffect(() => {
        const el = bioRef.current;
        if (!el) return;
        el.style.height = '0px';
        el.style.height = `${Math.max(el.scrollHeight, 96)}px`;
    }, [formData.bio, activeTab]);

    const isDirty = Boolean(initialData) && JSON.stringify(formData) !== JSON.stringify(initialData);

    const validateForm = () => {
        const errors: Record<string, string> = {};
        const hasAlphaNumeric = (str: string) => /[a-zA-Z0-9]/.test(str);

        if (!formData.displayName.trim() || formData.displayName.length < 2) {
            errors.displayName = 'Display name must be at least 2 characters.';
        } else if (!/^[A-Za-z]+(?: [A-Za-z]+)*$/.test(formData.displayName)) {
            errors.displayName = 'Only letters and single spaces allowed.';
        }

        if (formData.customLabel && !hasAlphaNumeric(formData.customLabel)) {
            errors.customLabel = 'Label must contain valid characters.';
        }
        if (formData.bio && !hasAlphaNumeric(formData.bio)) {
            errors.bio = 'Bio cannot be empty spaces or symbols only.';
        }

        const h = Number(formData.heightCm);
        if (Number.isNaN(h) || h < 100 || h > 250) {
            errors.heightCm = 'Height must be between 100 and 250 cm.';
        }

        setFieldErrors(errors);

        if (errors.displayName || errors.customLabel || errors.bio) {
            setActiveTab('basics');
        } else if (errors.heightCm) {
            setActiveTab('identity');
        }

        return Object.keys(errors).length === 0;
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
        if (fieldErrors[e.target.name]) {
            setFieldErrors((prev) => ({ ...prev, [e.target.name]: '' }));
        }
    };

    const addArrayValue = (field: 'languages' | 'education' | 'selectedTraits' | 'interests', rawValue: string) => {
        const val = rawValue.trim();
        if (val && !formData[field].includes(val)) {
            setFormData((prev) => ({ ...prev, [field]: [...prev[field], val] }));
        }
    };

    const handleArrayInput = (
        field: 'languages' | 'education' | 'selectedTraits' | 'interests',
        stateKey: keyof typeof inputStates,
    ) => {
        addArrayValue(field, inputStates[stateKey]);
        setInputStates((prev) => ({ ...prev, [stateKey]: '' }));
    };

    const removeArrayItem = (field: 'languages' | 'education' | 'selectedTraits' | 'interests', item: string) => {
        setFormData((prev) => ({ ...prev, [field]: prev[field].filter((i) => i !== item) }));
    };

    const handleSaveAll = async () => {
        if (!isDirty || !validateForm()) return;
        setIsSaving(true);

        try {
            await updateFullProfile({ ...formData, heightCm: Number(formData.heightCm) }).unwrap();
            setInitialData({ ...formData });
            toast.notify('Profile updated successfully.', 'success');
        } catch (err: unknown) {
            toast.notify(getErrorMessage(err, 'An error occurred while saving.'), 'error');
        } finally {
            setIsSaving(false);
        }
    };

    const handleConfirmDiscard = () => {
        if (initialData) {
            setFormData(initialData);
        }
        setFieldErrors({});
        setIsDiscardModalOpen(false);
        toast.notify('Unsaved changes discarded.', 'info');
    };

    const renderTagSection = (
        label: string,
        field: 'languages' | 'education' | 'selectedTraits' | 'interests',
        stateKey: keyof typeof inputStates,
        placeholder: string,
        listId: string,
        suggestions: readonly string[],
    ) => {
        const selected = formData[field];
        const quickSuggestions = suggestions.filter((item) => !selected.includes(item)).slice(0, 6);

        return (
            <div className={styles.inputGroup}>
                <div className={styles.labelRow}>
                    <label>{label}</label>
                    <span className={styles.subtleMeta}>{selected.length} selected</span>
                </div>
                <div className={styles.tagSurface}>
                    <div className={styles.tagList}>
                        <AnimatePresence initial={false}>
                            {selected.map((item) => (
                                <motion.span
                                    key={item}
                                    layout
                                    initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.88 }}
                                    transition={{ duration: shouldReduceMotion ? 0.01 : 0.18, ease: EXPO_EASE }}
                                    className={styles.purpleTag}
                                >
                                    <span>{item}</span>
                                    <button
                                        type="button"
                                        onClick={() => removeArrayItem(field, item)}
                                        aria-label={`Remove ${item}`}
                                    >
                                        ×
                                    </button>
                                </motion.span>
                            ))}
                        </AnimatePresence>
                    </div>

                    <div className={styles.tagAdder}>
                        <input
                            list={listId}
                            value={inputStates[stateKey]}
                            onChange={(e) => setInputStates((p) => ({ ...p, [stateKey]: e.target.value }))}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleArrayInput(field, stateKey);
                                }
                            }}
                            placeholder={placeholder}
                            className={styles.tagInput}
                        />
                        <datalist id={listId}>
                            {suggestions.map((s) => (
                                <option key={s} value={s} />
                            ))}
                        </datalist>
                        <motion.button
                            type="button"
                            onClick={() => handleArrayInput(field, stateKey)}
                            whileHover={shouldReduceMotion ? undefined : { scale: 1.03 }}
                            whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                            className={styles.addTagButton}
                        >
                            Add
                        </motion.button>
                    </div>

                    {quickSuggestions.length > 0 && (
                        <div className={styles.quickPickRow}>
                            {quickSuggestions.map((suggestion) => (
                                <button
                                    key={suggestion}
                                    type="button"
                                    onClick={() => addArrayValue(field, suggestion)}
                                    className={styles.quickPickChip}
                                >
                                    + {suggestion}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <div className={styles.pageContainer}>
            <PageHeader
                title="Edit Profile"
                badge={
                    isDirty ? (
                        <span className={styles.unsavedPill}>
                            <span className={styles.unsavedDot} aria-hidden="true" />
                            Unsaved changes
                        </span>
                    ) : undefined
                }
            />

            <div className={styles.tabsRow}>
                <nav
                    className={styles.tabs}
                    role="tablist"
                    aria-label="Edit profile sections"
                    onMouseLeave={() => setHoveredTab(null)}
                >
                    {EDIT_PROFILE_TABS.map((tab) => {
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
                                        layoutId="edit-profile-hover-pill"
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
                                        layoutId="edit-profile-active-pill"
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
                {activeTab === 'basics' && (
                    <motion.section
                        key="basics"
                        role="tabpanel"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                        className={styles.card}
                    >
                        <div className={styles.cardHeader}>
                            <div>
                                <h2 className={styles.cardTitle}>Basic Information</h2>
                                <p className={styles.cardSubtitle}>Your name, headline tag, and story.</p>
                            </div>
                        </div>

                        <div className={styles.grid2}>
                            <div className={styles.inputGroup}>
                                <label htmlFor="displayName">Display Name</label>
                                <input
                                    id="displayName"
                                    name="displayName"
                                    value={formData.displayName}
                                    onChange={handleInputChange}
                                    maxLength={50}
                                    placeholder="How matches see your name"
                                />
                                {fieldErrors.displayName && (
                                    <span className={styles.inlineError}>{fieldErrors.displayName}</span>
                                )}
                            </div>
                            <div className={styles.inputGroup}>
                                <label htmlFor="customLabel">Custom Label</label>
                                <input
                                    id="customLabel"
                                    name="customLabel"
                                    value={formData.customLabel}
                                    onChange={handleInputChange}
                                    placeholder="e.g. Coffee Addict"
                                    maxLength={40}
                                />
                                {fieldErrors.customLabel && (
                                    <span className={styles.inlineError}>{fieldErrors.customLabel}</span>
                                )}
                            </div>
                        </div>

                        <div className={styles.inputGroup}>
                            <div className={styles.labelRow}>
                                <label htmlFor="bio">Bio</label>
                                <span className={styles.charCount}>{formData.bio.length}/1000</span>
                            </div>
                            <textarea
                                id="bio"
                                ref={bioRef}
                                name="bio"
                                value={formData.bio}
                                onChange={handleInputChange}
                                rows={3}
                                maxLength={1000}
                                placeholder="Share what lights you up, what you're looking for, and a favorite story..."
                            />
                            {fieldErrors.bio && <span className={styles.inlineError}>{fieldErrors.bio}</span>}
                        </div>
                    </motion.section>
                )}

                {activeTab === 'identity' && (
                    <motion.section
                        key="identity"
                        role="tabpanel"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                        className={styles.cardStack}
                    >
                        <div className={styles.card}>
                            <div className={styles.cardHeader}>
                                <div>
                                    <h2 className={styles.cardTitle}>Identity Details</h2>
                                    <p className={styles.cardSubtitle}>How you identify and want to be addressed.</p>
                                </div>
                            </div>
                            <div className={styles.grid2}>
                                <div className={styles.inputGroup}>
                                    <label htmlFor="pronouns">Pronouns</label>
                                    <input
                                        id="pronouns"
                                        list="pronounsList"
                                        name="pronouns"
                                        value={formData.pronouns}
                                        onChange={handleInputChange}
                                        placeholder="Select or type..."
                                    />
                                    <datalist id="pronounsList">
                                        {PRONOUN_SUGGESTIONS.map((p) => (
                                            <option key={p} value={p} />
                                        ))}
                                    </datalist>
                                </div>
                                <div className={styles.inputGroup}>
                                    <label htmlFor="genderIdentity">Gender Identity</label>
                                    <input
                                        id="genderIdentity"
                                        list="genderList"
                                        name="genderIdentity"
                                        value={formData.genderIdentity}
                                        onChange={handleInputChange}
                                        placeholder="Select or type..."
                                    />
                                    <datalist id="genderList">
                                        {GENDER_IDENTITY_OPTIONS.map((g) => (
                                            <option key={g} value={g} />
                                        ))}
                                    </datalist>
                                </div>
                                <div className={styles.inputGroup}>
                                    <label htmlFor="sexualOrientation">Sexual Orientation</label>
                                    <input
                                        id="sexualOrientation"
                                        list="orientationList"
                                        name="sexualOrientation"
                                        value={formData.sexualOrientation}
                                        onChange={handleInputChange}
                                        placeholder="Select or type..."
                                    />
                                    <datalist id="orientationList">
                                        {SEXUAL_ORIENTATIONS.map((s) => (
                                            <option key={s} value={s} />
                                        ))}
                                    </datalist>
                                </div>
                                <div className={styles.inputGroup}>
                                    <label htmlFor="intersex">Intersex Status</label>
                                    <select
                                        id="intersex"
                                        name="intersex"
                                        value={formData.intersex}
                                        onChange={handleInputChange}
                                    >
                                        <option value="">Select option</option>
                                        {INTERSEX_OPTIONS.map((opt) => (
                                            <option key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div className={styles.card}>
                            <div className={styles.cardHeader}>
                                <div>
                                    <h2 className={styles.cardTitle}>Background & Work</h2>
                                    <p className={styles.cardSubtitle}>
                                        Your height, languages, career, and education.
                                    </p>
                                </div>
                            </div>
                            <div className={styles.grid2}>
                                <div className={styles.inputGroup}>
                                    <label htmlFor="heightCm">Height (cm)</label>
                                    <input
                                        id="heightCm"
                                        type="number"
                                        name="heightCm"
                                        value={formData.heightCm}
                                        onChange={handleInputChange}
                                    />
                                    {fieldErrors.heightCm && (
                                        <span className={styles.inlineError}>{fieldErrors.heightCm}</span>
                                    )}
                                </div>
                                <div className={styles.inputGroup}>
                                    <label htmlFor="occupation">Occupation</label>
                                    <input
                                        id="occupation"
                                        list="occList"
                                        name="occupation"
                                        value={formData.occupation}
                                        onChange={handleInputChange}
                                        placeholder="e.g. Architect"
                                    />
                                    <datalist id="occList">
                                        {OCCUPATION_SUGGESTIONS.map((o) => (
                                            <option key={o} value={o} />
                                        ))}
                                    </datalist>
                                </div>
                                <div className={styles.inputGroup}>
                                    <label htmlFor="religion">Religion</label>
                                    <select
                                        id="religion"
                                        name="religion"
                                        value={formData.religion}
                                        onChange={handleInputChange}
                                    >
                                        <option value="">Select religion</option>
                                        {RELIGION_OPTIONS.map((opt) => (
                                            <option key={opt} value={opt}>
                                                {opt}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className={styles.inputGroup}>
                                    <label htmlFor="incomeRange">Income Range</label>
                                    <select
                                        id="incomeRange"
                                        name="incomeRange"
                                        value={formData.incomeRange[0] || ''}
                                        onChange={(e) =>
                                            setFormData((p) => ({
                                                ...p,
                                                incomeRange: e.target.value ? [e.target.value] : [],
                                            }))
                                        }
                                    >
                                        <option value="">Select range</option>
                                        {INCOME_RANGES.map((opt) => (
                                            <option key={opt} value={opt}>
                                                {opt}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className={styles.stackSpacer}>
                                {renderTagSection(
                                    'Languages',
                                    'languages',
                                    'languages',
                                    'Add language...',
                                    'langList',
                                    LANGUAGE_SUGGESTIONS,
                                )}
                                {renderTagSection(
                                    'Education',
                                    'education',
                                    'education',
                                    'Add education...',
                                    'eduList',
                                    EDUCATION_LEVELS,
                                )}
                            </div>
                        </div>
                    </motion.section>
                )}

                {activeTab === 'lifestyle' && (
                    <motion.section
                        key="lifestyle"
                        role="tabpanel"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                        className={styles.card}
                    >
                        <div className={styles.cardHeader}>
                            <div>
                                <h2 className={styles.cardTitle}>Lifestyle</h2>
                                <p className={styles.cardSubtitle}>Daily habits and accessibility context.</p>
                            </div>
                        </div>
                        <div className={styles.grid2}>
                            <div className={styles.inputGroup}>
                                <label htmlFor="diet">Diet</label>
                                <select id="diet" name="diet" value={formData.diet} onChange={handleInputChange}>
                                    <option value="">Select diet</option>
                                    {DIET_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className={styles.inputGroup}>
                                <label htmlFor="smokingHabit">Smoking</label>
                                <select
                                    id="smokingHabit"
                                    name="smokingHabit"
                                    value={formData.smokingHabit}
                                    onChange={handleInputChange}
                                >
                                    <option value="">Select habit</option>
                                    {SMOKING_HABITS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className={styles.inputGroup}>
                                <label htmlFor="drinkingHabit">Drinking</label>
                                <select
                                    id="drinkingHabit"
                                    name="drinkingHabit"
                                    value={formData.drinkingHabit}
                                    onChange={handleInputChange}
                                >
                                    <option value="">Select habit</option>
                                    {DRINKING_HABITS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className={styles.inputGroup}>
                                <label htmlFor="disability">Disability Status</label>
                                <select
                                    id="disability"
                                    name="disability"
                                    value={formData.disability}
                                    onChange={handleInputChange}
                                >
                                    <option value="">Select status</option>
                                    {DISABILITY_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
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
                            <div>
                                <h2 className={styles.cardTitle}>Relationship</h2>
                                <p className={styles.cardSubtitle}>Your relationship goals and family plans.</p>
                            </div>
                        </div>
                        <div className={styles.grid2}>
                            <div className={styles.inputGroup}>
                                <label htmlFor="relationshipGoal">Search Category (Goal)</label>
                                <select
                                    id="relationshipGoal"
                                    name="relationshipGoal"
                                    value={formData.relationshipGoal}
                                    onChange={handleInputChange}
                                >
                                    <option value="">Select goal</option>
                                    {RELATIONSHIP_GOALS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className={styles.inputGroup}>
                                <label htmlFor="relationshipStatus">Current Status</label>
                                <select
                                    id="relationshipStatus"
                                    name="relationshipStatus"
                                    value={formData.relationshipStatus}
                                    onChange={handleInputChange}
                                >
                                    <option value="">Select status</option>
                                    {RELATIONSHIP_STATUS_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className={styles.inputGroup}>
                                <label htmlFor="maritalStatus">Marital Status</label>
                                <select
                                    id="maritalStatus"
                                    name="maritalStatus"
                                    value={formData.maritalStatus}
                                    onChange={handleInputChange}
                                >
                                    <option value="">Select status</option>
                                    {MARITAL_STATUS_OPTIONS.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className={styles.grid2}>
                            <div className={styles.inputGroup}>
                                <label>Open To Adoption</label>
                                <div
                                    className={styles.segmentedControl}
                                    role="radiogroup"
                                    aria-label="Open To Adoption"
                                >
                                    {ADOPTION_OPTIONS.map((opt) => {
                                        const isSelected = formData.openToAdoption === opt.value;
                                        return (
                                            <button
                                                key={opt.value}
                                                type="button"
                                                role="radio"
                                                aria-checked={isSelected}
                                                onClick={() =>
                                                    setFormData((prev) => ({ ...prev, openToAdoption: opt.value }))
                                                }
                                                className={`${styles.segmentBtn} ${isSelected ? styles.segmentBtnActive : ''}`}
                                            >
                                                {isSelected && (
                                                    <motion.span
                                                        layoutId="adoption-segment-pill"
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
                            <div className={styles.inputGroup}>
                                <label>Immigration Ready</label>
                                <div
                                    className={styles.segmentedControl}
                                    role="radiogroup"
                                    aria-label="Immigration Ready"
                                >
                                    {IMMIGRATION_OPTIONS.map((opt) => {
                                        const isSelected = formData.immigrationReady === opt.value;
                                        return (
                                            <button
                                                key={opt.value}
                                                type="button"
                                                role="radio"
                                                aria-checked={isSelected}
                                                onClick={() =>
                                                    setFormData((prev) => ({ ...prev, immigrationReady: opt.value }))
                                                }
                                                className={`${styles.segmentBtn} ${isSelected ? styles.segmentBtnActive : ''}`}
                                            >
                                                {isSelected && (
                                                    <motion.span
                                                        layoutId="immigration-segment-pill"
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
                        </div>
                    </motion.section>
                )}

                {activeTab === 'interests' && (
                    <motion.section
                        key="interests"
                        role="tabpanel"
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.24, ease: SILK_EASE }}
                        className={styles.card}
                    >
                        <div className={styles.cardHeader}>
                            <div>
                                <h2 className={styles.cardTitle}>Traits & Interests</h2>
                                <p className={styles.cardSubtitle}>
                                    Highlight what defines you and what you love doing.
                                </p>
                            </div>
                        </div>

                        <div className={styles.stackSpacer}>
                            {renderTagSection(
                                'Personality Tags',
                                'selectedTraits',
                                'traits',
                                'Add trait...',
                                'traitsList',
                                BIO_TRAITS,
                            )}
                            {renderTagSection(
                                'Interests',
                                'interests',
                                'interests',
                                'Add interest...',
                                'interestsList',
                                BIO_INTERESTS,
                            )}
                        </div>
                    </motion.section>
                )}
            </AnimatePresence>

            <AnimatePresence>
                {(isDirty || isSaving) && (
                    <motion.div
                        key="floating-save-bar"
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
                                onClick={handleSaveAll}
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

            <ConfirmModal
                isOpen={isDiscardModalOpen}
                title="Discard unsaved changes?"
                description="Your profile edits haven't been saved yet. Discarding will restore your last saved details."
                tone="danger"
                cancelLabel="Keep Editing"
                confirmLabel="Discard"
                onConfirm={handleConfirmDiscard}
                onClose={() => setIsDiscardModalOpen(false)}
            />
        </div>
    );
};
