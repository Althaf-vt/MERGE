import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE, MOTION_DURATION, SILK_EASE } from './motion.constants';

export interface MaskedTextRevealProps {
    children: React.ReactNode;
    className?: string;
    delay?: number;
    duration?: number;
    mode?: 'mount' | 'scroll';
    once?: boolean;
}

/**
 * Overflow-masked line reveal for hero headlines and section titles.
 */
export const MaskedTextReveal: React.FC<MaskedTextRevealProps> = ({
    children,
    className,
    delay = 0,
    duration = MOTION_DURATION.heroLine,
    mode = 'scroll',
    once = false,
}) => {
    const reduced = useReducedMotion();

    if (reduced) {
        return <span className={className}>{children}</span>;
    }

    const hiddenState = {
        opacity: 0,
        y: '105%',
        filter: 'blur(8px)',
    };

    const visibleState = {
        opacity: 1,
        y: '0%',
        filter: 'blur(0px)',
    };

    return (
        <span style={{ display: 'inline-block', overflow: 'hidden', verticalAlign: 'bottom' }}>
            <motion.span
                className={className}
                style={{ display: 'inline-block', willChange: 'transform, opacity, filter' }}
                initial={hiddenState}
                animate={mode === 'mount' ? visibleState : undefined}
                whileInView={mode === 'scroll' ? visibleState : undefined}
                viewport={mode === 'scroll' ? { once, amount: 0.25 } : undefined}
                transition={{
                    duration,
                    delay,
                    ease: EXPO_EASE,
                }}
            >
                {children}
            </motion.span>
        </span>
    );
};

export interface StaggeredLabelProps {
    text: string;
    className?: string;
    once?: boolean;
}

/**
 * Character-by-character staggered label reveal for section eyebrows.
 */
export const StaggeredLabel: React.FC<StaggeredLabelProps> = ({ text, className, once = false }) => {
    const reduced = useReducedMotion();

    if (reduced) {
        return <span className={className}>{text}</span>;
    }

    return (
        <motion.span
            className={className}
            aria-label={text}
            initial="hidden"
            whileInView="visible"
            viewport={{ once, amount: 0.3 }}
            variants={{
                hidden: {
                    transition: { staggerChildren: 0.015, staggerDirection: -1 },
                },
                visible: {
                    transition: { staggerChildren: 0.03 },
                },
            }}
        >
            <span aria-hidden="true">
                {[...text].map((char, index) => (
                    <motion.span
                        key={index}
                        style={{ display: 'inline-block' }}
                        variants={{
                            hidden: {
                                opacity: 0,
                                y: 10,
                                transition: { duration: 0.35, ease: SILK_EASE },
                            },
                            visible: {
                                opacity: 1,
                                y: 0,
                                transition: { duration: 0.5, ease: EXPO_EASE },
                            },
                        }}
                    >
                        {char === ' ' ? '\u00a0' : char}
                    </motion.span>
                ))}
            </span>
        </motion.span>
    );
};
