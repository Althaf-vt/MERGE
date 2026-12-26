/**
 * Shared motion tokens and timing presets for buttery-smooth,
 * bidirectional scroll-driven animations across User & Admin portals.
 */

/** Quintic-out curve for silky deceleration. */
export const SILK_EASE = [0.22, 1, 0.36, 1] as const;

/** Exponential-out curve for ultra-slow, weightless settling. */
export const EXPO_EASE = [0.16, 1, 0.3, 1] as const;

/** Default viewport configuration enabling both enter and exit scroll animations. */
export const DEFAULT_VIEWPORT = {
    once: false,
    amount: 0.16,
} as const;

/** Weighted spring configuration for jitter-free scroll-linked transforms. */
export const BUTTERY_SPRING = {
    stiffness: 65,
    damping: 24,
    mass: 1.05,
    restDelta: 0.001,
} as const;

/** Default durations (in seconds) tuned for unhurried, fluid motion. */
export const MOTION_DURATION = {
    revealIn: 0.95,
    revealOut: 0.65,
    heroLine: 1.05,
    staggerStep: 0.11,
} as const;
