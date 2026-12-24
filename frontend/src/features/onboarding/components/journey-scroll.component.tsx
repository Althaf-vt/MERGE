import React, { useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { EXPO_EASE, ScrollReveal } from '../../../shared/components/motion';
import styles from './journey-scroll.module.css';

interface JourneyMilestone {
    letter: string;
    title: string;
    desc: string;
    align: 'left' | 'right' | 'center';
    accent: 'violet' | 'rose';
}

const MILESTONES: JourneyMilestone[] = [
    {
        letter: 'M',
        title: 'Meet',
        desc: 'Discover authentic connections.',
        align: 'left',
        accent: 'violet',
    },
    {
        letter: 'E',
        title: 'Engage',
        desc: 'Commit to a shared future.',
        align: 'right',
        accent: 'rose',
    },
    {
        letter: 'R',
        title: 'Romance',
        desc: 'Watch emotional bonds grow.',
        align: 'left',
        accent: 'violet',
    },
    {
        letter: 'G',
        title: 'Gravity',
        desc: 'The natural pull of two hearts.',
        align: 'right',
        accent: 'rose',
    },
    {
        letter: 'E',
        title: 'Eternity',
        desc: 'A bond that lasts forever.',
        align: 'center',
        accent: 'violet',
    },
];

// Unpredictable, looping organic ribbon path weaving asymmetrically across a compact stage
const UNPREDICTABLE_PATH =
    'M 210 18 ' +
    'C 390 -12, 520 45, 440 100 ' +
    'C 360 155, 190 115, 260 68 ' +
    'C 330 20, 690 25, 845 115 ' +
    'C 990 200, 740 260, 650 198 ' +
    'C 575 145, 760 100, 865 170 ' +
    'C 975 245, 480 262, 250 332 ' +
    'C 55 392, 130 485, 295 460 ' +
    'C 425 442, 340 356, 215 394 ' +
    'C 85 432, 430 515, 795 510 ' +
    'C 995 506, 1020 588, 835 604 ' +
    'C 665 618, 705 534, 825 558 ' +
    'C 965 586, 740 686, 550 696';

const PATH_SPRING = { stiffness: 46, damping: 20, mass: 0.85 };

export const JourneyScroll: React.FC = () => {
    const sectionRef = useRef<HTMLElement>(null);
    const reduced = useReducedMotion();
    const [activeIndex, setActiveIndex] = useState<number | null>(null);

    const { scrollYProgress } = useScroll({
        target: sectionRef,
        offset: ['start 0.78', 'end 0.78'],
    });

    const smoothProgress = useSpring(scrollYProgress, PATH_SPRING);
    const pathLength = useTransform(smoothProgress, [0, 1], [0.06, 1]);

    return (
        <section id="journey" ref={sectionRef} className={styles.journeySection}>
            <div className={styles.sectionHeader}>
                <ScrollReveal direction="up" distance={26} duration={0.9} amount={0.1}>
                    <h2 className={styles.sectionTitle}>The MERGE Journey</h2>
                </ScrollReveal>
                <ScrollReveal direction="up" distance={20} duration={0.9} delay={0.1} amount={0.1}>
                    <p className={styles.sectionSubtitle}>Two Souls, One Journey.</p>
                </ScrollReveal>
            </div>

            <div className={styles.canvasStage}>
                {/* Unpredictable Scroll-Drawn SVG Stroke */}
                <svg
                    className={styles.strokeSvg}
                    viewBox="0 0 1100 720"
                    fill="none"
                    preserveAspectRatio="xMidYMid meet"
                    aria-hidden="true"
                >
                    <defs>
                        <linearGradient id="mergeJourneyStroke" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#6d28d9" stopOpacity="0.28" />
                            <stop offset="50%" stopColor="#ec4899" stopOpacity="0.32" />
                            <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.28" />
                        </linearGradient>
                    </defs>

                    {/* Faint guide trace */}
                    <path
                        d={UNPREDICTABLE_PATH}
                        stroke="#6d28d9"
                        strokeOpacity="0.06"
                        strokeWidth="12"
                        strokeLinecap="round"
                    />

                    {/* Scroll-drawn ribbon */}
                    <motion.path
                        d={UNPREDICTABLE_PATH}
                        stroke="url(#mergeJourneyStroke)"
                        strokeWidth="14"
                        strokeLinecap="round"
                        style={reduced ? { pathLength: 1 } : { pathLength }}
                    />
                </svg>

                {/* Open Editorial Milestones (no cards, no rounded boxes) */}
                <div className={styles.milestonesLayer}>
                    {MILESTONES.map((item, index) => {
                        const isActive = activeIndex === index;
                        const alignClass =
                            item.align === 'left'
                                ? styles.alignLeft
                                : item.align === 'right'
                                  ? styles.alignRight
                                  : styles.alignCenter;

                        return (
                            <ScrollReveal
                                key={item.title}
                                direction={item.align === 'left' ? 'right' : item.align === 'right' ? 'left' : 'up'}
                                distance={28}
                                duration={0.85}
                                amount={0.2}
                                className={`${styles.milestoneRow} ${alignClass}`}
                            >
                                <motion.div
                                    className={`${styles.milestoneContent} ${isActive ? styles.milestoneActive : ''}`}
                                    onMouseEnter={() => setActiveIndex(index)}
                                    onMouseLeave={() => setActiveIndex(null)}
                                    onClick={() => setActiveIndex(isActive ? null : index)}
                                    whileHover={reduced ? undefined : { x: item.align === 'right' ? -6 : 6 }}
                                    transition={{ duration: 0.35, ease: EXPO_EASE }}
                                >
                                    <span
                                        className={`${styles.milestoneLetter} ${
                                            item.accent === 'rose' ? styles.letterRose : styles.letterViolet
                                        }`}
                                    >
                                        {item.letter}
                                    </span>
                                    <div className={styles.milestoneText}>
                                        <h3 className={styles.milestoneTitle}>{item.title}</h3>
                                        <p className={styles.milestoneDesc}>{item.desc}</p>
                                    </div>
                                </motion.div>
                            </ScrollReveal>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};
