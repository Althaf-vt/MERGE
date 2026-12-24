import React, { useEffect, useRef, useState } from 'react';
import {
    motion,
    useMotionValue,
    useMotionValueEvent,
    useReducedMotion,
    useScroll,
    useSpring,
    useTransform,
    type MotionValue,
} from 'motion/react';
import {
    BUTTERY_SPRING,
    EXPO_EASE,
    ScrollReveal,
    ScrollStagger,
    ScrollStaggerItem,
} from '../../../shared/components/motion';
import styles from './features-curtain.module.css';

interface FeatureItem {
    id: string;
    title: string;
    description: string;
    spotlight?: boolean;
    icon: React.ReactNode;
}

const FEATURES: FeatureItem[] = [
    {
        id: 'love-for-everyone',
        title: 'Love for Everyone',
        description: 'Inclusive matching designed around who you truly are.',
        icon: (
            <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
        ),
    },
    {
        id: 'real-verified-people',
        title: 'Real, Verified People',
        description: 'Live photo and ID checks ensure every person you meet is genuine.',
        icon: (
            <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="M9 12l2 2 4-4" />
            </svg>
        ),
    },
    {
        id: 'privacy-first',
        title: 'Privacy First',
        description: 'Private photo vaults and visibility controls keep you in charge.',
        icon: (
            <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
        ),
    },
    {
        id: 'scene-partner',
        title: 'Scene Partner',
        description: 'Practice conversations and build confidence before your first meet.',
        spotlight: true,
        icon: (
            <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
        ),
    },
    {
        id: 'lumen',
        title: 'Lumen AI',
        description: 'Your personal AI matchmaker that finds compatible matches for you daily.',
        spotlight: true,
        icon: (
            <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M12 3l1.9 5.8L20 10.7l-6.1 1.9L12 18.4l-1.9-5.8L4 10.7l6.1-1.9L12 3z" />
            </svg>
        ),
    },
    {
        id: 'safe-connections',
        title: 'Safe Connections',
        description: 'Connect at your own pace with respectful, verified introductions.',
        icon: (
            <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
        ),
    },
];

const CURTAIN_SPRING = { stiffness: 52, damping: 20, mass: 0.75 };

interface StageDimensions {
    width: number;
    height: number;
}

interface CurtainCardProps {
    item: FeatureItem;
    index: number;
    total: number;
    progress: MotionValue<number>;
    pointer: { x: MotionValue<number>; y: MotionValue<number> };
    isSpreadActive: boolean;
    stage: StageDimensions;
}

const getMobileTarget = (index: number, stage: StageDimensions) => {
    const xSpread = Math.min(stage.width * 0.245, 92);
    switch (index) {
        case 0:
            return { x: -xSpread, y: -242, rotate: -3 };
        case 1:
            return { x: xSpread, y: -242, rotate: 3 };
        case 2:
            return { x: 0, y: -124, rotate: -1.5 };
        case 3:
            return { x: 0, y: 124, rotate: 1.5 };
        case 4:
            return { x: -xSpread, y: 242, rotate: -3 };
        case 5:
        default:
            return { x: xSpread, y: 242, rotate: 3 };
    }
};

