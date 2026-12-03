import React from 'react';
import type { ProfileSectionCardProps, ProfileSectionRow } from '../../types/discovery.types';
import styles from './profile-section-card.module.css';

const hasRowValue = (row: ProfileSectionRow): boolean => {
    if (Array.isArray(row.value)) {
        return row.value.some((item) => item.trim().length > 0);
    }
    return typeof row.value === 'string' && row.value.trim().length > 0;
};

export const ProfileSectionCard: React.FC<ProfileSectionCardProps> = ({
    title,
    icon,
    rows,
    emptyText,
}) => {
    const visibleRows = rows.filter(hasRowValue);

    if (visibleRows.length === 0 && !emptyText) {
        return null;
    }

    return (
        <section className={styles.card} aria-label={title}>
            <header className={styles.header}>
                <span className={styles.headerIcon} aria-hidden="true">
                    {icon}
                </span>
                <h2 className={styles.cardTitle}>{title}</h2>
            </header>

            {visibleRows.length === 0 ? (
                <p className={styles.emptyText}>{emptyText}</p>
            ) : (
                <dl className={styles.rowsList}>
                    {visibleRows.map((row) => (
                        <div key={row.label} className={styles.rowItem}>
                            <dt className={styles.rowLabel}>{row.label}</dt>
                            <dd className={styles.rowValueWrap}>
                                {Array.isArray(row.value) ? (
                                    row.isBadgeList ? (
                                        <div className={styles.badgeGroup}>
                                            {row.value.map((item) => (
                                                <span key={item} className={styles.valueBadge}>
                                                    {item}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <span className={styles.rowValue}>{row.value.join(', ')}</span>
                                    )
                                ) : row.isBadgeList ? (
                                    <span className={styles.valueBadge}>{row.value}</span>
                                ) : (
                                    <span className={styles.rowValue}>{row.value}</span>
                                )}
                            </dd>
                        </div>
                    ))}
                </dl>
            )}
        </section>
    );
};
