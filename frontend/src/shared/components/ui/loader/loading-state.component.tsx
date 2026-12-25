import React from 'react';
import { Spinner, type SpinnerSize, type SpinnerTone } from './spinner.component';
import styles from './loading-state.module.css';

export type LoadingStateVariant = 'inline' | 'panel' | 'overlay';

export interface LoadingStateProps {
    label?: string;
    description?: string;
    variant?: LoadingStateVariant;
    size?: SpinnerSize;
    tone?: Extract<SpinnerTone, 'brand' | 'neutral'>;
    minHeight?: number | string;
    className?: string;
}

/**
 * Shared loading state container (`inline`, centered `panel`, or `overlay`)
 * for user and admin views when a skeleton layout does not apply.
 */
export const LoadingState: React.FC<LoadingStateProps> = ({
    label = 'Loading...',
    description,
    variant = 'panel',
    size,
    tone = 'brand',
    minHeight,
    className = '',
}) => {
    const effectiveSize: SpinnerSize = size ?? (variant === 'inline' ? 'sm' : 'md');

    if (variant === 'inline') {
        return (
            <span className={`${styles.inlineWrap} ${className}`.trim()} role="status" aria-live="polite">
                <Spinner size={effectiveSize} tone={tone} label={label} />
                {label && <span>{label}</span>}
            </span>
        );
    }

    const wrapClass = variant === 'overlay' ? styles.overlayWrap : styles.panelWrap;
    const minHeightStyle =
        minHeight !== undefined
            ? { minHeight: typeof minHeight === 'number' ? `${minHeight}px` : minHeight }
            : undefined;

    return (
        <div className={`${wrapClass} ${className}`.trim()} style={minHeightStyle} role="status" aria-live="polite">
            <div className={`${styles.halo} ${tone === 'neutral' ? styles.haloNeutral : ''}`.trim()}>
                <Spinner size={effectiveSize} tone={tone} label={label} />
            </div>
            {(label || description) && (
                <div className={styles.textGroup}>
                    {label && <p className={styles.label}>{label}</p>}
                    {description && <p className={styles.description}>{description}</p>}
                </div>
            )}
        </div>
    );
};

export interface TypingDotsProps {
    size?: 'sm' | 'md';
    tone?: 'brand' | 'neutral';
    label?: string;
    className?: string;
}

/**
 * Smooth GPU-composited three-dot indicator for real-time typing or AI thinking states.
 */
export const TypingDots: React.FC<TypingDotsProps> = ({
    size = 'sm',
    tone = 'brand',
    label = 'Typing',
    className = '',
}) => {
    const sizeClass = size === 'md' ? styles.dotMd : styles.dotSm;
    const toneClass = tone === 'neutral' ? styles.dotNeutral : '';

    return (
        <span className={`${styles.dotsRow} ${className}`.trim()} role="status" aria-label={label}>
            <span className={`${styles.dot} ${sizeClass} ${toneClass}`.trim()} />
            <span className={`${styles.dot} ${sizeClass} ${toneClass}`.trim()} />
            <span className={`${styles.dot} ${sizeClass} ${toneClass}`.trim()} />
        </span>
    );
};
