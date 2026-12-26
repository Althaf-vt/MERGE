import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE } from '../../../../shared/components/motion';
import type { ManageSubscriptionCardProps } from '../../types/billing.types';
import { ENTITLEMENT_DETAILS, SUBSCRIPTION_STATUS_CONFIG } from '../../constants/billing.constants';
import { usePublicSettings } from '../../../../shared/hooks/use-public-settings.hook';
import styles from './manage-subscription-card.module.css';

export const ManageSubscriptionCard: React.FC<ManageSubscriptionCardProps> = ({
    subscription,
    planName = 'Premium Plan',
    planPriceFormatted = '₹999 / month',
    billingPeriodLabel = 'Monthly Billing',
    isLoading = false,
    isUpdatingAutoRenew = false,
    canUpgrade = false,
    onToggleAutoRenew,
    onViewBillingHistory,
    onCancelSubscription,
    onUpgrade,
}) => {
    const shouldReduceMotion = useReducedMotion();
    const { publicSettings } = usePublicSettings();
    const platformName = publicSettings?.platformName?.trim() || 'MERGE';
    const subscriptionsEnabled = publicSettings?.subscriptionsEnabled ?? true;
    const allowSubscriptionPurchases = publicSettings?.allowSubscriptionPurchases ?? true;
    const canPurchaseSubscriptions = subscriptionsEnabled && allowSubscriptionPurchases;

    if (isLoading) {
        return (
            <div className={styles.container}>
                <div className={styles.sectionCard}>
                    <div className={styles.skeleton} style={{ width: '170px', height: '1.35rem' }} />
                    <div
                        className={styles.skeleton}
                        style={{ width: '100%', height: '3.4rem', borderRadius: '14px' }}
                    />
                    <div className={styles.skeleton} style={{ width: '100%', height: '4rem', borderRadius: '14px' }} />
                </div>
                <div className={styles.sectionCard}>
                    <div className={styles.skeleton} style={{ width: '145px', height: '1.25rem' }} />
                    <div
                        className={styles.skeleton}
                        style={{ width: '100%', height: '2.5rem', borderRadius: '14px' }}
                    />
                </div>
            </div>
        );
    }

    const isActive = Boolean(subscription?.isActive);
    const statusKey = subscription?.status || 'INACTIVE';
    const statusMeta = SUBSCRIPTION_STATUS_CONFIG[statusKey] || SUBSCRIPTION_STATUS_CONFIG.INACTIVE;
    const autoRenew = Boolean(subscription?.autoRenew);

    const formattedDate = subscription?.currentPeriodEnd
        ? new Date(subscription.currentPeriodEnd).toLocaleDateString('en-US', {
              month: 'short',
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
            default:
                return styles.badgeMuted;
        }
    };

    const entitlements = subscription?.entitlements || [];
    const isToggleDisabled = isUpdatingAutoRenew || !isActive || (!autoRenew && !canPurchaseSubscriptions);

    const cardAnimation = (delay: number) => ({
        initial: shouldReduceMotion ? false : { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: shouldReduceMotion ? 0 : 0.36, delay: shouldReduceMotion ? 0 : delay, ease: EXPO_EASE },
    });

    return (
        <div className={styles.container}>
            <motion.div
                className={`${styles.sectionCard} ${isActive ? styles.sectionCardActive : ''}`}
                {...cardAnimation(0.03)}
            >
                <div className={styles.planHeader}>
                    <div className={styles.planInfoLeft}>
                        <div className={styles.planIcon} aria-hidden="true">
                            <svg
                                width="22"
                                height="22"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.1"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                            </svg>
                        </div>
                        <div className={styles.planText}>
                            <h3 className={styles.planName}>{isActive ? planName : 'Free Plan'}</h3>
                            <p className={styles.planSubtext}>
                                {isActive ? `${platformName} Premium • ${billingPeriodLabel}` : 'Basic Membership'}
                            </p>
                        </div>
                    </div>

                    <span className={`${styles.badge} ${getBadgeClass(statusMeta.variant)}`}>{statusMeta.label}</span>
                </div>

                <div className={styles.detailsGrid}>
                    <div className={styles.detailTile}>
                        <span className={styles.detailLabel}>Plan Cost</span>
                        <span className={styles.detailValue}>{isActive ? planPriceFormatted : '₹0 / month'}</span>
                    </div>

                    <div className={styles.detailTile}>
                        <span className={styles.detailLabel}>{autoRenew ? 'Next Renewal' : 'Access Ends'}</span>
                        <span className={styles.detailValue}>{formattedDate || '—'}</span>
                    </div>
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
            </motion.div>

            <motion.div className={styles.sectionCard} {...cardAnimation(0.08)}>
                <h3 className={styles.sectionTitle}>Billing & Renewal</h3>

                <div className={styles.toggleRow}>
                    <div className={styles.toggleTextLeft}>
                        <span className={styles.toggleLabel}>Auto-Renewal</span>
                        <span className={styles.toggleSubtext}>
                            {isActive
                                ? autoRenew
                                    ? `Your subscription will renew automatically on ${formattedDate}.`
                                    : canPurchaseSubscriptions
                                      ? `Auto-renewal is paused. Access remains active until ${formattedDate}.`
                                      : `Auto-renewal is paused. Access remains active until ${formattedDate}.`
                                : canPurchaseSubscriptions
                                  ? 'Subscribe to a premium plan to enable recurring membership benefits.'
                                  : 'New subscription purchases are currently unavailable.'}
                        </span>
                    </div>

                    <button
                        type="button"
                        role="switch"
                        aria-checked={autoRenew}
                        aria-label="Toggle auto-renewal"
                        disabled={isToggleDisabled}
                        className={`${styles.switchTrack} ${autoRenew ? styles.switchTrackOn : ''} ${
                            isToggleDisabled ? styles.switchTrackDisabled : ''
                        }`}
                        onClick={() => {
                            if (isToggleDisabled) return;
                            if (!autoRenew && !canPurchaseSubscriptions) return;
                            onToggleAutoRenew(!autoRenew);
                        }}
                    >
                        <motion.span
                            className={styles.switchThumb}
                            animate={{ x: autoRenew ? 20 : 0 }}
                            transition={
                                shouldReduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 32 }
                            }
                        />
                    </button>
                </div>
            </motion.div>

            <motion.div className={styles.sectionCard} {...cardAnimation(0.13)}>
                <h3 className={styles.sectionTitle}>Subscription Actions</h3>
                <p className={styles.actionsSubtext}>
                    {isActive
                        ? 'If you cancel, your Premium benefits stay active until the end of your current billing period.'
                        : canPurchaseSubscriptions
                          ? 'Upgrade anytime to activate Scene Partner coaching and premium discovery benefits.'
                          : 'New subscription purchases are currently unavailable.'}
                </p>

                <div className={styles.actionsRow}>
                    <motion.button
                        type="button"
                        className={styles.historyButton}
                        onClick={onViewBillingHistory}
                        whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                        whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                    >
                        View Billing History
                    </motion.button>

                    {isActive && canPurchaseSubscriptions && canUpgrade && onUpgrade && (
                        <motion.button
                            type="button"
                            className={styles.upgradeButton}
                            onClick={onUpgrade}
                            whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                            whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                        >
                            Upgrade Plan
                        </motion.button>
                    )}

                    {isActive ? (
                        autoRenew ? (
                            <motion.button
                                type="button"
                                className={styles.cancelButton}
                                onClick={onCancelSubscription}
                                whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                            >
                                Cancel Subscription
                            </motion.button>
                        ) : (
                            canPurchaseSubscriptions && (
                                <motion.button
                                    type="button"
                                    className={styles.upgradeButton}
                                    onClick={() => onToggleAutoRenew(true)}
                                    disabled={isUpdatingAutoRenew}
                                    whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                                    whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                                >
                                    Reactivate Auto-Renewal
                                </motion.button>
                            )
                        )
                    ) : (
                        canPurchaseSubscriptions &&
                        onUpgrade && (
                            <motion.button
                                type="button"
                                className={styles.upgradeButton}
                                onClick={onUpgrade}
                                whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                            >
                                Upgrade to Premium
                            </motion.button>
                        )
                    )}
                </div>
            </motion.div>
        </div>
    );
};
