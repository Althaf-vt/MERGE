import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { useGenerateBioMutation, useSaveFinalBioMutation } from '../api/profile.api';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { setCredentials } from '../../auth/slices/auth.slice';
import { BIO_TRAITS, BIO_INTERESTS } from '../constants/bio-options.constant';
import styles from './bio-optimizer.module.css';

export const BioOptimizer = () => {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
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

    // Toggles selection with a max limit of 5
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
            setSelectedBioIndex(null); // Reset selection on new generation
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

            // Navigate to Dashboard or Success Screen
            navigate('/dashboard', { replace: true });
        } catch {
            setError('Failed to save profile.');
        }
    };

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h1 className={styles.title}>What makes you, you?</h1>
                <p className={styles.subtitle}>
                    Select up to 5 traits. Our AI will craft your perfect bio based on your unique personality mix.
                </p>
            </div>

            {error && <div className={styles.errorBanner}>{error}</div>}

            <div className={styles.layout}>
                {/* Left Column: Selections */}
                <div className={styles.glassCard}>
                    <div className={styles.sectionHeader}>
                        <h3 className={styles.sectionTitle}>Select Traits</h3>
                        <span className={styles.counter}>{selectedTraits.length}/5 Selected</span>
                    </div>
                    <div className={styles.pillGrid}>
                        {BIO_TRAITS.map((trait) => (
                            <button
                                key={trait}
                                type="button"
                                onClick={() => toggleSelection(trait, selectedTraits, setSelectedTraits)}
                                className={`${styles.pill} ${selectedTraits.includes(trait) ? styles.pillActive : ''}`}
                            >
                                {trait}
                            </button>
                        ))}
                    </div>

                    <div className={styles.sectionHeader}>
                        <h3 className={styles.sectionTitle}>Select Interests</h3>
                        <span className={styles.counter}>{selectedInterests.length}/5 Selected</span>
                    </div>
                    <div className={styles.pillGrid}>
                        {BIO_INTERESTS.map((interest) => (
                            <button
                                key={interest}
                                type="button"
                                onClick={() => toggleSelection(interest, selectedInterests, setSelectedInterests)}
                                className={`${styles.pill} ${
                                    selectedInterests.includes(interest) ? styles.pillActive : ''
                                }`}
                            >
                                {interest}
                            </button>
                        ))}
                    </div>

                    <button
                        onClick={handleGenerate}
                        disabled={isGenerating || remainingGenerations === 0}
                        className={styles.secondaryBtn}
                        type="button"
                    >
                        <span>
                            <svg
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M12 3l1.912 5.886a2 2 0 0 0 1.272 1.272L21 12l-5.816 1.842a2 2 0 0 0-1.272 1.272L12 21l-1.912-5.886a2 2 0 0 0-1.272-1.272L3 12l5.816-1.842a2 2 0 0 0 1.272-1.272L12 3z" />
                                <path d="M5 3v4" />
                                <path d="M3 5h4" />
                            </svg>
                            {isGenerating ? 'Generating...' : 'Generate Bio'}
                        </span>
                    </button>
                    <p className={styles.remainingText}>{remainingGenerations} generations remaining</p>
                </div>

                {/* Right Column: AI Results */}
                <div>
                    {generatedBios.length === 0 ? (
                        <div className={styles.emptyPlaceholder}>Your AI-crafted bios will appear here.</div>
                    ) : (
                        <>
                            {generatedBios.map((bio, idx) => (
                                <div
                                    key={idx}
                                    onClick={() => handleSelectBio(idx)}
                                    className={`${styles.bioOptionCard} ${
                                        selectedBioIndex === idx ? styles.bioOptionSelected : ''
                                    }`}
                                >
                                    {selectedBioIndex === idx && (
                                        <div className={styles.checkIcon}>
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
                                        </div>
                                    )}
                                    {selectedBioIndex === idx ? (
                                        <textarea
                                            value={editableBio}
                                            onChange={(e) => setEditableBio(e.target.value)}
                                            className={styles.editableTextarea}
                                            rows={4}
                                        />
                                    ) : (
                                        bio
                                    )}
                                </div>
                            ))}
                            <button onClick={() => setGeneratedBios([])} className={styles.editLink} type="button">
                                Edit Manually or Regenerate
                            </button>
                        </>
                    )}
                </div>
            </div>

            <div className={styles.footer}>
                <button onClick={() => navigate('/onboarding/preferences')} className={styles.backBtn} type="button">
                    <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M19 12H5M12 19l-7-7 7-7" />
                    </svg>
                    Back
                </button>
                <button
                    onClick={handleSave}
                    disabled={isSaving || selectedBioIndex === null}
                    className={styles.primaryBtn}
                    type="button"
                >
                    <span>{isSaving ? 'Completing...' : 'Save & Complete Profile'}</span>
                </button>
            </div>
        </div>
    );
};