const CurtainCard: React.FC<CurtainCardProps> = ({ item, index, total, progress, pointer, isSpreadActive, stage }) => {
    const isCompact = stage.width < 640;
    const half = total / 2;
    const isLeft = index % 2 === 0;
    const wingIndex = Math.floor(index / 2); // 0, 1, 2
    const norm = half > 1 ? wingIndex / (half - 1) - 0.5 : 0; // -0.5, 0, 0.5
    const sideMult = isLeft ? -1 : 1;

    const mobileTarget = getMobileTarget(index, stage);
    const archCurve = Math.cos(norm * Math.PI) * (stage.width * 0.03);
    const desktopSpread = stage.width < 920 ? 0.33 : 0.345;
    const targetX = isCompact ? mobileTarget.x : sideMult * (stage.width * desktopSpread + archCurve);
    const targetY = isCompact ? mobileTarget.y : norm * (stage.height * 0.56);
    const targetRotate = isCompact ? mobileTarget.rotate : sideMult * (norm * 10);

    const initialX = sideMult * (wingIndex * (isCompact ? 5 : 8));
    const initialY = norm * (isCompact ? 10 : 14);
    const initialRotate = sideMult * (wingIndex * 2.5 - 2);

    const transform = useTransform([progress, pointer.x, pointer.y], ([p, px, py]: number[]) => {
        const easeP = 1 - Math.pow(1 - p, 3);
        const tx = initialX + (targetX - initialX) * easeP;
        const ty = initialY + (targetY - initialY) * easeP;

        const maxParallaxX = isCompact ? 0 : 14;
        const maxParallaxY = isCompact ? 0 : 10;

        const dx = tx + px * (isLeft ? -maxParallaxX : maxParallaxX) * easeP;
        const dy = ty + py * maxParallaxY * easeP;

        return `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    });

    const rotate = useTransform(progress, [0, 0.45, 1], [initialRotate, isLeft ? -9 : 9, targetRotate]);
    const scale = useTransform(progress, [0, 0.5, 1], [0.98, 0.96, 1]);

    return (
        <motion.div
            className={`${styles.curtainCard} ${item.spotlight ? styles.curtainCardSpotlight : ''}`}
            style={{
                zIndex: isLeft ? index + 1 : total - index,
                transform,
                rotate,
                scale,
            }}
            whileHover={
                isSpreadActive
                    ? {
                          scale: 1.07,
                          zIndex: 40,
                          rotate: 0,
                          transition: { duration: 0.35, ease: EXPO_EASE },
                      }
                    : { scale: 0.99 }
            }
            whileTap={{ scale: 1.03, zIndex: 40 }}
        >
            <div className={styles.cardIconBox}>{item.icon}</div>
            <h3 className={styles.cardTitle}>{item.title}</h3>
            <p className={styles.cardDesc}>{item.description}</p>
        </motion.div>
    );
};

export const FeaturesCurtain: React.FC = () => {
    const stageRef = useRef<HTMLDivElement>(null);
    const reduced = useReducedMotion();

    const [stage, setStage] = useState<StageDimensions>({ width: 1080, height: 580 });
    const [isMobile, setIsMobile] = useState(false);
    const [isSpreadActive, setIsSpreadActive] = useState(false);

    // Pure scroll-linked curtain progress (parts on scroll down, closes on scroll up)
    const { scrollYProgress } = useScroll({
        target: stageRef,
        offset: ['start 0.92', 'center 0.52'],
    });

    const progress = useSpring(scrollYProgress, CURTAIN_SPRING);

    useMotionValueEvent(progress, 'change', (p) => {
        setIsSpreadActive(p > 0.6);
    });

    // Pointer parallax
    const rawX = useMotionValue(0);
    const rawY = useMotionValue(0);
    const pointerX = useSpring(rawX, BUTTERY_SPRING);
    const pointerY = useSpring(rawY, BUTTERY_SPRING);

    useEffect(() => {
        const el = stageRef.current;
        if (!el) return;

        const updateDimensions = () => {
            const rect = el.getBoundingClientRect();
            setStage({ width: rect.width, height: rect.height });
            setIsMobile(window.innerWidth < 640);
        };

        updateDimensions();
        const observer = new ResizeObserver(updateDimensions);
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (reduced || e.pointerType !== 'mouse') return;
        const rect = e.currentTarget.getBoundingClientRect();
        rawX.set(((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2);
        rawY.set(((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2);
    };

    const handlePointerLeave = () => {
        rawX.set(0);
        rawY.set(0);
    };

    const textY = useTransform(progress, [0.22, 0.85], [32, 0]);
    const textOpacity = useTransform(progress, [0.25, 0.8], [0, 1]);
    const lineScale = useTransform(progress, [0.3, 0.85], [0, 1]);

    // Mobile (< 640px) 2-column animated grid & reduced-motion accessible fallback
    if (isMobile || reduced) {
        return (
            <section id="features" className={styles.mobileSection}>
                <ScrollReveal direction="up" distance={24} duration={0.85} amount={0.1}>
                    <div className={styles.mobileHeader}>
                        <h2 className={styles.centerTitle}>
                            A <span className={styles.accentPrimary}>Space</span>
                            <br />
                            Designed for <span className={styles.accentSecondary}>You</span>
                        </h2>
                        <div className={styles.centerDivider} />
                        <p className={styles.centerSubtitle}>Trusted, inclusive, and built on privacy.</p>
                    </div>
                </ScrollReveal>

                <ScrollStagger className={styles.mobileGrid} staggerDelay={0.09}>
                    {FEATURES.map((item) => (
                        <ScrollStaggerItem
                            key={item.id}
                            className={`${styles.mobileCard} ${item.spotlight ? styles.curtainCardSpotlight : ''}`}
                        >
                            <div className={styles.cardIconBox}>{item.icon}</div>
                            <h3 className={styles.cardTitle}>{item.title}</h3>
                            <p className={styles.cardDesc}>{item.description}</p>
                        </ScrollStaggerItem>
                    ))}
                </ScrollStagger>
            </section>
        );
    }

    return (
        <section id="features" className={styles.curtainSection}>
            <div
                ref={stageRef}
                onPointerMove={handlePointerMove}
                onPointerLeave={handlePointerLeave}
                className={styles.stage}
                role="region"
                aria-label="A Space Designed for You"
            >
                <div className={styles.stageGridPattern} aria-hidden="true" />

                {/* Center Editorial Headline revealed as wings part */}
                <motion.div className={styles.centerEditorial} style={{ y: textY, opacity: textOpacity }}>
                    <h2 className={styles.centerTitle}>
                        A <span className={styles.accentPrimary}>Space</span>
                        <br />
                        Designed for <span className={styles.accentSecondary}>You</span>
                    </h2>
                    <motion.div className={styles.centerDivider} style={{ scaleX: lineScale }} />
                    <p className={styles.centerSubtitle}>Trusted, inclusive, and built on privacy.</p>
                </motion.div>

                {/* Bilateral Curtain Cards */}
                <div className={styles.cardsLayer}>
                    {FEATURES.map((item, i) => (
                        <CurtainCard
                            key={item.id}
                            item={item}
                            index={i}
                            total={FEATURES.length}
                            progress={progress}
                            pointer={{ x: pointerX, y: pointerY }}
                            isSpreadActive={isSpreadActive}
                            stage={stage}
                        />
                    ))}
                </div>
            </div>
        </section>
    );
};
