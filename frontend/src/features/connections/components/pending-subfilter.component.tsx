import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { PendingDirectionFilter } from '../../../shared/types/connections.types';
import type { PendingSubfilterProps } from '../types/connections.types';
import styles from './pending-subfilter.module.css';

export const PendingSubfilter: React.FC<PendingSubfilterProps> = ({
    currentFilter,
    onFilterChange,
    counts,
    disabled = false,
}) => {
    const [hoveredFilter, setHoveredFilter] = useState<PendingDirectionFilter | null>(null);
    const shouldReduceMotion = useReducedMotion();

    const filters: { key: PendingDirectionFilter; label: string; count?: number }[] = [
        { key: 'ALL', label: 'All Pending', count: counts?.all },
        { key: 'RECEIVED', label: 'Received', count: counts?.received },
        { key: 'SENT', label: 'Sent', count: counts?.sent },
    ];

    return (
        <div className={styles.filterContainer} role="group" aria-label="Filter pending requests by direction">
            <div className={styles.pillsList} onMouseLeave={() => setHoveredFilter(null)}>
                {filters.map((f) => {
                    const isActive = currentFilter === f.key;
                    const isHovered = hoveredFilter === f.key;

                    return (
                        <button
                            key={f.key}
                            type="button"
                            className={`${styles.filterPill} ${isActive ? styles.filterPillActive : ''}`}
                            onClick={() => onFilterChange(f.key)}
                            onMouseEnter={() => setHoveredFilter(f.key)}
                            disabled={disabled}
                            aria-pressed={isActive}
                        >
                            {isHovered && !isActive && !disabled && (
                                <motion.span
                                    layoutId="pending-subfilter-hover-pill"
                                    className={styles.hoverPill}
                                    transition={
                                        shouldReduceMotion
                                            ? { duration: 0 }
                                            : { type: 'spring', stiffness: 360, damping: 32 }
                                    }
                                    aria-hidden="true"
                                />
                            )}

                            {isActive && (
                                <motion.span
                                    layoutId="pending-subfilter-active-pill"
                                    className={styles.activePill}
                                    transition={
                                        shouldReduceMotion
                                            ? { duration: 0 }
                                            : { type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }
                                    }
                                    aria-hidden="true"
                                />
                            )}

                            <span className={styles.pillLabel}>{f.label}</span>
                            {typeof f.count === 'number' && (
                                <span className={`${styles.badge} ${isActive ? styles.badgeActive : ''}`}>
                                    {f.count}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
};
