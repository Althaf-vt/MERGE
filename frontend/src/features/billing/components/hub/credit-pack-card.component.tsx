import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { CreditPackCardProps } from '../../types/billing.types';
import { formatCurrencyDisplay } from '../../utils/currency.util';
import { getEffectiveOffer } from '../../utils/billing-offers.util';
import styles from './credit-pack-card.module.css';

export const CreditPackCard: React.FC<CreditPackCardProps> = ({ pack, isSelected, onSelect, disabled = false }) => {
    const shouldReduceMotion = useReducedMotion();
    const displayName = pack.name.replace(/\s*\(\d+\s*Credits\)/i, '').trim();

    const effectiveOffer = getEffectiveOffer(pack.offers);
    const hasDiscount = Boolean(
        effectiveOffer && pack.effectivePrice && pack.effectivePrice.amount < pack.price.amount,
    );

    const handleClick = () => {
        if (!disabled) {
            onSelect(pack);
        }
    };

    return (
        <motion.div
            className={`${styles.card} ${isSelected ? styles.selected : ''} ${disabled ? styles.disabled : ''}`}
            onClick={handleClick}
            role="button"
            tabIndex={disabled ? -1 : 0}
            onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
                    e.preventDefault();
                    onSelect(pack);
                }
            }}
            aria-pressed={isSelected}
            aria-disabled={disabled}
            whileHover={shouldReduceMotion || disabled ? undefined : { y: -3 }}
            whileTap={shouldReduceMotion || disabled ? undefined : { scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
        >
            {isSelected && !shouldReduceMotion && (
                <motion.span
                    layoutId="credit-pack-selected-ring"
                    className={styles.selectedRing}
                    transition={{ type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }}
                    aria-hidden="true"
                />
            )}

            <div className={styles.badgeSlot}>
                {effectiveOffer ? (
                    <span className={styles.discountBadge}>
                        {effectiveOffer.name ? `${effectiveOffer.name} • ` : ''}Save {effectiveOffer.discountPercentage}
                        %
                    </span>
                ) : pack.badge ? (
                    <span className={styles.badge}>{pack.badge}</span>
                ) : null}
            </div>

            <span className={styles.packName}>{displayName}</span>

            <div className={styles.creditsRow}>
                <span className={styles.creditsCount}>{pack.creditsCount}</span>
                <span className={styles.creditsLabel}>Credits</span>
            </div>

            <div className={styles.priceTag}>
                {hasDiscount ? (
                    <>
                        <span className={styles.effectivePrice}>
                            {formatCurrencyDisplay(pack.effectivePrice?.formatted || pack.price.formatted)}
                        </span>
                        <span className={styles.strikePrice}>{formatCurrencyDisplay(pack.price.formatted)}</span>
                    </>
                ) : (
                    <span>{formatCurrencyDisplay(pack.price.formatted)}</span>
                )}
            </div>

            <button
                type="button"
                className={styles.selectButton}
                onClick={(e) => {
                    e.stopPropagation();
                    handleClick();
                }}
                disabled={disabled}
            >
                {isSelected ? 'Selected' : 'Select'}
            </button>
        </motion.div>
    );
};
