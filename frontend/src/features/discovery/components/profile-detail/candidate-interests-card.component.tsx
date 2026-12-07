import React from 'react';
import { DISCOVERY_PROFILE_SECTION_TITLES } from '../../constants/discovery.constants';
import type { CandidateInterestsCardProps } from '../../types/discovery.types';
import styles from './candidate-interests-card.module.css';

export const CandidateInterestsCard: React.FC<CandidateInterestsCardProps> = ({ interests, selectedTraits }) => {
    const cleanInterests = interests.filter((item) => item.trim().length > 0);
    const cleanTraits = selectedTraits.filter((item) => item.trim().length > 0);

    if (cleanInterests.length === 0 && cleanTraits.length === 0) {
        return null;
    }

    return (
        <section className={styles.card} aria-label={DISCOVERY_PROFILE_SECTION_TITLES.INTERESTS_VIBES}>
            <header className={styles.header}>
                <span className={styles.headerIcon} aria-hidden="true">
                    <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <rect x="3" y="3" width="7" height="7" rx="1" />
                        <rect x="14" y="3" width="7" height="7" rx="1" />
                        <rect x="3" y="14" width="7" height="7" rx="1" />
                        <polygon points="17.5 13 21 20 14 20 17.5 13" />
                    </svg>
                </span>
                <h2 className={styles.cardTitle}>{DISCOVERY_PROFILE_SECTION_TITLES.INTERESTS_VIBES}</h2>
            </header>

            {cleanInterests.length > 0 && (
                <div className={styles.group}>
                    <span className={styles.groupLabel}>PASSIONS</span>
                    <div className={styles.chipsWrap}>
                        {cleanInterests.map((interest) => (
                            <span key={interest} className={styles.passionChip}>
                                {interest}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {cleanTraits.length > 0 && (
                <div className={styles.group}>
                    <span className={styles.groupLabel}>PERSONALITY TRAITS</span>
                    <div className={styles.chipsWrap}>
                        {cleanTraits.map((trait) => (
                            <span key={trait} className={styles.traitChip}>
                                {trait}
                            </span>
                        ))}
                    </div>
                </div>
            )}
        </section>
    );
};
