export type SubscriptionStatus = 'INACTIVE' | 'TRIALING' | 'ACTIVE' | 'PAST_DUE' | 'CANCELED' | 'UPGRADED' | 'EXPIRED';

export type BillingPeriod = 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';

export type SubscriptionEntitlement =
    | 'SCENE_PARTNER_ACCESS'
    | 'LUMEN_HIGH_QUOTA'
    | 'LUMEN_RECOMMENDATIONS_HIGH_QUOTA'
    | 'ADVANCED_DISCOVERY_FILTERS'
    | 'UNLIMITED_MESSAGES';

export type BillingTransactionType =
    | 'SUBSCRIPTION_PURCHASE'
    | 'SUBSCRIPTION_RENEWAL'
    | 'SUBSCRIPTION_UPGRADE'
    | 'CREDIT_PURCHASE'
    | 'CREDIT_SPENT'
    | 'REFUND';

export type TransactionStatus = 'PENDING' | 'COMPLETED' | 'FAILED';

export type Currency = 'INR' | 'USD';

export type BillingItemType = 'PLAN' | 'CREDIT_PACK';

export type PaymentEnvironment = 'TEST' | 'LIVE';

export interface PlanPriceDto {
    amount: number;
    currency: Currency;
    formatted: string;
}

export interface PlanOfferDto {
    id: string;
    name: string;
    code?: string;
    discountPercentage: number;
    validFrom: string;
    validUntil: string;
    isActive: boolean;
}

