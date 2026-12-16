import React, { useState, useEffect } from 'react';
import { usePreviewSubscriptionUpgradeQuery } from '../../api/billing.api';
import { BILLING_PERIOD_RANK } from '../../constants/billing.constants';
import type { UpgradePlanModalProps } from '../../types/billing.types';
import { formatCurrencyAmount, formatCurrencyDisplay } from '../../utils/currency.util';
import { getEffectiveOffer } from '../../utils/billing-offers.util';
import { usePublicSettings } from '../../../../shared/hooks/use-public-settings.hook';
import styles from './upgrade-plan-modal.module.css';

export const UpgradePlanModal: React.FC<UpgradePlanModalProps> = ({
    isOpen,
    onClose,
    plans = [],
    currentSubscription = null,
    isLoading = false,
    isProcessing = false,
    onUpgrade,
}) => {
    const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
    const { publicSettings } = usePublicSettings();
    const subscriptionsEnabled = publicSettings?.subscriptionsEnabled ?? true;
    const allowSubscriptionPurchases = publicSettings?.allowSubscriptionPurchases ?? true;
    const canPurchaseSubscriptions = subscriptionsEnabled && allowSubscriptionPurchases;

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isOpen && !isProcessing) {
                onClose();
            }
        };

        if (isOpen) {
            window.addEventListener('keydown', handleKeyDown);
        }
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, isProcessing, onClose]);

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

    if (!isOpen) return null;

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
        <div className={styles.overlay} onClick={isProcessing ? undefined : onClose} role="dialog" aria-modal="true">
            <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                <button
                    className={styles.closeButton}
                    onClick={onClose}
                    disabled={isProcessing}
                    aria-label="Close upgrade modal"
                >
                    <svg
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>

                <div className={styles.header}>
                    <h2 className={styles.title}>
                        {isActiveSubscriber ? 'Upgrade Your Membership' : 'Invest In Your Eternity'}
                    </h2>
                    <p className={styles.subtitle}>
                        {isActiveSubscriber
                            ? 'Switch to a higher plan anytime — your unused subscription value is automatically credited.'
                            : 'Unlock deeper connections, smarter matchmaking, AI coaching rehearsals, and advanced relationship filters.'}
                    </p>
                </div>

                {isLoading ? (
                    <div style={{ textAlign: 'center', padding: '3rem 0', color: '#6b7280' }}>
                        Loading membership plans...
                    </div>
                ) : !canPurchaseSubscriptions ? (
                    <div className={styles.highestTierNotice}>
                        {!subscriptionsEnabled
                            ? 'Subscriptions are currently disabled by platform settings.'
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
                                    <div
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
                                    >
                                        {isCurrentPlan ? (
                                            <span className={styles.currentBadge}>Current Plan</span>
                                        ) : (
                                            isAnnual && <span className={styles.popularBadge}>Best Value</span>
                                        )}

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

                                            {activeOffer && (
                                                <div>
                                                    <span className={styles.discountBadge}>
                                                        {activeOffer.name ? `${activeOffer.name} • ` : ''}Save{' '}
                                                        {activeOffer.discountPercentage}%
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        <ul className={styles.featuresList}>
                                            <li className={styles.featureItem}>
                                                <span className={styles.featureCheck}>
                                                    <svg
                                                        width="15"
                                                        height="15"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2.5"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    >
                                                        <polyline points="20 6 9 17 4 12"></polyline>
                                                    </svg>
                                                </span>
                                                <span>Unlimited Scene Partner Sessions</span>
                                            </li>
                                            <li className={styles.featureItem}>
                                                <span className={styles.featureCheck}>
                                                    <svg
                                                        width="15"
                                                        height="15"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2.5"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    >
                                                        <polyline points="20 6 9 17 4 12"></polyline>
                                                    </svg>
                                                </span>
                                                <span>5 Daily High-Quota Matches</span>
                                            </li>
                                            <li className={styles.featureItem}>
                                                <span className={styles.featureCheck}>
                                                    <svg
                                                        width="15"
                                                        height="15"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2.5"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    >
                                                        <polyline points="20 6 9 17 4 12"></polyline>
                                                    </svg>
                                                </span>
                                                <span>Deep Compatibility Lifestyle Filters</span>
                                            </li>
                                            <li className={styles.featureItem}>
                                                <span className={styles.featureCheck}>
                                                    <svg
                                                        width="15"
                                                        height="15"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2.5"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    >
                                                        <polyline points="20 6 9 17 4 12"></polyline>
                                                    </svg>
                                                </span>
                                                <span>Priority Chat Requests & Placement</span>
                                            </li>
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
                                    </div>
                                );
                            })}
                        </div>

                        {isHighestTier && (
                            <div className={styles.highestTierNotice}>
                                You are already subscribed to our highest membership tier.
                            </div>
                        )}

                        {isActiveSubscriber && selectedPlan && !isHighestTier && (
                            <div className={styles.breakdownCard}>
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
                                                Unused {preview.currentPlan?.name || 'Current Plan'} Credit (
                                                {preview.remainingDaysApprox} days left)
                                            </span>
                                            <span>
                                                −{formatCurrencyAmount(preview.unusedCreditAmount, preview.currency)}
                                            </span>
                                        </div>
                                        <div className={styles.breakdownTotal}>
                                            <span>Payable Today</span>
                                            <span>{formatCurrencyAmount(preview.payableAmount, preview.currency)}</span>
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
                            </div>
                        )}

                        <div className={styles.footerActions}>
                            <button
                                type="button"
                                className={styles.upgradeButton}
                                onClick={handleUpgradeClick}
                                disabled={
                                    !selectedPlan ||
                                    isProcessing ||
                                    isHighestTier ||
                                    (isActiveSubscriber && (isPreviewLoading || !preview?.isEligible))
                                }
                            >
                                {isProcessing ? (
                                    <>
                                        <div className={styles.spinner} />
                                        <span>Processing Checkout...</span>
                                    </>
                                ) : (
                                    <span>
                                        Upgrade to {selectedPlan?.name || 'Premium'} ({ctaAmountFormatted})
                                    </span>
                                )}
                            </button>

                            <span className={styles.guaranteeText}>
                                Encrypted 256-bit payment • Cancel anytime from your account settings
                            </span>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};
