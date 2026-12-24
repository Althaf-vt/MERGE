import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { BUTTERY_SPRING } from './motion.constants';

export interface ScrollScaleStageProps {
    children: React.ReactNode;
    className?: string;
    minScale?: number;
    maxRotateX?: number;
    minOpacity?: number;
}

/**
 * Continuous scroll-linked stage that smoothly scales, flattens perspective,
 * and fades in/out as it travels through the viewport.
 */
export const ScrollScaleStage: React.FC<ScrollScaleStageProps> = ({
    children,
    className,
    minScale = 0.94,
    maxRotateX = 8,
    minOpacity = 0.35,
}) => {
    const ref = useRef<HTMLDivElement>(null);
    const reduced = useReducedMotion();

    const { scrollYProgress } = useScroll({
        target: ref,
        offset: ['start 0.95', 'center 0.55'],
    });

    const smoothProgress = useSpring(scrollYProgress, BUTTERY_SPRING);
    const scale = useTransform(smoothProgress, [0, 1], [minScale, 1]);
    const rotateX = useTransform(smoothProgress, [0, 1], [maxRotateX, 0]);
    const opacity = useTransform(smoothProgress, [0, 1], [minOpacity, 1]);
    const y = useTransform(smoothProgress, [0, 1], [32, 0]);

    if (reduced) {
        return <div className={className}>{children}</div>;
    }

    return (
        <div ref={ref} style={{ perspective: 1200 }}>
            <motion.div
                className={className}
                style={{
                    scale,
                    rotateX,
                    opacity,
                    y,
                    transformPerspective: 1200,
                    willChange: 'transform, opacity',
                }}
            >
                {children}
            </motion.div>
        </div>
    );
};

export interface ScrollParallaxProps {
    children: React.ReactNode;
    className?: string;
    offset?: number;
}

/**
 * Smooth spring-damped vertical parallax layer driven by scroll position.
 */
export const ScrollParallax: React.FC<ScrollParallaxProps> = ({ children, className, offset = 40 }) => {
    const ref = useRef<HTMLDivElement>(null);
    const reduced = useReducedMotion();

    const { scrollYProgress } = useScroll({
        target: ref,
        offset: ['start end', 'end start'],
    });

    const smoothProgress = useSpring(scrollYProgress, BUTTERY_SPRING);
    const y = useTransform(smoothProgress, [0, 1], [offset, -offset]);

    if (reduced) {
        return <div className={className}>{children}</div>;
    }

    return (
        <div ref={ref}>
            <motion.div className={className} style={{ y, willChange: 'transform' }}>
                {children}
            </motion.div>
        </div>
    );
};

export interface ScrollProgressBarProps {
    className?: string;
}

/**
 * Subtle top-of-viewport scroll progress indicator synced with spring physics.
 */
export const ScrollProgressBar: React.FC<ScrollProgressBarProps> = ({ className }) => {
    const reduced = useReducedMotion();
    const { scrollYProgress } = useScroll();
    const scaleX = useSpring(scrollYProgress, BUTTERY_SPRING);

    if (reduced) {
        return null;
    }

    return (
        <motion.div
            aria-hidden="true"
            className={className}
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                height: '3px',
                transformOrigin: '0% 50%',
                scaleX,
                background: 'linear-gradient(90deg, #6d28d9 0%, #ec4899 55%, #06b6d4 100%)',
                zIndex: 60,
                pointerEvents: 'none',
            }}
        />
    );
};
