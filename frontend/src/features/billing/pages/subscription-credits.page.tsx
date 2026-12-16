import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    useGetUserSubscriptionQuery,
    useGetPlansQuery,
    useGetCreditPacksQuery,
    useGetUserCreditBalanceQuery,
    useGetBillingHistoryQuery,
} from '../api/billing.api';
import { useBillingPayment } from '../hooks/use-billing-payment.hook';
import { SubscriptionStatusCard } from '../components/hub/subscription-status-card.component';
import { CreditBalanceCard } from '../components/hub/credit-balance-card.component';
import { CreditStoreCatalog } from '../components/credits/credit-store-catalog.component';
import { CheckoutSummaryCard } from '../components/credits/checkout-summary-card.component';
import { MiniBillingHistory } from '../components/hub/mini-billing-history.component';
import { MiniCreditHistory } from '../components/hub/mini-credit-history.component';
import { UpgradePlanModal } from '../components/subscription/upgrade-plan-modal.component';
import { PaymentSuccessModal } from '../components/payment/payment-success-modal.component';
import { PaymentFailedModal } from '../components/payment/payment-failed-modal.component';
import { BILLING_PERIOD_RANK, BILLING_ROUTES } from '../constants/billing.constants';
import { usePublicSettings } from '../../../shared/hooks/use-public-settings.hook';
import type { CreditPackDto, SubscriptionPlanDto } from '../types/billing.types';
import { formatCurrencyDisplay } from '../utils/currency.util';
import styles from './subscription-credits.module.css';

