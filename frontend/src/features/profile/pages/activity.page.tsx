import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { EXPO_EASE, SILK_EASE } from '../../../shared/components/motion';
import { Modal } from '../../../shared/components/ui/modal/modal.component';
import { PageHeader } from '../../../shared/components/ui/page-header/page-header.component';
import { APP_ROUTES } from '../../../shared/constants/app-routes.constant';
import styles from './activity.module.css';

type ActivityFilterKey = 'all' | 'matches' | 'interests' | 'views';

interface TimelineEntry {
    id: string;
    category: Exclude<ActivityFilterKey, 'all'>;
    label: string;
    highlight?: string;
    time: string;
    isLatest?: boolean;
}

interface SidebarHighlight {
    id: string;
    section: string;
    name: string;
    age: number;
    metric: string;
    note: string;
}

const ACTIVITY_TABS: readonly { key: ActivityFilterKey; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'matches', label: 'Matches' },
    { key: 'interests', label: 'Interests' },
    { key: 'views', label: 'Views' },
];

const TIMELINE_ENTRIES: readonly TimelineEntry[] = [
    {
        id: 't1',
        category: 'interests',
        label: 'You received an interest from',
        highlight: 'Alex',
        time: '2h ago',
        isLatest: true,
    },
    {
        id: 't2',
        category: 'matches',
        label: 'You matched with',
        highlight: 'Rahul',
        time: 'Yesterday',
    },
    {
        id: 't3',
        category: 'interests',
        label: 'You shortlisted',
        highlight: 'David',
        time: '2d ago',
    },
    {
        id: 't4',
        category: 'views',
        label: 'Your profile was viewed 12 times',
        time: '3d ago',
    },
];

const SIDEBAR_HIGHLIGHTS: readonly SidebarHighlight[] = [
    {
        id: 's1',
        section: 'Recent Matches',
        name: 'Rahul',
        age: 31,
        metric: '92% Match',
        note: 'Mutual match established yesterday.',
    },
    {
        id: 's2',
        section: 'Shortlisted',
        name: 'David',
        age: 34,
        metric: '88% Compatibility',
        note: 'Added to your shortlist 2 days ago.',
    },
    {
        id: 's3',
        section: 'Review Later',
        name: 'Samantha',
        age: 29,
        metric: '85% Compatibility',
        note: 'Saved in Review Later for another look.',
    },
];

