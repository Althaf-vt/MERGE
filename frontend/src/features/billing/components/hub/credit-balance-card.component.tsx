import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import styles from './credit-balance-card.module.css';
import type { CreditBalanceCardProps } from '../../types/billing.types';
import { usePublicSettings } from '../../../../shared/hooks/use-public-settings.hook';

export const CreditBalanceCard: React.FC<CreditBalanceCardProps> = ({ balance, isLoading = false, onBuyCredits }) => {
    const shouldReduceMotion = useReducedMotion();
    const { publicSettings } = usePublicSettings();
    const priorityCreditsEnabled = publicSettings?.priorityCreditsEnabled ?? true;
    const allowCreditPurchases = publicSettings?.allowCreditPurchases ?? true;
    const canPurchaseCredits = priorityCreditsEnabled && allowCreditPurchases;

    if (!priorityCreditsEnabled) {
        return null;
    }

    if (isLoading) {
        return (
            <div className={styles.card}>
                <div className={styles.skeleton} style={{ width: '48px', height: '48px', borderRadius: '50%' }} />
                <div className={styles.skeleton} style={{ width: '108px', height: '0.9rem' }} />
                <div className={styles.skeleton} style={{ width: '76px', height: '2.3rem' }} />
                <div className={styles.skeleton} style={{ width: '100%', height: '2.45rem', borderRadius: '9999px' }} />
            </div>
        );
    }

    return (
        <div className={styles.card}>
            <div className={styles.topMeta}>
                <div className={styles.iconWrapper} aria-hidden="true">
                    <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                    </svg>
                </div>
                <div className={styles.metaText}>
                    <span className={styles.label}>Available Credits</span>
                    <div className={styles.balanceValue}>{balance}</div>
                </div>
            </div>

            {canPurchaseCredits && onBuyCredits && (
                <motion.button
                    type="button"
                    className={styles.buyButton}
                    onClick={onBuyCredits}
                    whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                >
                    Buy Credits
                </motion.button>
            )}
        </div>
    );
};