export const SubscriptionCreditsPage: React.FC = () => {
    const navigate = useNavigate();
    const storeRef = useRef<HTMLDivElement>(null);
    const { publicSettings } = usePublicSettings();
    const platformName = publicSettings?.platformName?.trim() || 'MERGE';
    const subscriptionsEnabled = publicSettings?.subscriptionsEnabled ?? true;
    const allowSubscriptionPurchases = publicSettings?.allowSubscriptionPurchases ?? true;
    const canPurchaseSubscriptions = subscriptionsEnabled && allowSubscriptionPurchases;
    const priorityCreditsEnabled = publicSettings?.priorityCreditsEnabled ?? true;
    const allowCreditPurchases = publicSettings?.allowCreditPurchases ?? true;
    const canPurchaseCredits = priorityCreditsEnabled && allowCreditPurchases;

    const [userSelectedPack, setUserSelectedPack] = useState<CreditPackDto | null>(null);
    const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

    const paymentHook = useBillingPayment();

    const { data: subscriptionResponse, isLoading: isSubscriptionLoading } = useGetUserSubscriptionQuery();

    const { data: plansResponse, isLoading: isPlansLoading } = useGetPlansQuery(undefined, {
        skip: !subscriptionsEnabled,
    });

    const { data: packsResponse, isLoading: isPacksLoading } = useGetCreditPacksQuery(undefined, {
        skip: !canPurchaseCredits,
    });

    const { data: balanceResponse, isLoading: isBalanceLoading } = useGetUserCreditBalanceQuery(undefined, {
        skip: !priorityCreditsEnabled,
    });

    const { data: historyResponse, isLoading: isHistoryLoading } = useGetBillingHistoryQuery({ page: 1, limit: 10 });

    const subscription = subscriptionResponse?.data ?? null;
    const plans = plansResponse?.data ?? [];
    const packs = packsResponse?.data ?? [];
    const balance = balanceResponse?.data?.balance ?? 0;
    const transactions = historyResponse?.data ?? [];
    const selectedPack =
        userSelectedPack ??
        packs.find((p) => p.badge?.toLowerCase().includes('popular')) ??
        packs[1] ??
        packs[0] ??
        null;

    const activePlan = plans.find((p) => p.id === subscription?.planId);
    const planName = activePlan?.name || (subscription?.isActive ? `${platformName} Premium` : 'Free Tier');
    const canUpgrade = Boolean(
        canPurchaseSubscriptions &&
        subscription?.isActive &&
        activePlan &&
        plans.some((p) => BILLING_PERIOD_RANK[p.billingPeriod] > BILLING_PERIOD_RANK[activePlan.billingPeriod]),
    );

    const handleScrollToStore = () => {
        if (!canPurchaseCredits) return;
        storeRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const handleCheckoutPack = () => {
        if (!canPurchaseCredits || !selectedPack) return;
        paymentHook.startCheckout({
            itemId: selectedPack.id,
            itemType: 'CREDIT_PACK',
            itemName: selectedPack.name.replace(/\s*\(\d+\s*Credits\)/i, '').trim(),
            amountFormatted: formatCurrencyDisplay(
                selectedPack.effectivePrice?.formatted || selectedPack.price.formatted,
            ),
        });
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
        <div className={styles.pageContainer}>
            <div className={styles.pageHeader}>
                <h2 className={styles.pageTitle}>Subscription & Credits</h2>
                <p className={styles.pageSubtitle}>
                    Manage your current plan, auto-renewal preferences, and platform action credits.
                </p>
            </div>

            <div className={styles.topGrid}>
                <SubscriptionStatusCard
                    subscription={subscription}
                    planName={planName}
                    isLoading={isSubscriptionLoading}
                    canUpgrade={canUpgrade}
                    onManageSubscription={() => navigate(BILLING_ROUTES.MANAGE)}
                    onUpgrade={canPurchaseSubscriptions ? () => setIsUpgradeModalOpen(true) : undefined}
                />

                {priorityCreditsEnabled && (
                    <CreditBalanceCard
                        balance={balance}
                        isLoading={isBalanceLoading}
                        onBuyCredits={canPurchaseCredits ? handleScrollToStore : undefined}
                    />
                )}
            </div>

            {priorityCreditsEnabled && (
                <div ref={storeRef} className={styles.storeSection}>
                    <div className={styles.storeLayout}>
                        <CreditStoreCatalog
                            packs={packs}
                            selectedPackId={selectedPack?.id}
                            onSelectPack={(pack) => setUserSelectedPack(pack)}
                            isLoading={isPacksLoading}
                        />

                        {canPurchaseCredits && (
                            <CheckoutSummaryCard
                                itemName={selectedPack?.name}
                                itemDescription={
                                    selectedPack ? `${selectedPack.creditsCount} Priority Introductions` : undefined
                                }
                                amountFormatted={selectedPack?.effectivePrice?.formatted || selectedPack?.price.formatted}
                                isProcessing={paymentHook.isProcessing}
                                onContinueToPayment={handleCheckoutPack}
                                disabled={!selectedPack}
                            />
                        )}
                    </div>
                </div>
            )}

            <div className={styles.historyGrid}>
                <MiniBillingHistory
                    transactions={transactions}
                    isLoading={isHistoryLoading}
                    onViewAll={() => navigate(BILLING_ROUTES.HISTORY)}
                />

                {priorityCreditsEnabled && (
                    <MiniCreditHistory
                        transactions={transactions}
                        isLoading={isHistoryLoading}
                        onViewAll={() => navigate(BILLING_ROUTES.CREDIT_HISTORY)}
                    />
                )}
            </div>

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
                itemName={paymentHook.successDetails?.itemName || `${platformName} Credits`}
                amountFormatted={paymentHook.successDetails?.amountFormatted}
                referenceId={paymentHook.successDetails?.referenceId}
                isSubscription={Boolean(paymentHook.successDetails?.isSubscription)}
                onPrimaryAction={paymentHook.closeSuccessModal}
            />

            <PaymentFailedModal
                isOpen={paymentHook.isFailedModalOpen}
                onClose={paymentHook.closeFailedModal}
                errorMessage={paymentHook.paymentError || undefined}
                onRetry={paymentHook.retryPayment}
            />
        </div>
    );
};