export const ActivityPage: React.FC = () => {
    const navigate = useNavigate();
    const shouldReduceMotion = useReducedMotion();
    const [activeFilter, setActiveFilter] = useState<ActivityFilterKey>('all');
    const [hoveredFilter, setHoveredFilter] = useState<ActivityFilterKey | null>(null);
    const [selectedHighlight, setSelectedHighlight] = useState<SidebarHighlight | null>(null);

    const filteredTimeline = useMemo(() => {
        if (activeFilter === 'all') return TIMELINE_ENTRIES;
        return TIMELINE_ENTRIES.filter((item) => item.category === activeFilter);
    }, [activeFilter]);

    const statCards = [
        {
            id: 'sent',
            value: '34',
            label: 'Interests Sent',
            icon: (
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
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                </svg>
            ),
        },
        {
            id: 'received',
            value: '18',
            label: 'Interests Received',
            icon: (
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
                    <path d="M22 12h-6l-2 3h-4l-2-3H2" />
                    <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
                </svg>
            ),
        },
        {
            id: 'matches',
            value: '7',
            label: 'Matches',
            icon: (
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
                    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
            ),
        },
        {
            id: 'views',
            value: '142',
            label: 'Profile Views',
            icon: (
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
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                </svg>
            ),
        },
    ];

    return (
        <div className={styles.pageContainer}>
            <PageHeader title="Activity" />

            <div className={styles.layoutGrid}>
                <div className={styles.mainColumn}>
                    <div className={styles.statsGrid}>
                        {statCards.map((stat, idx) => (
                            <motion.div
                                key={stat.id}
                                initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: shouldReduceMotion ? 0.01 : 0.34,
                                    delay: shouldReduceMotion ? 0 : Math.min(idx * 0.04, 0.2),
                                    ease: EXPO_EASE,
                                }}
                                whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                                className={styles.statCard}
                            >
                                <div className={styles.iconWrap} aria-hidden="true">
                                    {stat.icon}
                                </div>
                                <div className={styles.statContent}>
                                    <h3 className={styles.statValue}>{stat.value}</h3>
                                    <p className={styles.statLabel}>{stat.label}</p>
                                </div>
                            </motion.div>
                        ))}
                    </div>

                    <motion.section
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: shouldReduceMotion ? 0.01 : 0.36, delay: 0.08, ease: SILK_EASE }}
                        className={styles.timelineCard}
                    >
                        <div className={styles.timelineHeader}>
                            <h2 className={styles.cardTitle}>Recent Timeline</h2>
                            <nav
                                className={styles.tabs}
                                role="tablist"
                                aria-label="Filter timeline"
                                onMouseLeave={() => setHoveredFilter(null)}
                            >
                                {ACTIVITY_TABS.map((tab) => {
                                    const isActive = activeFilter === tab.key;
                                    const isHovered = hoveredFilter === tab.key;
                                    return (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            role="tab"
                                            aria-selected={isActive}
                                            onClick={() => setActiveFilter(tab.key)}
                                            onMouseEnter={() => setHoveredFilter(tab.key)}
                                            className={`${styles.tabButton} ${isActive ? styles.tabActive : ''}`}
                                        >
                                            {isHovered && !isActive && (
                                                <motion.span
                                                    layoutId="activity-hover-pill"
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
                                                    layoutId="activity-active-pill"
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
                            <motion.div
                                key={activeFilter}
                                role="tabpanel"
                                initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                                transition={{ duration: shouldReduceMotion ? 0.01 : 0.2, ease: SILK_EASE }}
                                className={styles.timelineList}
                            >
                                {filteredTimeline.map((item, idx) => (
                                    <motion.div
                                        key={item.id}
                                        initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{
                                            duration: shouldReduceMotion ? 0.01 : 0.24,
                                            delay: shouldReduceMotion ? 0 : Math.min(idx * 0.04, 0.16),
                                            ease: EXPO_EASE,
                                        }}
                                        className={styles.timelineItem}
                                    >
                                        <div
                                            className={`${styles.timelineDot} ${
                                                item.isLatest ? styles.timelineDotActive : ''
                                            }`}
                                        />
                                        <p className={styles.timelineText}>
                                            {item.label}{' '}
                                            {item.highlight && (
                                                <span className={styles.highlightText}>{item.highlight}</span>
                                            )}
                                        </p>
                                        <p className={styles.timelineTime}>{item.time}</p>
                                    </motion.div>
                                ))}
                            </motion.div>
                        </AnimatePresence>
                    </motion.section>
                </div>

                <motion.aside
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: shouldReduceMotion ? 0.01 : 0.36, delay: 0.1, ease: SILK_EASE }}
                    className={styles.sidebarColumn}
                >
                    {SIDEBAR_HIGHLIGHTS.map((highlight, idx) => (
                        <div key={highlight.id} className={styles.sideSection}>
                            <div className={styles.sideHeader}>
                                <h3 className={styles.sideTitle}>{highlight.section}</h3>
                                {idx === 0 && (
                                    <motion.button
                                        type="button"
                                        onClick={() => navigate(APP_ROUTES.APP.CONNECTIONS)}
                                        whileHover={shouldReduceMotion ? undefined : { scale: 1.03 }}
                                        whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                                        transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                                        className={styles.seeAllBtn}
                                    >
                                        See all
                                    </motion.button>
                                )}
                            </div>
                            <motion.button
                                type="button"
                                onClick={() => setSelectedHighlight(highlight)}
                                whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.99 }}
                                transition={{ duration: 0.18, ease: EXPO_EASE }}
                                className={styles.sideCard}
                            >
                                <div className={styles.sideProfile}>
                                    <div className={styles.sideAvatar} aria-hidden="true">
                                        <span>{highlight.name.charAt(0)}</span>
                                    </div>
                                    <div className={styles.sideInfo}>
                                        <p className={styles.sideName}>
                                            {highlight.name}, {highlight.age}
                                        </p>
                                        <p className={idx === 0 ? styles.sideMatch : styles.sideCompat}>
                                            {highlight.metric}
                                        </p>
                                    </div>
                                </div>
                                <span className={styles.arrowBtn} aria-hidden="true">
                                    <svg
                                        width="14"
                                        height="14"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.5"
                                    >
                                        <polyline points="9 18 15 12 9 6" />
                                    </svg>
                                </span>
                            </motion.button>
                        </div>
                    ))}
                </motion.aside>
            </div>

            <Modal
                isOpen={Boolean(selectedHighlight)}
                onClose={() => setSelectedHighlight(null)}
                size="sm"
                ariaLabel={selectedHighlight ? `${selectedHighlight.name} activity details` : 'Activity details'}
            >
                {selectedHighlight && (
                    <div className={styles.modalBody}>
                        <div className={styles.modalHeaderRow}>
                            <div className={styles.modalAvatar} aria-hidden="true">
                                <span>{selectedHighlight.name.charAt(0)}</span>
                            </div>
                            <div>
                                <span className={styles.modalCategoryPill}>{selectedHighlight.section}</span>
                                <h3 className={styles.modalTitle}>
                                    {selectedHighlight.name}, {selectedHighlight.age}
                                </h3>
                                <p className={styles.modalMetric}>{selectedHighlight.metric}</p>
                            </div>
                        </div>
                        <p className={styles.modalNote}>{selectedHighlight.note}</p>
                        <div className={styles.modalActions}>
                            <button
                                type="button"
                                onClick={() => setSelectedHighlight(null)}
                                className={styles.modalCloseBtn}
                            >
                                Close
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedHighlight(null);
                                    navigate(APP_ROUTES.APP.CONNECTIONS);
                                }}
                                className={styles.modalPrimaryBtn}
                            >
                                Open Connections
                            </button>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};
