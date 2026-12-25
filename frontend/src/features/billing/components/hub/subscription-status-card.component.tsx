import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { SubscriptionStatusCardProps } from '../../types/billing.types';
import { ENTITLEMENT_DETAILS, SUBSCRIPTION_STATUS_CONFIG } from '../../constants/billing.constants';
import { usePublicSettings } from '../../../../shared/hooks/use-public-settings.hook';
import styles from './subscription-status-card.module.css';

export const SubscriptionStatusCard: React.FC<SubscriptionStatusCardProps> = ({
    subscription,
    planName,
    isLoading = false,
    canUpgrade = false,
    onManageSubscription,
    onUpgrade,
}) => {
    const shouldReduceMotion = useReducedMotion();
    const { publicSettings } = usePublicSettings();
    const subscriptionsEnabled = publicSettings?.subscriptionsEnabled ?? true;
    const allowSubscriptionPurchases = publicSettings?.allowSubscriptionPurchases ?? true;
    const canPurchaseSubscriptions = subscriptionsEnabled && allowSubscriptionPurchases;

    if (isLoading) {
        return (
            <div className={styles.card}>
                <div className={styles.topRow}>
                    <div className={styles.skeletonCol}>
                        <div className={styles.skeleton} style={{ width: '44%', height: '1.75rem' }} />
                        <div className={styles.skeleton} style={{ width: '68%', height: '0.95rem' }} />
                    </div>
                    <div
                        className={styles.skeleton}
                        style={{ width: '150px', height: '2.5rem', borderRadius: '9999px' }}
                    />
                </div>
                <div className={styles.skeletonPills}>
                    <div
                        className={styles.skeleton}
                        style={{ width: '110px', height: '1.85rem', borderRadius: '9999px' }}
                    />
                    <div
                        className={styles.skeleton}
                        style={{ width: '132px', height: '1.85rem', borderRadius: '9999px' }}
                    />
                    <div
                        className={styles.skeleton}
                        style={{ width: '98px', height: '1.85rem', borderRadius: '9999px' }}
                    />
                </div>
            </div>
        );
    }

    const isActive = Boolean(subscription?.isActive);
    const statusKey = subscription?.status || 'INACTIVE';
    const statusMeta = SUBSCRIPTION_STATUS_CONFIG[statusKey] || SUBSCRIPTION_STATUS_CONFIG.INACTIVE;

    const formattedDate = subscription?.currentPeriodEnd
        ? new Date(subscription.currentPeriodEnd).toLocaleDateString('en-US', {
              month: 'long',
              day: 'numeric',
              year: 'numeric',
          })
        : null;

    const getBadgeClass = (variant: string) => {
        switch (variant) {
            case 'success':
                return styles.badgeSuccess;
            case 'warning':
                return styles.badgeWarning;
            case 'danger':
                return styles.badgeDanger;
            case 'info':
                return styles.badgeInfo;
            default:
                return styles.badgeMuted;
        }
    };

    const entitlements = subscription?.entitlements || [];

    return (
        <div className={`${styles.card} ${isActive ? styles.cardActive : ''}`}>
            <div className={styles.topRow}>
                <div className={styles.infoBlock}>
                    <div className={styles.planHeader}>
                        <h2 className={styles.planTitle}>{isActive ? planName || 'Premium Plan' : 'Free Plan'}</h2>
                        <span className={`${styles.badge} ${getBadgeClass(statusMeta.variant)}`}>
                            {statusMeta.label}
                        </span>
                    </div>

                    <p className={styles.renewalText}>
                        {isActive
                            ? subscription?.autoRenew
                                ? `Renews on ${formattedDate}`
                                : `Auto-renewal paused • Access until ${formattedDate}`
                            : !subscriptionsEnabled
                              ? 'Subscription plans are currently unavailable.'
                              : !allowSubscriptionPurchases
                                ? 'New subscription purchases are currently paused.'
                                : 'Upgrade to unlock Scene Partner coaching, 5 daily matches, and deep lifestyle filters.'}
                    </p>
                </div>

                {isActive ? (
                    <div className={styles.actionsGroup}>
                        {canPurchaseSubscriptions && canUpgrade && onUpgrade && (
                            <motion.button
                                type="button"
                                className={styles.primaryButton}
                                onClick={onUpgrade}
                                whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                            >
                                Upgrade Plan
                            </motion.button>
                        )}
                        <motion.button
                            type="button"
                            className={styles.secondaryButton}
                            onClick={onManageSubscription}
                            whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                            whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                        >
                            Manage Subscription
                        </motion.button>
                    </div>
                ) : (
                    canPurchaseSubscriptions &&
                    onUpgrade && (
                        <motion.button
                            type="button"
                            className={styles.primaryButton}
                            onClick={onUpgrade}
                            whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                            whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                        >
                            Upgrade to Premium
                        </motion.button>
                    )
                )}
            </div>

            {entitlements.length > 0 && (
                <div className={styles.entitlementsList}>
                    {entitlements.map((ent) => {
                        const detail = ENTITLEMENT_DETAILS[ent];
                        const label = detail ? detail.title : ent;
                        return (
                            <span key={ent} className={styles.entitlementPill}>
                                <span className={styles.pillIcon} aria-hidden="true">
                                    <svg
                                        width="12"
                                        height="12"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="2.8"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                </span>
                                {label}
                            </span>
                        );
                    })}
                </div>
            )}
        </div>
    );
};
