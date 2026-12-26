import React from 'react';
import styles from './skeleton.module.css';

export type SkeletonVariant = 'text' | 'circular' | 'rectangular' | 'rounded';
export type SkeletonTone = 'neutral' | 'brand';

export interface SkeletonProps {
    variant?: SkeletonVariant;
    tone?: SkeletonTone;
    width?: number | string;
    height?: number | string;
    lines?: number;
    gap?: number | string;
    animated?: boolean;
    className?: string;
    style?: React.CSSProperties;
}

const toCssSize = (value?: number | string): string | undefined => {
    if (value === undefined) return undefined;
    return typeof value === 'number' ? `${value}px` : value;
};

/**
 * Shared GPU-composited skeleton loader primitive for user and admin surfaces.
 * Uses `transform: translateX(...)` shimmer and respects `prefers-reduced-motion`.
 */
export const Skeleton: React.FC<SkeletonProps> = ({
    variant = 'rounded',
    tone = 'neutral',
    width,
    height,
    lines = 1,
    gap = '0.5rem',
    animated = true,
    className = '',
    style,
}) => {
    const variantClass =
        variant === 'text'
            ? styles.variantText
            : variant === 'circular'
              ? styles.variantCircular
              : variant === 'rectangular'
                ? styles.variantRectangular
                : styles.variantRounded;

    const toneClass = tone === 'brand' ? styles.toneBrand : '';
    const animatedClass = animated ? styles.animated : '';

    if (variant === 'text' && lines > 1) {
        return (
            <div
                className={`${styles.linesStack} ${className}`.trim()}
                style={{ gap: toCssSize(gap), width: toCssSize(width), ...style }}
                aria-hidden="true"
                role="presentation"
            >
                {Array.from({ length: lines }).map((_, index) => {
                    const isLastLine = index === lines - 1;
                    return (
                        <span
                            key={index}
                            className={`${styles.skeleton} ${variantClass} ${toneClass} ${animatedClass}`.trim()}
                            style={{
                                width: isLastLine ? '72%' : '100%',
                                height: toCssSize(height),
                            }}
                        />
                    );
                })}
            </div>
        );
    }

    const defaultCircularSize = variant === 'circular' && !width && !height ? '40px' : undefined;

    return (
        <span
            className={`${styles.skeleton} ${variantClass} ${toneClass} ${animatedClass} ${className}`.trim()}
            style={{
                width: toCssSize(width) ?? defaultCircularSize,
                height:
                    toCssSize(height) ??
                    (variant === 'circular' ? (toCssSize(width) ?? defaultCircularSize) : undefined),
                ...style,
            }}
            aria-hidden="true"
            role="presentation"
        />
    );
};