export interface SubscriptionPlanDto {
    id: string;
    name: string;
    code: string;
    billingPeriod: BillingPeriod;
    price: PlanPriceDto;
    effectivePrice: PlanPriceDto;
    entitlements: SubscriptionEntitlement[];
    offers: PlanOfferDto[];
    sortOrder: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface PaginatedSubscriptionPlansDto {
    items: SubscriptionPlanDto[];
    total: number;
}

export interface UserSubscriptionDto {
    id: string;
    userId: string;
    planId: string;
    status: SubscriptionStatus;
    currentPeriodStart: string;
    currentPeriodEnd: string;
    autoRenew: boolean;
    canceledAt: string | null;
    cancelReason: string | null;
    paymentMethodRef: string | null;
    entitlements: SubscriptionEntitlement[];
    effectiveValue?: PlanPriceDto | null;
    prorationCreditApplied?: PlanPriceDto | null;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface CreditPackDto {
    id: string;
    name: string;
    code: string;
    creditsCount: number;
    price: PlanPriceDto;
    effectivePrice?: PlanPriceDto;
    offers?: PlanOfferDto[];
    badge: string | null;
    sortOrder: number;
    isListed: boolean;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface PaginatedCreditPacksDto {
    items: CreditPackDto[];
    total: number;
}

export interface CreditBalanceDto {
    id: string;
    userId: string;
    balance: number;
    updatedAt: string;
}

export interface BillingTransactionAmountDto {
    amount: number;
    currency: Currency;
    formatted: string;
}

export interface BillingTransactionDto {
    id: string;
    userId: string;
    type: BillingTransactionType;
    status: TransactionStatus;
    amount: BillingTransactionAmountDto | null;
    creditsDelta: number;
    description: string;
    referenceId: string | null;
    gatewayPaymentId: string | null;
    gatewayOrderId: string | null;
    receiptNumber: string | null;
    environment: PaymentEnvironment;
    metadata: Record<string, string | number | boolean> | null;
    createdAt: string;
}

export interface PaginatedBillingHistoryDto {
    items: BillingTransactionDto[];
    total: number;
    page: number;
    limit: number;
}

export interface PaymentOrderResponseDto {
    orderId: string;
    amount: number;
    currency: Currency;
    keyId: string;
    itemName: string;
    itemType: BillingItemType;
    receipt: string;
    isUpgrade?: boolean;
    prorationCreditAmount?: number;
    originalPlanPrice?: number;
}

export interface UpgradePreviewPlanSummaryDto {
    id: string;
    name: string;
    code: string;
    billingPeriod: BillingPeriod;
}

export interface UpgradePreviewDto {
    isEligible: boolean;
    ineligibleReason: string | null;
    currentPlan: UpgradePreviewPlanSummaryDto | null;
    targetPlan: UpgradePreviewPlanSummaryDto;
    currency: Currency;
    currentEffectiveValue: number;
    unusedCreditAmount: number;
    targetPlanPrice: number;
    payableAmount: number;
    remainingDaysApprox: number;
    newPeriodStart: string;
    newPeriodEnd: string;
}

export interface PaymentVerificationResponseDto {
    success: boolean;
    referenceId: string;
    transactionId: string;
    itemType: BillingItemType;
    message: string;
}

export interface GetBillingHistoryQuery {
    type?: BillingTransactionType;
    status?: TransactionStatus;
    page?: number;
    limit?: number;
}

export interface CreatePaymentOrderPayload {
    itemId: string;
    itemType: BillingItemType;
    promoCode?: string;
}

export interface VerifyPaymentPayload {
    orderId: string;
    paymentId: string;
    signature: string;
    itemId: string;
    itemType: BillingItemType;
    promoCode?: string;
}

export interface ToggleAutoRenewPayload {
    autoRenew: boolean;
}

export interface CancelSubscriptionPayload {
    reason?: string;
}

// Razorpay SDK types
export interface RazorpayPaymentSuccessResponse {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
}

export interface RazorpayPaymentFailedResponse {
    error: {
        code: string;
        description: string;
        source?: string;
        step?: string;
        reason?: string;
        metadata?: {
            order_id?: string;
            payment_id?: string;
        };
    };
}

export interface RazorpayCheckoutOptions {
    key: string;
    amount: number;
    currency: string;
    name: string;
    description?: string;
    order_id: string;
    handler: (response: RazorpayPaymentSuccessResponse) => void;
    prefill?: {
        name?: string;
        email?: string;
        contact?: string;
    };
    theme?: {
        color?: string;
    };
    modal?: {
        ondismiss?: () => void;
    };
}

export type OfferStatus = 'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'DISABLED';

export interface OfferTemporalCheckable {
    validFrom: string | Date;
    validUntil: string | Date;
    isActive: boolean;
}

export interface LaunchRazorpayCheckoutParams {
    orderId: string;
    amount: number;
    keyId: string;
    currency?: string;
    itemName?: string;
    description?: string;
    customer?: {
        name?: string;
        email?: string;
        contact?: string;
    };
    onSuccess: (response: RazorpayPaymentSuccessResponse) => void;
    onDismiss?: () => void;
    onError?: (error: Error) => void;
    onPaymentFailed?: (response: RazorpayPaymentFailedResponse) => void;
}

export interface StartCheckoutParams {
    itemId: string;
    itemType: BillingItemType;
    itemName: string;
    amountFormatted?: string;
    promoCode?: string;
}

export interface PaymentSuccessDetails {
    itemName: string;
    amountFormatted?: string;
    referenceId?: string;
    isSubscription: boolean;
}

export interface CheckoutSummaryCardProps {
    itemName?: string;
    itemDescription?: string;
    amountFormatted?: string;
    isProcessing?: boolean;
    onContinueToPayment: () => void;
    disabled?: boolean;
}

export interface CreditStoreCatalogProps {
    packs?: CreditPackDto[];
    selectedPackId?: string | null;
    onSelectPack: (pack: CreditPackDto) => void;
    isLoading?: boolean;
    title?: string;
    subtitle?: string;
}

export interface BillingHistoryTableProps {
    transactions?: BillingTransactionDto[];
    total?: number;
    page: number;
    limit: number;
    isLoading?: boolean;
    onPageChange: (newPage: number) => void;
}

export interface CreditHistoryTableProps {
    transactions?: BillingTransactionDto[];
    total?: number;
    page: number;
    limit: number;
    isLoading?: boolean;
    onPageChange: (newPage: number) => void;
}

export interface CreditBalanceCardProps {
    balance: number;
    isLoading?: boolean;
    onBuyCredits?: () => void;
}

export interface CreditPackCardProps {
    pack: CreditPackDto;
    isSelected: boolean;
    onSelect: (pack: CreditPackDto) => void;
    disabled?: boolean;
}

export interface MiniBillingHistoryProps {
    transactions?: BillingTransactionDto[];
    isLoading?: boolean;
    onViewAll?: () => void;
}

export interface MiniCreditHistoryProps {
    transactions?: BillingTransactionDto[];
    isLoading?: boolean;
    onViewAll?: () => void;
}

export interface SubscriptionStatusCardProps {
    subscription?: UserSubscriptionDto | null;
    planName?: string;
    isLoading?: boolean;
    canUpgrade?: boolean;
    onManageSubscription?: () => void;
    onUpgrade?: () => void;
}

export interface PaymentFailedModalProps {
    isOpen: boolean;
    onClose: () => void;
    errorMessage?: string;
    onRetry?: () => void;
}

export interface PaymentSuccessModalProps {
    isOpen: boolean;
    onClose: () => void;
    itemName: string;
    amountFormatted?: string;
    referenceId?: string;
    isSubscription?: boolean;
    onPrimaryAction?: () => void;
    onSecondaryAction?: () => void;
}

export interface CancelSubscriptionModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (reason?: string) => Promise<void> | void;
    isSubmitting?: boolean;
    currentPeriodEnd?: string | null;
}

export interface ManageSubscriptionCardProps {
    subscription?: UserSubscriptionDto | null;
    planName?: string;
    planPriceFormatted?: string;
    billingPeriodLabel?: string;
    isLoading?: boolean;
    isUpdatingAutoRenew?: boolean;
    canUpgrade?: boolean;
    onToggleAutoRenew: (autoRenew: boolean) => void;
    onViewBillingHistory: () => void;
    onCancelSubscription: () => void;
    onUpgrade?: () => void;
}

export interface UpgradePlanModalProps {
    isOpen: boolean;
    onClose: () => void;
    plans?: SubscriptionPlanDto[];
    currentSubscription?: UserSubscriptionDto | null;
    isLoading?: boolean;
    isProcessing?: boolean;
    onUpgrade: (plan: SubscriptionPlanDto) => void;
}
