import React from 'react';
import { DISCOVERY_PROFILE_SECTION_TITLES } from '../../constants/discovery.constants';
import type { DiscoveryCompatibilityHighlightKey, WhyYouMatchCardProps } from '../../types/discovery.types';
import styles from './why-you-match-card.module.css';

const renderHighlightIcon = (key: DiscoveryCompatibilityHighlightKey) => {
    switch (key) {
        case 'goals':
            return (
                <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                    <line x1="4" y1="22" x2="4" y2="15" />
                </svg>
            );
        case 'family':
            return (
                <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
            );
        case 'lifestyle':
            return (
                <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <circle cx="12" cy="12" r="10" />
                    <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                    <line x1="9" y1="9" x2="9.01" y2="9" />
                    <line x1="15" y1="9" x2="15.01" y2="9" />
                </svg>
            );
        case 'interests':
            return (
                <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
            );
    }
};

const isStrongMatchStatus = (status: string): boolean => {
    const normalized = status.toLowerCase();
    return normalized.includes('high') || normalized.includes('aligned');
};

export const WhyYouMatchCard: React.FC<WhyYouMatchCardProps> = ({ matchScore, highlights }) => {
    return (
        <section className={styles.card} aria-labelledby="why-you-match-heading">
            <div className={styles.headerRow}>
                <div className={styles.titleGroup}>
                    <span className={styles.titleIcon} aria-hidden="true">
                        <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <circle cx="9" cy="12" r="5" />
                            <circle cx="15" cy="12" r="5" />
                        </svg>
                    </span>
                    <h2 id="why-you-match-heading" className={styles.cardTitle}>
                        {DISCOVERY_PROFILE_SECTION_TITLES.WHY_YOU_MATCH}
                    </h2>
                </div>

                <span className={styles.scorePill}>{matchScore}% Personality Match</span>
            </div>

            {highlights.length > 0 ? (
                <div className={styles.highlightsGrid}>
                    {highlights.map((item) => {
                        const isStrong = isStrongMatchStatus(item.status);
                        return (
                            <div key={item.key} className={styles.highlightTile} title={item.detail || undefined}>
                                <span
                                    className={`${styles.iconCircle} ${
                                        isStrong ? styles.iconCircleStrong : styles.iconCircleNeutral
                                    }`}
                                >
                                    {renderHighlightIcon(item.key)}
                                </span>
                                <span className={styles.tileLabel}>{item.label}</span>
                                <span
                                    className={`${styles.tileStatus} ${
                                        isStrong ? styles.tileStatusStrong : styles.tileStatusNeutral
                                    }`}
                                >
                                    {item.status}
                                </span>
                                {item.detail && <span className={styles.tileDetail}>{item.detail}</span>}
                            </div>
                        );
                    })}
                </div>
            ) : (
                <p className={styles.emptySummary}>
                    Matched based on your {matchScore}% Casting Director personality compatibility score.
                </p>
            )}
        </section>
    );
};
