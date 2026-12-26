import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SILK_EASE } from '../../../../shared/components/motion';
import { Modal } from '../../../../shared/components/ui/modal/modal.component';
import { usePreviewSubscriptionUpgradeQuery } from '../../api/billing.api';
import { BILLING_PERIOD_RANK } from '../../constants/billing.constants';
import type { UpgradePlanModalProps } from '../../types/billing.types';
import { formatCurrencyAmount, formatCurrencyDisplay } from '../../utils/currency.util';
import { getEffectiveOffer } from '../../utils/billing-offers.util';
import { usePublicSettings } from '../../../../shared/hooks/use-public-settings.hook';
import styles from './upgrade-plan-modal.module.css';

const PLAN_FEATURES = [
    'Unlimited Scene Partner sessions',
    '5 daily high-quota matches',
    'Deep compatibility lifestyle filters',
    'Priority chat requests & placement',
];

export const UpgradePlanModal: React.FC<UpgradePlanModalProps> = ({
    isOpen,
    onClose,
    plans = [],
    currentSubscription = null,
    isLoading = false,
    isProcessing = false,
    onUpgrade,
}) => {
    const shouldReduceMotion = useReducedMotion();
    const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
    const { publicSettings } = usePublicSettings();
    const subscriptionsEnabled = publicSettings?.subscriptionsEnabled ?? true;
    const allowSubscriptionPurchases = publicSettings?.allowSubscriptionPurchases ?? true;
    const canPurchaseSubscriptions = subscriptionsEnabled && allowSubscriptionPurchases;

    const isActiveSubscriber = Boolean(currentSubscription?.isActive);
    const currentPlan = isActiveSubscriber ? plans.find((p) => p.id === currentSubscription?.planId) || null : null;
    const currentRank = currentPlan ? BILLING_PERIOD_RANK[currentPlan.billingPeriod] : 0;

    const eligiblePlans = plans.filter(
        (p) => !isActiveSubscriber || !currentPlan || BILLING_PERIOD_RANK[p.billingPeriod] > currentRank,
    );

    const selectedPlan =
        eligiblePlans.find((p) => p.id === selectedPlanId) ||
        eligiblePlans.find((p) => p.billingPeriod === 'ANNUAL') ||
        eligiblePlans[0] ||
        null;
    const resolvedSelectedPlanId = selectedPlan?.id ?? null;

    const shouldFetchPreview = Boolean(
        isOpen && canPurchaseSubscriptions && isActiveSubscriber && currentPlan && selectedPlan,
    );
    const { data: previewResponse, isFetching: isPreviewLoading } = usePreviewSubscriptionUpgradeQuery(
        selectedPlan?.id ?? '',
        { skip: !shouldFetchPreview },
    );
    const preview = shouldFetchPreview ? (previewResponse?.data ?? null) : null;

    const handleUpgradeClick = () => {
        if (canPurchaseSubscriptions && selectedPlan && !isProcessing && (!isActiveSubscriber || preview?.isEligible)) {
            onUpgrade(selectedPlan);
        }
    };

    const ctaAmountFormatted =
        isActiveSubscriber && preview?.isEligible
            ? formatCurrencyAmount(preview.payableAmount, preview.currency)
            : formatCurrencyDisplay(selectedPlan?.effectivePrice?.formatted || selectedPlan?.price.formatted);

    const isHighestTier = Boolean(isActiveSubscriber && currentPlan && eligiblePlans.length === 0);

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            size="lg"
            maxWidth={860}
            disableClose={isProcessing}
            ariaLabel={isActiveSubscriber ? 'Upgrade your membership' : 'Choose a membership plan'}
            className={styles.modalShell}
        >
            <div className={styles.content}>
                <div className={styles.header}>
                    <h2 className={styles.title}>
                        {isActiveSubscriber ? 'Upgrade Your Membership' : 'Choose Your Membership'}
                    </h2>
                    <p className={styles.subtitle}>
                        {isActiveSubscriber
                            ? 'Switch to a higher plan anytime — your unused subscription value is credited automatically.'
                            : 'Unlock deeper connections, Scene Partner coaching, and advanced compatibility filters.'}
                    </p>
                </div>

                {isLoading ? (
                    <div className={styles.loadingState}>Loading membership plans...</div>
                ) : !canPurchaseSubscriptions ? (
                    <div className={styles.highestTierNotice}>
                        {!subscriptionsEnabled
                            ? 'Subscriptions are currently unavailable.'
                            : 'New subscription purchases and plan upgrades are currently paused.'}
                    </div>
                ) : (
                    <>
                        <div className={styles.plansGrid}>
                            {plans.map((plan) => {
                                const planRank = BILLING_PERIOD_RANK[plan.billingPeriod];
                                const isCurrentPlan = Boolean(isActiveSubscriber && currentPlan?.id === plan.id);
                                const isLowerTier = Boolean(
                                    isActiveSubscriber && currentPlan && planRank < currentRank,
                                );
                                const isPlanDisabled = isCurrentPlan || isLowerTier;
                                const isSelected = !isPlanDisabled && resolvedSelectedPlanId === plan.id;
                                const isAnnual = plan.billingPeriod === 'ANNUAL';
                                const activeOffer = getEffectiveOffer(plan.offers);
                                const hasDiscount = Boolean(
                                    activeOffer &&
                                    plan.effectivePrice &&
                                    plan.effectivePrice.amount < plan.price.amount,
                                );

                                const periodLabel =
                                    plan.billingPeriod === 'MONTHLY'
                                        ? '/month'
                                        : plan.billingPeriod === 'QUARTERLY'
                                          ? '/quarter'
                                          : '/year';

                                return (
                                    <motion.div
                                        key={plan.id}
                                        className={`${styles.planCard} ${isSelected ? styles.planCardSelected : ''} ${
                                            isPlanDisabled ? styles.planCardDisabled : ''
                                        }`}
                                        onClick={() => {
                                            if (!isPlanDisabled) {
                                                setSelectedPlanId(plan.id);
                                            }
                                        }}
                                        role="button"
                                        tabIndex={isPlanDisabled ? -1 : 0}
                                        onKeyDown={(e) => {
                                            if (!isPlanDisabled && (e.key === 'Enter' || e.key === ' ')) {
                                                e.preventDefault();
                                                setSelectedPlanId(plan.id);
                                            }
                                        }}
                                        aria-pressed={isSelected}
                                        aria-disabled={isPlanDisabled}
                                        whileHover={shouldReduceMotion || isPlanDisabled ? undefined : { y: -3 }}
                                        whileTap={shouldReduceMotion || isPlanDisabled ? undefined : { scale: 0.985 }}
                                        transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                                    >
                                        {isSelected && !shouldReduceMotion && (
                                            <motion.span
                                                layoutId="upgrade-plan-selected-ring"
                                                className={styles.selectedRing}
                                                transition={{ type: 'spring', stiffness: 320, damping: 26, mass: 0.9 }}
                                                aria-hidden="true"
                                            />
                                        )}

                                        <div className={styles.badgeSlot}>
                                            {isCurrentPlan ? (
                                                <span className={styles.currentBadge}>Current Plan</span>
                                            ) : activeOffer ? (
                                                <span className={styles.discountBadge}>
                                                    {activeOffer.name ? `${activeOffer.name} • ` : ''}Save{' '}
                                                    {activeOffer.discountPercentage}%
                                                </span>
                                            ) : isAnnual ? (
                                                <span className={styles.popularBadge}>Best Value</span>
                                            ) : null}
                                        </div>

                                        <h3 className={styles.planName}>{plan.name}</h3>

                                        <div className={styles.priceWrapper}>
                                            <span className={styles.amount}>
                                                {formatCurrencyDisplay(
                                                    plan.effectivePrice?.formatted || plan.price.formatted,
                                                )}
                                            </span>
                                            {hasDiscount && (
                                                <span className={styles.strikePrice}>
                                                    {formatCurrencyDisplay(plan.price.formatted)}
                                                </span>
                                            )}
                                            <span className={styles.interval}>{periodLabel}</span>
                                        </div>

                                        <ul className={styles.featuresList}>
                                            {PLAN_FEATURES.map((feature) => (
                                                <li key={feature} className={styles.featureItem}>
                                                    <span className={styles.featureCheck} aria-hidden="true">
                                                        <svg
                                                            width="13"
                                                            height="13"
                                                            viewBox="0 0 24 24"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth="2.6"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                        >
                                                            <polyline points="20 6 9 17 4 12" />
                                                        </svg>
                                                    </span>
                                                    <span>{feature}</span>
                                                </li>
                                            ))}
                                        </ul>

                                        <button
                                            type="button"
                                            className={styles.selectButton}
                                            disabled={isPlanDisabled}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (!isPlanDisabled) {
                                                    setSelectedPlanId(plan.id);
                                                }
                                            }}
                                        >
                                            {isCurrentPlan
                                                ? 'Current Plan'
                                                : isLowerTier
                                                  ? 'Lower Tier'
                                                  : isSelected
                                                    ? 'Selected'
                                                    : 'Select Plan'}
                                        </button>
                                    </motion.div>
                                );
                            })}
                        </div>

                        {isHighestTier && (
                            <div className={styles.highestTierNotice}>
                                You are already on our highest membership tier.
                            </div>
                        )}

                        <AnimatePresence mode="wait">
                            {isActiveSubscriber && selectedPlan && !isHighestTier && (
                                <motion.div
                                    key={selectedPlan.id}
                                    className={styles.breakdownCard}
                                    initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                                    transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: SILK_EASE }}
                                >
                                    {isPreviewLoading ? (
                                        <p className={styles.breakdownLoading}>
                                            Calculating your remaining balance credit...
                                        </p>
                                    ) : preview?.isEligible ? (
                                        <>
                                            <div className={styles.breakdownRow}>
                                                <span>{selectedPlan.name}</span>
                                                <span>
                                                    {formatCurrencyAmount(preview.targetPlanPrice, preview.currency)}
                                                </span>
                                            </div>
                                            <div className={`${styles.breakdownRow} ${styles.breakdownCredit}`}>
                                                <span>
                                                    Unused {preview.currentPlan?.name || 'Current Plan'} credit (
                                                    {preview.remainingDaysApprox} days left)
                                                </span>
                                                <span>
                                                    −
                                                    {formatCurrencyAmount(preview.unusedCreditAmount, preview.currency)}
                                                </span>
                                            </div>
                                            <div className={styles.breakdownTotal}>
                                                <span>Payable Today</span>
                                                <span>
                                                    {formatCurrencyAmount(preview.payableAmount, preview.currency)}
                                                </span>
                                            </div>
                                            <p className={styles.breakdownNote}>
                                                Starts immediately and stays valid until{' '}
                                                {new Date(preview.newPeriodEnd).toLocaleDateString('en-US', {
                                                    month: 'short',
                                                    day: 'numeric',
                                                    year: 'numeric',
                                                })}
                                                .
                                            </p>
                                        </>
                                    ) : (
                                        preview?.ineligibleReason && (
                                            <p className={styles.breakdownError}>{preview.ineligibleReason}</p>
                                        )
                                    )}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div className={styles.footerActions}>
                            <motion.button
                                type="button"
                                className={styles.upgradeButton}
                                onClick={handleUpgradeClick}
                                disabled={
                                    !selectedPlan ||
                                    isProcessing ||
                                    isHighestTier ||
                                    (isActiveSubscriber && (isPreviewLoading || !preview?.isEligible))
                                }
                                whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                                whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
                                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                            >
                                {isProcessing ? (
                                    <>
                                        <span className={styles.spinner} aria-hidden="true" />
                                        <span>Processing Checkout...</span>
                                    </>
                                ) : (
                                    <span>
                                        Upgrade to {selectedPlan?.name || 'Premium'} ({ctaAmountFormatted})
                                    </span>
                                )}
                            </motion.button>

                            <span className={styles.guaranteeText}>
                                Encrypted checkout • Cancel anytime from your account settings
                            </span>
                        </div>
                    </>
                )}
            </div>
        </Modal>
    );
};
