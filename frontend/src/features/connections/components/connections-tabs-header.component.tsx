import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { CONNECTIONS_TABS_CONFIG } from '../constants/connections.constants';
import type { ConnectionsTab } from '../../../shared/types/connections.types';
import type { ConnectionsTabsHeaderProps } from '../types/connections.types';
import styles from './connections-tabs-header.module.css';

export const ConnectionsTabsHeader: React.FC<ConnectionsTabsHeaderProps> = ({ activeTab, onSelectTab, counts }) => {
    const [hoveredTab, setHoveredTab] = useState<ConnectionsTab | null>(null);
    const shouldReduceMotion = useReducedMotion();

    const getTabCount = (tabKey: ConnectionsTab): number | undefined => {
        if (!counts) return undefined;
        switch (tabKey) {
            case 'ACTIVE':
                return counts.active;
            case 'PENDING':
                return counts.pending;
            case 'SHORTLISTED':
                return counts.shortlisted;
            case 'REVIEW_LATER':
                return counts.reviewLater;
            default:
                return undefined;
        }
    };

    return (
        <nav className={styles.tabsNav} role="tablist" aria-label="Connection tabs">
            <div className={styles.tabsTrack} onMouseLeave={() => setHoveredTab(null)}>
                {CONNECTIONS_TABS_CONFIG.map((tab) => {
                    const isActive = activeTab === tab.key;
                    const isHovered = hoveredTab === tab.key;
                    const count = getTabCount(tab.key);

                    return (
                        <button
                            key={tab.key}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            aria-controls={`tabpanel-${tab.key.toLowerCase()}`}
                            id={`tab-${tab.key.toLowerCase()}`}
                            tabIndex={isActive ? 0 : -1}
                            className={`${styles.tabButton} ${isActive ? styles.tabButtonActive : ''}`}
                            onClick={() => onSelectTab(tab.key)}
                            onMouseEnter={() => setHoveredTab(tab.key)}
                        >
                            {isHovered && !isActive && (
                                <motion.span
                                    layoutId="connections-tab-hover-pill"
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
                                    layoutId="connections-tab-active-pill"
                                    className={styles.activePill}
                                    transition={
                                        shouldReduceMotion
                                            ? { duration: 0 }
                                            : { type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }
                                    }
                                    aria-hidden="true"
                                />
                            )}

                            <span className={styles.tabLabel}>{tab.label}</span>
                            {typeof count === 'number' && (
                                <span className={`${styles.badge} ${isActive ? styles.badgeActive : ''}`}>{count}</span>
                            )}
                        </button>
                    );
                })}
            </div>
        </nav>
    );
};
