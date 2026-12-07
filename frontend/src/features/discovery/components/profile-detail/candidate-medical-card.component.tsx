import React from 'react';
import { DISCOVERY_MEDICAL_DISCLAIMER, DISCOVERY_PROFILE_SECTION_TITLES } from '../../constants/discovery.constants';
import type { CandidateMedicalCardProps } from '../../types/discovery.types';
import styles from './candidate-medical-card.module.css';

const formatUpdatedDate = (isoString: string | null): string | null => {
    if (!isoString) return null;
    const parsed = new Date(isoString);
    if (Number.isNaN(parsed.getTime())) return null;
    return parsed.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
};

const isPreferNotToSay = (value: string | null | undefined): boolean => {
    return !value || value.trim().toLowerCase() === 'prefer not to say';
};

export const CandidateMedicalCard: React.FC<CandidateMedicalCardProps> = ({ medicalRecord }) => {
    const formattedDate = formatUpdatedDate(medicalRecord?.updatedAt ?? null);

    return (
        <section className={styles.card} aria-label={DISCOVERY_PROFILE_SECTION_TITLES.MEDICAL_INFO}>
            <header className={styles.header}>
                <div className={styles.titleGroup}>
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
                            <rect x="3" y="7" width="18" height="14" rx="2" ry="2" />
                            <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            <line x1="12" y1="11" x2="12" y2="17" />
                            <line x1="9" y1="14" x2="15" y2="14" />
                        </svg>
                    </span>
                    <h2 className={styles.cardTitle}>{DISCOVERY_PROFILE_SECTION_TITLES.MEDICAL_INFO}</h2>
                </div>

                {formattedDate && <span className={styles.updatedAt}>Last updated: {formattedDate}</span>}
            </header>

            <div className={styles.disclaimerBox} role="note">
                <svg
                    className={styles.disclaimerIcon}
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    aria-hidden="true"
                >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="16" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12.01" y2="8" />
                </svg>
                <p className={styles.disclaimerText}>{DISCOVERY_MEDICAL_DISCLAIMER}</p>
            </div>

            {!medicalRecord ? (
                <p className={styles.emptyState}>No self-declared medical details shared.</p>
            ) : (
                <div className={styles.sectionsStack}>
                    {/* Diabetes & Blood Pressure */}
                    <div className={styles.block}>
                        <span className={styles.blockLabel}>Diabetes &amp; Blood Pressure</span>
                        <div className={styles.pillRow}>
                            {!isPreferNotToSay(medicalRecord.diabetes) && (
                                <span className={styles.pill}>{medicalRecord.diabetes}</span>
                            )}
                            {!isPreferNotToSay(medicalRecord.bloodPressure) && (
                                <span className={styles.pill}>{medicalRecord.bloodPressure}</span>
                            )}
                            {isPreferNotToSay(medicalRecord.diabetes) &&
                                isPreferNotToSay(medicalRecord.bloodPressure) && (
                                    <span className={styles.pillMuted}>Prefer not to say</span>
                                )}
                        </div>
                    </div>

                    {/* Fertility & Reproductive Health */}
                    {medicalRecord.fertility && (
                        <div className={styles.block}>
                            <span className={styles.blockLabel}>Fertility &amp; Reproductive Health</span>
                            <div className={styles.pillRow}>
                                <span
                                    className={
                                        isPreferNotToSay(medicalRecord.fertility.status)
                                            ? styles.pillMuted
                                            : styles.pill
                                    }
                                >
                                    {medicalRecord.fertility.status}
                                </span>
                            </div>
                            {medicalRecord.fertility.details && (
                                <p className={styles.detailNote}>{medicalRecord.fertility.details}</p>
                            )}
                        </div>
                    )}

                    {/* Genetic / Hereditary Conditions */}
                    {medicalRecord.genetic && (
                        <div className={styles.block}>
                            <span className={styles.blockLabel}>Genetic / Hereditary Conditions</span>
                            <div className={styles.pillRow}>
                                <span
                                    className={
                                        isPreferNotToSay(medicalRecord.genetic.status) ? styles.pillMuted : styles.pill
                                    }
                                >
                                    {medicalRecord.genetic.status === 'None'
                                        ? 'None reported'
                                        : medicalRecord.genetic.status}
                                </span>
                            </div>
                            {medicalRecord.genetic.details && (
                                <p className={styles.detailNote}>{medicalRecord.genetic.details}</p>
                            )}
                        </div>
                    )}

                    {/* Infectious Conditions (respects backend infectiousVisibility filtering) */}
                    <div className={styles.block}>
                        <span className={styles.blockLabel}>Infectious Conditions</span>
                        {medicalRecord.infectious ? (
                            <div className={styles.pillRow}>
                                {!isPreferNotToSay(medicalRecord.infectious.hiv) && (
                                    <span className={styles.pill}>HIV: {medicalRecord.infectious.hiv}</span>
                                )}
                                {!isPreferNotToSay(medicalRecord.infectious.hepatitis) && (
                                    <span className={styles.pill}>Hep B/C: {medicalRecord.infectious.hepatitis}</span>
                                )}
                                {isPreferNotToSay(medicalRecord.infectious.hiv) &&
                                    isPreferNotToSay(medicalRecord.infectious.hepatitis) && (
                                        <span className={styles.pillMuted}>Prefer not to say</span>
                                    )}
                            </div>
                        ) : (
                            <div className={styles.pillRow}>
                                <span className={styles.pillMuted}>
                                    {medicalRecord.infectiousVisibility === 'MATCH_ONLY'
                                        ? 'Shared after matching'
                                        : 'Hidden by user'}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Disability */}
                    {medicalRecord.disability && (
                        <div className={styles.block}>
                            <span className={styles.blockLabel}>Disability</span>
                            <div className={styles.pillRow}>
                                <span className={styles.pill}>
                                    {medicalRecord.disability.hasDisability
                                        ? medicalRecord.disability.details || 'Disability reported'
                                        : 'No physical disabilities'}
                                </span>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
};
