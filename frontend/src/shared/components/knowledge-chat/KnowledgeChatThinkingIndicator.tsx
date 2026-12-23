import React, { useEffect, useState } from 'react';
import styles from './KnowledgeChatThinkingIndicator.module.css';

interface KnowledgeChatThinkingIndicatorProps {
    readonly variant: 'member' | 'admin';
    readonly label?: string;
}

const DOTS_GRID = 3;
const DOTS_SIZE = 4;
const DOTS_GAP = 2;
const DOTS_TICK_MS = 80;
const DOTS_TRAIL = 0.3;
const DOTS_MIN_OPACITY = 0.12;
const DOTS_PHASE_STEP = 1 / 8;

const DOTS_SEED: readonly number[] = [0.55, 0.3, 0.15, 0.85, 0.55, 0.3, 1, 0.85, 0.55];

function computeSpinDotOpacities(phase: number): readonly number[] {
    const center = (DOTS_GRID - 1) / 2;
    return Array.from({ length: DOTS_GRID * DOTS_GRID }, (_, index) => {
        const col = index % DOTS_GRID;
        const row = Math.floor(index / DOTS_GRID);
        const scalar = (Math.atan2(row - center, col - center) / (2 * Math.PI) + 1) % 1;
        const behind = (phase - scalar + 1) % 1;
        const lit = Math.max(0, 1 - behind / DOTS_TRAIL) ** 1.5;
        return DOTS_MIN_OPACITY + (1 - DOTS_MIN_OPACITY) * lit;
    });
}

export const KnowledgeChatThinkingIndicator: React.FC<KnowledgeChatThinkingIndicatorProps> = ({
    variant,
    label = 'Thinking',
}) => {
    const [opacities, setOpacities] = useState<readonly number[]>(DOTS_SEED);
    const [elapsedSeconds, setElapsedSeconds] = useState(0);

    useEffect(() => {
        if (typeof window === 'undefined') return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        let phase = 0;
        const id = window.setInterval(() => {
            phase = (phase + DOTS_PHASE_STEP) % 1;
            setOpacities(computeSpinDotOpacities(phase));
        }, DOTS_TICK_MS);
        return () => window.clearInterval(id);
    }, []);

    useEffect(() => {
        const startedAt = performance.now();
        const id = window.setInterval(() => {
            setElapsedSeconds((performance.now() - startedAt) / 1000);
        }, 100);
        return () => window.clearInterval(id);
    }, []);

    const rootClass = [styles.root, variant === 'admin' ? styles.adminVariant : ''].filter(Boolean).join(' ');

    return (
        <div className={rootClass} role="status" aria-live="polite">
            <span
                aria-hidden="true"
                className={styles.dotsGrid}
                style={{
                    gridTemplateColumns: `repeat(${DOTS_GRID}, ${DOTS_SIZE}px)`,
                    gap: `${DOTS_GAP}px`,
                }}
            >
                {opacities.map((opacity, index) => (
                    <span
                        key={index}
                        className={styles.dot}
                        style={{
                            width: `${DOTS_SIZE}px`,
                            height: `${DOTS_SIZE}px`,
                            opacity,
                        }}
                    />
                ))}
            </span>
            <span className={styles.label} aria-label={label}>
                {label}
            </span>
            <span className={styles.timer}>{elapsedSeconds.toFixed(1)}s</span>
        </div>
    );
};
