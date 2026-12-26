import React from 'react';
import styles from './spinner.module.css';

export type SpinnerSize = 'xs' | 'sm' | 'md' | 'lg';
export type SpinnerTone = 'brand' | 'neutral' | 'inverted' | 'danger';

export interface SpinnerProps {
    size?: SpinnerSize;
    tone?: SpinnerTone;
    label?: string;
    className?: string;
}

/**
 * Shared GPU-composited circular spinner for buttons, inline actions, and loading panels.
 */
export const Spinner: React.FC<SpinnerProps> = ({ size = 'sm', tone = 'brand', label = 'Loading', className = '' }) => {
    const sizeClass =
        size === 'xs' ? styles.sizeXs : size === 'md' ? styles.sizeMd : size === 'lg' ? styles.sizeLg : styles.sizeSm;

    const toneClass =
        tone === 'neutral'
            ? styles.toneNeutral
            : tone === 'inverted'
              ? styles.toneInverted
              : tone === 'danger'
                ? styles.toneDanger
                : styles.toneBrand;

    return (
        <span
            className={`${styles.spinner} ${sizeClass} ${toneClass} ${className}`.trim()}
            role="status"
            aria-label={label}
        />
    );
};
