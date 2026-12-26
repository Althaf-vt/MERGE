import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { useGenerateBioMutation, useSaveFinalBioMutation } from '../api/profile.api';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { setCredentials } from '../../auth/slices/auth.slice';
import { BIO_TRAITS, BIO_INTERESTS } from '../constants/bio-options.constant';
import styles from './bio-optimizer.module.css';

export const BioOptimizer = () => {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const reduced = useReducedMotion();
    const { user, accessToken } = useAppSelector((state) => state.auth);

    const [generateBio, { isLoading: isGenerating }] = useGenerateBioMutation();
    const [saveFinalBio, { isLoading: isSaving }] = useSaveFinalBioMutation();

    const [selectedTraits, setSelectedTraits] = useState<string[]>([]);
    const [selectedInterests, setSelectedInterests] = useState<string[]>([]);

    const [generatedBios, setGeneratedBios] = useState<string[]>([]);
    const [selectedBioIndex, setSelectedBioIndex] = useState<number | null>(null);
    const [editableBio, setEditableBio] = useState('');
    const [remainingGenerations, setRemainingGenerations] = useState(3);
    const [error, setError] = useState<string | null>(null);

    const toggleSelection = (item: string, list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>) => {
        if (list.includes(item)) {
            setList(list.filter((i) => i !== item));
        } else if (list.length < 5) {
            setList([...list, item]);
        }
    };

    const handleGenerate = async () => {
        if (selectedTraits.length === 0 || selectedInterests.length === 0) {
            setError('Please select at least 1 trait and 1 interest.');
            return;
        }
        setError(null);

        try {
            const res = await generateBio({ selectedTraits, interests: selectedInterests }).unwrap();
            if (res.data) {
                setGeneratedBios(res.data.bios);
                setRemainingGenerations(res.data.remainingAttempts);
            }
            setSelectedBioIndex(null);
        } catch (err: unknown) {
            setError(getErrorMessage(err, 'Generation failed.'));
        }
    };

    const handleSelectBio = (index: number) => {
        setSelectedBioIndex(index);
        setEditableBio(generatedBios[index]);
    };

    const handleSave = async () => {
        if (selectedBioIndex === null || !editableBio.trim()) {
            setError('Please select and finalize a bio.');
            return;
        }

        try {
            await saveFinalBio({
                bio: editableBio,
                selectedTraits,
                interests: selectedInterests,
            }).unwrap();

            if (user && accessToken) {
                dispatch(
                    setCredentials({
                        accessToken,
                        user: {
                            ...user,
                            onboardingStep: 14,
                            profileCompleted: true,
                            onboardingCompleted: true,
                        },
                    }),
                );
            }

            navigate('/dashboard', { replace: true });
        } catch {
            setError('Failed to save profile.');
        }
    };

    return (
        <motion.div
            className={styles.container}
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.34, ease: EXPO_EASE }}
        >
            <div className={styles.header}>
                <h1 className={styles.title}>What makes you, you?</h1>
                <p className={styles.subtitle}>
                    Select up to 5 traits and interests. Our AI will craft tailored bio options from your mix.
                </p>
            </div>

            <AnimatePresence>
                {error && (
                    <motion.div
                        key="bio-error-banner"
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

            <div className={styles.layout}>
                {/* Left Column: Selections */}
                <motion.div
                    className={styles.glassCard}
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduced ? 0 : 0.32, delay: reduced ? 0 : 0.04, ease: EXPO_EASE }}
                >
                    <div className={styles.sectionHeader}>
                        <h3 className={styles.sectionTitle}>Select Traits</h3>
                        <span className={styles.counter}>{selectedTraits.length} / 5</span>
                    </div>
                    <div className={styles.pillGrid}>
                        {BIO_TRAITS.map((trait) => {
                            const isActive = selectedTraits.includes(trait);
                            return (
                                <motion.button
                                    key={trait}
                                    type="button"
                                    whileHover={reduced ? undefined : { y: -1 }}
                                    whileTap={reduced ? undefined : { scale: 0.96 }}
                                    onClick={() => toggleSelection(trait, selectedTraits, setSelectedTraits)}
                                    className={`${styles.pill} ${isActive ? styles.pillActive : ''}`}
                                >
                                    {trait}
                                </motion.button>
                            );
                        })}
                    </div>

                    <div className={styles.sectionHeader}>
                        <h3 className={styles.sectionTitle}>Select Interests</h3>
                        <span className={styles.counter}>{selectedInterests.length} / 5</span>
                    </div>
                    <div className={styles.pillGrid}>
                        {BIO_INTERESTS.map((interest) => {
                            const isActive = selectedInterests.includes(interest);
                            return (
                                <motion.button
                                    key={interest}
                                    type="button"
                                    whileHover={reduced ? undefined : { y: -1 }}
                                    whileTap={reduced ? undefined : { scale: 0.96 }}
                                    onClick={() => toggleSelection(interest, selectedInterests, setSelectedInterests)}
                                    className={`${styles.pill} ${isActive ? styles.pillActive : ''}`}
                                >
                                    {interest}
                                </motion.button>
                            );
                        })}
                    </div>

                    <motion.button
                        onClick={handleGenerate}
                        disabled={isGenerating || remainingGenerations === 0}
                        className={styles.generateBtn}
                        type="button"
                        whileHover={isGenerating || remainingGenerations === 0 || reduced ? undefined : { y: -1 }}
                        whileTap={isGenerating || remainingGenerations === 0 || reduced ? undefined : { scale: 0.98 }}
                    >
                        <svg
                            width="17"
                            height="17"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M12 3l1.912 5.886a2 2 0 0 0 1.272 1.272L21 12l-5.816 1.842a2 2 0 0 0-1.272 1.272L12 21l-1.912-5.886a2 2 0 0 0-1.272-1.272L3 12l5.816-1.842a2 2 0 0 0 1.272-1.272L12 3z" />
                            <path d="M5 3v4" />
                            <path d="M3 5h4" />
                        </svg>
                        <span>{isGenerating ? 'Generating...' : 'Generate Bio'}</span>
                    </motion.button>
                    <p className={styles.remainingText}>{remainingGenerations} generations remaining</p>
                </motion.div>

                {/* Right Column: AI Results */}
                <AnimatePresence mode="wait">
                    {generatedBios.length === 0 ? (
                        <motion.div
                            key="bio-empty-state"
                            className={styles.emptyPlaceholder}
                            initial={reduced ? false : { opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                            transition={{ duration: reduced ? 0 : 0.24, ease: SILK_EASE }}
                        >
                            <div className={styles.emptyMedallion} aria-hidden="true">
                                <svg
                                    width="26"
                                    height="26"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.9"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M12 3l1.912 5.886a2 2 0 0 0 1.272 1.272L21 12l-5.816 1.842a2 2 0 0 0-1.272 1.272L12 21l-1.912-5.886a2 2 0 0 0-1.272-1.272L3 12l5.816-1.842a2 2 0 0 0 1.272-1.272L12 3z" />
                                </svg>
                            </div>
                            <h3 className={styles.emptyTitle}>AI-crafted bios</h3>
                            <p className={styles.emptySubtitle}>
                                Pick at least 1 trait and 1 interest, then click Generate Bio to preview options here.
                            </p>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="bio-results-list"
                            className={styles.resultsStack}
                            initial={reduced ? false : { opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                            transition={{ duration: reduced ? 0 : 0.24, ease: SILK_EASE }}
                        >
                            {generatedBios.map((bio, idx) => {
                                const isSelected = selectedBioIndex === idx;
                                return (
                                    <motion.div
                                        key={idx}
                                        onClick={() => handleSelectBio(idx)}
                                        className={`${styles.bioOptionCard} ${isSelected ? styles.bioOptionSelected : ''}`}
                                        initial={reduced ? false : { opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{
                                            duration: reduced ? 0 : 0.28,
                                            delay: reduced ? 0 : Math.min(idx * 0.05, 0.2),
                                            ease: EXPO_EASE,
                                        }}
                                    >
                                        <AnimatePresence>
                                            {isSelected && (
                                                <motion.div
                                                    key="bio-check"
                                                    className={styles.checkIcon}
                                                    initial={reduced ? false : { scale: 0.6, opacity: 0 }}
                                                    animate={{ scale: 1, opacity: 1 }}
                                                    exit={reduced ? { opacity: 0 } : { scale: 0.6, opacity: 0 }}
                                                    transition={{ duration: reduced ? 0 : 0.18, ease: SILK_EASE }}
                                                >
                                                    <svg
                                                        width="12"
                                                        height="12"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="3.5"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    >
                                                        <polyline points="20 6 9 17 4 12" />
                                                    </svg>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                        {isSelected ? (
                                            <>
                                                <span className={styles.editingBadge}>Selected · Click to edit</span>
                                                <textarea
                                                    value={editableBio}
                                                    onChange={(e) => setEditableBio(e.target.value)}
                                                    className={styles.editableTextarea}
                                                    rows={4}
                                                />
                                            </>
                                        ) : (
                                            bio
                                        )}
                                    </motion.div>
                                );
                            })}
                            <button onClick={() => setGeneratedBios([])} className={styles.editLink} type="button">
                                Clear &amp; Regenerate
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            <div className={styles.footer}>
                <motion.button
                    onClick={() => navigate('/onboarding/preferences')}
                    className={styles.backBtn}
                    type="button"
                    whileHover={reduced ? undefined : { y: -1 }}
                    whileTap={reduced ? undefined : { scale: 0.975 }}
                >
                    Back
                </motion.button>
                <motion.button
                    onClick={handleSave}
                    disabled={isSaving || selectedBioIndex === null}
                    className={styles.primaryBtn}
                    type="button"
                    whileHover={isSaving || selectedBioIndex === null || reduced ? undefined : { y: -1, scale: 1.015 }}
                    whileTap={isSaving || selectedBioIndex === null || reduced ? undefined : { scale: 0.975 }}
                >
                    {isSaving ? 'Completing...' : 'Save & Complete Profile'}
                </motion.button>
            </div>
        </motion.div>
    );
};
