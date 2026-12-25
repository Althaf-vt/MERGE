import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import styles from './pill-tabs.module.css';

export interface PillTabItem<T extends string = string> {
    key: T;
    label: React.ReactNode;
    count?: number;
    id?: string;
    controls?: string;
    disabled?: boolean;
}

export interface PillTabsProps<T extends string = string> {
    items: readonly PillTabItem<T>[];
    activeKey: T;
    onChange: (key: T) => void;
    layoutIdPrefix: string;
    ariaLabel: string;
    size?: 'sm' | 'md';
    fullWidth?: boolean;
    disabled?: boolean;
    roleMode?: 'tablist' | 'group';
    className?: string;
    trackClassName?: string;
    tabClassName?: string;
}

/**
 * Shared spring-animated pill tab bar (`layoutId` hover + active lavender-rose gradient pill).
 * Import directly from this file; do not add a barrel export.
 */
export function PillTabs<T extends string = string>({
    items,
    activeKey,
    onChange,
    layoutIdPrefix,
    ariaLabel,
    size = 'md',
    fullWidth = false,
    disabled = false,
    roleMode = 'tablist',
    className = '',
    trackClassName = '',
    tabClassName = '',
}: PillTabsProps<T>): React.ReactElement {
    const [hoveredKey, setHoveredKey] = useState<T | null>(null);
    const shouldReduceMotion = useReducedMotion();

    const isTablist = roleMode === 'tablist';
    const sizeClass = size === 'sm' ? styles.sizeSm : styles.sizeMd;

    return (
        <div
            className={`${styles.container} ${fullWidth ? styles.fullWidth : ''} ${className}`.trim()}
            role={isTablist ? 'tablist' : 'group'}
            aria-label={ariaLabel}
        >
            <div
                className={`${styles.track} ${sizeClass} ${fullWidth ? styles.trackFull : ''} ${trackClassName}`.trim()}
                onMouseLeave={() => setHoveredKey(null)}
            >
                {items.map((item) => {
                    const isActive = item.key === activeKey;
                    const isDisabled = disabled || Boolean(item.disabled);
                    const isHovered = hoveredKey === item.key && !isActive && !isDisabled;

                    return (
                        <button
                            key={item.key}
                            type="button"
                            id={item.id}
                            role={isTablist ? 'tab' : undefined}
                            aria-selected={isTablist ? isActive : undefined}
                            aria-pressed={!isTablist ? isActive : undefined}
                            aria-controls={item.controls}
                            tabIndex={isTablist ? (isActive ? 0 : -1) : undefined}
                            disabled={isDisabled}
                            onClick={() => onChange(item.key)}
                            onMouseEnter={() => {
                                if (!isDisabled) setHoveredKey(item.key);
                            }}
                            className={`${styles.tabButton} ${sizeClass} ${fullWidth ? styles.tabFull : ''} ${
                                isActive ? styles.tabActive : ''
                            } ${tabClassName}`.trim()}
                        >
                            {isHovered && !shouldReduceMotion && (
                                <motion.span
                                    layoutId={`${layoutIdPrefix}-hover-pill`}
                                    className={styles.hoverPill}
                                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                                    aria-hidden="true"
                                />
                            )}

                            {isActive && !shouldReduceMotion && (
                                <motion.span
                                    layoutId={`${layoutIdPrefix}-active-pill`}
                                    className={styles.activePill}
                                    transition={{ type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }}
                                    aria-hidden="true"
                                />
                            )}

                            {isActive && shouldReduceMotion && (
                                <span className={styles.activePill} aria-hidden="true" />
                            )}

                            <span className={styles.tabLabel}>{item.label}</span>
                            {typeof item.count === 'number' && (
                                <span className={`${styles.badge} ${isActive ? styles.badgeActive : ''}`}>
                                    {item.count}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
