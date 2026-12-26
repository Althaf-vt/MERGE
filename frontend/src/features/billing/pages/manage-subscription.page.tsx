import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { EXPO_EASE } from '../../../shared/components/motion';
import { PageHeader } from '../../../shared/components/ui/page-header/page-header.component';
import {
    useGetUserSubscriptionQuery,
    useGetPlansQuery,
    useToggleAutoRenewMutation,
    useCancelSubscriptionMutation,
} from '../api/billing.api';
import { useBillingPayment } from '../hooks/use-billing-payment.hook';
import { ManageSubscriptionCard } from '../components/subscription/manage-subscription-card.component';
import { CancelSubscriptionModal } from '../components/subscription/cancel-subscription-modal.component';
import { UpgradePlanModal } from '../components/subscription/upgrade-plan-modal.component';
import { PaymentSuccessModal } from '../components/payment/payment-success-modal.component';
import { PaymentFailedModal } from '../components/payment/payment-failed-modal.component';
import { BILLING_PERIOD_RANK, BILLING_ROUTES } from '../constants/billing.constants';
import { usePublicSettings } from '../../../shared/hooks/use-public-settings.hook';
import type { SubscriptionPlanDto } from '../types/billing.types';
import { toast } from '../../../shared/utils/toast.util';
import { getErrorMessage } from '../../../shared/utils/error.util';
import { formatCurrencyDisplay } from '../utils/currency.util';
import styles from './manage-subscription.module.css';

