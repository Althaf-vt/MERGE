import React from 'react';
import { motion, useReducedMotion, type Variants } from 'motion/react';
import { EXPO_EASE, MOTION_DURATION, SILK_EASE } from './motion.constants';

export type RevealDirection = 'up' | 'down' | 'left' | 'right' | 'none';

export interface ScrollRevealProps {
    children: React.ReactNode;
    className?: string;
    direction?: RevealDirection;
    distance?: number;
    duration?: number;
    delay?: number;
    blur?: number;
    scale?: number;
    amount?: number | 'some' | 'all';
    once?: boolean;
}

const getOffset = (direction: RevealDirection, distance: number) => {
    switch (direction) {
        case 'up':
            return { x: 0, y: distance };
        case 'down':
            return { x: 0, y: -distance };
        case 'left':
            return { x: distance, y: 0 };
        case 'right':
            return { x: -distance, y: 0 };
        case 'none':
        default:
            return { x: 0, y: 0 };
    }
};

/**
 * Bidirectional scroll reveal that glides elements into view and softly
 * recedes when scrolled out of the viewport.
 */
export const ScrollReveal: React.FC<ScrollRevealProps> = ({
    children,
    className,
    direction = 'up',
    distance = 40,
    duration = MOTION_DURATION.revealIn,
    delay = 0,
    blur = 6,
    scale = 0.985,
    amount = 0.16,
    once = false,
}) => {
    const reduced = useReducedMotion();
    const offset = getOffset(direction, distance);

    if (reduced) {
        return <div className={className}>{children}</div>;
    }

    return (
        <motion.div
            className={className}
            initial={{
                opacity: 0,
                x: offset.x,
                y: offset.y,
                scale,
                filter: blur > 0 ? `blur(${blur}px)` : 'blur(0px)',
            }}
            whileInView={{
                opacity: 1,
                x: 0,
                y: 0,
                scale: 1,
                filter: 'blur(0px)',
            }}
            viewport={{ once, amount }}
            transition={{
                duration,
                delay,
                ease: EXPO_EASE,
            }}
            style={{ willChange: 'transform, opacity, filter' }}
        >
            {children}
        </motion.div>
    );
};

export interface ScrollStaggerProps {
    children: React.ReactNode;
    className?: string;
    staggerDelay?: number;
    delayChildren?: number;
    amount?: number | 'some' | 'all';
    once?: boolean;
}

/**
 * Orchestrates staggered child animations in both enter and exit scroll directions.
 */
export const ScrollStagger: React.FC<ScrollStaggerProps> = ({
    children,
    className,
    staggerDelay = MOTION_DURATION.staggerStep,
    delayChildren = 0.08,
    amount = 0.14,
    once = false,
}) => {
    const reduced = useReducedMotion();

    if (reduced) {
        return <div className={className}>{children}</div>;
    }

    const containerVariants: Variants = {
        hidden: {
            transition: {
                staggerChildren: staggerDelay * 0.6,
                staggerDirection: -1,
            },
        },
        visible: {
            transition: {
                staggerChildren: staggerDelay,
                delayChildren,
            },
        },
    };

    return (
        <motion.div
            className={className}
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once, amount }}
        >
            {children}
        </motion.div>
    );
};

export interface ScrollStaggerItemProps {
    children: React.ReactNode;
    className?: string;
    distance?: number;
    blur?: number;
    duration?: number;
}

/**
 * Individual staggered item paired with ScrollStagger.
 */
export const ScrollStaggerItem: React.FC<ScrollStaggerItemProps> = ({
    children,
    className,
    distance = 36,
    blur = 5,
    duration = MOTION_DURATION.revealIn,
}) => {
    const reduced = useReducedMotion();

    if (reduced) {
        return <div className={className}>{children}</div>;
    }

    const itemVariants: Variants = {
        hidden: {
            opacity: 0,
            y: distance,
            scale: 0.98,
            filter: blur > 0 ? `blur(${blur}px)` : 'blur(0px)',
            transition: {
                duration: MOTION_DURATION.revealOut,
                ease: SILK_EASE,
            },
        },
        visible: {
            opacity: 1,
            y: 0,
            scale: 1,
            filter: 'blur(0px)',
            transition: {
                duration,
                ease: EXPO_EASE,
            },
        },
    };

    return (
        <motion.div className={className} variants={itemVariants} style={{ willChange: 'transform, opacity, filter' }}>
            {children}
        </motion.div>
    );
};