export const ManageSubscriptionPage: React.FC = () => {
    const navigate = useNavigate();
    const shouldReduceMotion = useReducedMotion();
    const { publicSettings } = usePublicSettings();
    const platformName = publicSettings?.platformName?.trim() || 'MERGE';
    const subscriptionsEnabled = publicSettings?.subscriptionsEnabled ?? true;
    const allowSubscriptionPurchases = publicSettings?.allowSubscriptionPurchases ?? true;
    const canPurchaseSubscriptions = subscriptionsEnabled && allowSubscriptionPurchases;

    const { data: subscriptionResponse, isLoading: isSubscriptionLoading } = useGetUserSubscriptionQuery();

    const { data: plansResponse, isLoading: isPlansLoading } = useGetPlansQuery(undefined, {
        skip: !subscriptionsEnabled,
    });

    const [toggleAutoRenew, { isLoading: isUpdatingAutoRenew }] = useToggleAutoRenewMutation();
    const [cancelSubscription, { isLoading: isCancelling }] = useCancelSubscriptionMutation();

    const paymentHook = useBillingPayment();

    const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
    const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

    const subscription = subscriptionResponse?.data ?? null;
    const plans = plansResponse?.data ?? [];

    const activePlan = plans.find((p) => p.id === subscription?.planId);
    const canUpgrade = Boolean(
        canPurchaseSubscriptions &&
        subscription?.isActive &&
        activePlan &&
        plans.some((p) => BILLING_PERIOD_RANK[p.billingPeriod] > BILLING_PERIOD_RANK[activePlan.billingPeriod]),
    );
    const planName = activePlan?.name || `${platformName} Premium`;
    const rawPrice = activePlan?.effectivePrice?.formatted || activePlan?.price.formatted;
    const planPriceFormatted = rawPrice ? formatCurrencyDisplay(rawPrice) : '₹999 / month';
    const billingPeriodLabel =
        activePlan?.billingPeriod === 'ANNUAL'
            ? 'Annual Billing'
            : activePlan?.billingPeriod === 'QUARTERLY'
              ? 'Quarterly Billing'
              : 'Monthly Billing';

    const handleToggleAutoRenew = async (autoRenew: boolean) => {
        if (autoRenew && !canPurchaseSubscriptions) {
            toast.error('Enabling auto-renewal is currently unavailable.');
            return;
        }
        try {
            await toggleAutoRenew({ autoRenew }).unwrap();
            toast.success(
                autoRenew
                    ? 'Auto-renewal has been activated.'
                    : 'Auto-renewal paused. Access remains active until the end of your period.',
            );
        } catch (err: unknown) {
            const errorMsg = getErrorMessage(err, 'Failed to update auto-renewal preferences.');
            toast.error(errorMsg);
        }
    };

    const handleConfirmCancel = async (reason?: string) => {
        try {
            await cancelSubscription({ reason }).unwrap();
            setIsCancelModalOpen(false);
            toast.success('Your subscription auto-renewal has been cancelled.');
        } catch (err: unknown) {
            const errorMsg = getErrorMessage(err, 'Failed to cancel subscription.');
            toast.error(errorMsg);
        }
    };

    const handleUpgradePlan = (plan: SubscriptionPlanDto) => {
        if (!canPurchaseSubscriptions) return;
        setIsUpgradeModalOpen(false);
        paymentHook.startCheckout({
            itemId: plan.id,
            itemType: 'PLAN',
            itemName: plan.name,
            amountFormatted: formatCurrencyDisplay(plan.effectivePrice?.formatted || plan.price.formatted),
        });
    };

    return (
        <motion.div
            className={styles.pageContainer}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.36, ease: EXPO_EASE }}
        >
            <motion.button
                type="button"
                className={styles.backButton}
                onClick={() => navigate(BILLING_ROUTES.HUB)}
                aria-label="Back to Subscription & Credits"
                whileHover={shouldReduceMotion ? undefined : { x: -2 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
            >
                <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <line x1="19" y1="12" x2="5" y2="12" />
                    <polyline points="12 19 5 12 12 5" />
                </svg>
                <span>Subscription & Credits</span>
            </motion.button>

            <PageHeader title="Manage Subscription" />

            <ManageSubscriptionCard
                subscription={subscription}
                planName={planName}
                planPriceFormatted={planPriceFormatted}
                billingPeriodLabel={billingPeriodLabel}
                isLoading={isSubscriptionLoading}
                isUpdatingAutoRenew={isUpdatingAutoRenew}
                canUpgrade={canUpgrade}
                onToggleAutoRenew={handleToggleAutoRenew}
                onViewBillingHistory={() => navigate(BILLING_ROUTES.HISTORY)}
                onCancelSubscription={() => setIsCancelModalOpen(true)}
                onUpgrade={canPurchaseSubscriptions ? () => setIsUpgradeModalOpen(true) : undefined}
            />

            <CancelSubscriptionModal
                isOpen={isCancelModalOpen}
                onClose={() => setIsCancelModalOpen(false)}
                onConfirm={handleConfirmCancel}
                isSubmitting={isCancelling}
                currentPeriodEnd={subscription?.currentPeriodEnd}
            />

            <UpgradePlanModal
                isOpen={isUpgradeModalOpen && canPurchaseSubscriptions}
                onClose={() => setIsUpgradeModalOpen(false)}
                plans={plans}
                currentSubscription={subscription}
                isLoading={isPlansLoading}
                isProcessing={paymentHook.isProcessing}
                onUpgrade={handleUpgradePlan}
            />

            <PaymentSuccessModal
                isOpen={paymentHook.isSuccessModalOpen}
                onClose={paymentHook.closeSuccessModal}
                itemName={paymentHook.successDetails?.itemName || `${platformName} Premium`}
                amountFormatted={paymentHook.successDetails?.amountFormatted}
                referenceId={paymentHook.successDetails?.referenceId}
                isSubscription={true}
                onPrimaryAction={paymentHook.closeSuccessModal}
            />

            <PaymentFailedModal
                isOpen={paymentHook.isFailedModalOpen}
                onClose={paymentHook.closeFailedModal}
                errorMessage={paymentHook.paymentError || undefined}
                onRetry={paymentHook.retryPayment}
            />
        </motion.div>
    );
};
