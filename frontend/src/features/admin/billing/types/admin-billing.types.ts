import type React from 'react';
import type { MetricTrend } from '../../../../shared/admin/types/admin-ui.types';
import type { AdminBillingTab, BadgeVariant } from '../constants/admin-billing.constants';

export type SubscriptionStatus = 'INACTIVE' | 'TRIALING' | 'ACTIVE' | 'PAST_DUE' | 'CANCELED' | 'UPGRADED' | 'EXPIRED';

export type BillingPeriod = 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';

export type SubscriptionEntitlement = 'SCENE_PARTNER_ACCESS' | 'LUMEN_HIGH_QUOTA' | 'ADVANCED_DISCOVERY_FILTERS';

export type BillingTransactionType =
    | 'SUBSCRIPTION_PURCHASE'
    | 'SUBSCRIPTION_RENEWAL'
    | 'SUBSCRIPTION_UPGRADE'
    | 'CREDIT_PURCHASE'
    | 'CREDIT_SPENT'
    | 'REFUND';

export type TransactionStatus = 'PENDING' | 'COMPLETED' | 'FAILED';

export type Currency = 'INR' | 'USD';

export type PaymentEnvironment = 'TEST' | 'LIVE';

export interface AdminPlanPriceDto {
    amount: number;
    currency: Currency;
    formatted: string;
}

export interface AdminPlanOfferDto {
    id: string;
    name: string;
    code?: string;
    discountPercentage: number;
    validFrom: string;
    validUntil: string;
    isActive: boolean;
}

export interface AdminSubscriptionPlanDto {
    id: string;
    name: string;
    code: string;
    billingPeriod: BillingPeriod;
    price: AdminPlanPriceDto;
    effectivePrice: AdminPlanPriceDto;
    entitlements: SubscriptionEntitlement[];
    offers: AdminPlanOfferDto[];
    sortOrder: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export type SubscriptionPlanDto = AdminSubscriptionPlanDto;

export interface AdminCreditPackDto {
    id: string;
    name: string;
    code: string;
    creditsCount: number;
    price: AdminPlanPriceDto;
    effectivePrice: AdminPlanPriceDto;
    offers: AdminPlanOfferDto[];
    badge: string | null;
    sortOrder: number;
    isListed: boolean;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export type CreditPackDto = AdminCreditPackDto;

export interface AdminBillingTransactionAmountDto {
    amount: number;
    currency: Currency;
    formatted: string;
}

export interface AdminBillingTransactionDto {
    id: string;
    userId: string;
    type: BillingTransactionType;
    status: TransactionStatus;
    amount: AdminBillingTransactionAmountDto | null;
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

export interface AdminPaginatedTransactionsDto {
    items: AdminBillingTransactionDto[];
    total: number;
    page: number;
    limit: number;
}

export interface PlanPriceInput {
    amount: number;
    currency: Currency;
}

export interface PlanOfferInputPayload {
    id?: string;
    name?: string;
    code?: string;
    discountPercentage: number;
    validFrom: string;
    validUntil: string;
    isActive?: boolean;
}

export interface CreateSubscriptionPlanPayload {
    name: string;
    code: string;
    billingPeriod: BillingPeriod;
    price: PlanPriceInput;
    entitlements: SubscriptionEntitlement[];
    offers?: PlanOfferInputPayload[];
    sortOrder?: number;
    isActive?: boolean;
}

export interface UpdateSubscriptionPlanPayload {
    name?: string;
    price?: PlanPriceInput;
    entitlements?: SubscriptionEntitlement[];
    offers?: PlanOfferInputPayload[];
    sortOrder?: number;
    isActive?: boolean;
}

export interface CreateCreditPackPayload {
    name: string;
    code: string;
    creditsCount: number;
    price: PlanPriceInput;
    offers?: PlanOfferInputPayload[];
    badge?: string;
    sortOrder?: number;
    isListed?: boolean;
    isActive?: boolean;
}

export interface UpdateCreditPackPayload {
    name?: string;
    creditsCount?: number;
    price?: PlanPriceInput;
    offers?: PlanOfferInputPayload[];
    badge?: string;
    sortOrder?: number;
    isListed?: boolean;
    isActive?: boolean;
}

export interface AdminBillingHistoryQuery {
    userId?: string;
    type?: BillingTransactionType;
    status?: TransactionStatus;
    fromDate?: string;
    toDate?: string;
    page?: number;
    limit?: number;
}

export interface OffersSummary {
    activeCount: number;
    scheduledCount: number;
    expiredCount: number;
    disabledCount: number;
    totalCount: number;
}

export interface CreditPackFormModalProps {
    isOpen: boolean;
    pack?: AdminCreditPackDto | null;
    existingPacks?: AdminCreditPackDto[];
    onClose: () => void;
    onSuccess?: (savedPack: AdminCreditPackDto) => void;
}

export interface CreditPackOffersModalProps {
    isOpen: boolean;
    pack: AdminCreditPackDto | null;
    onClose: () => void;
}

export interface CreditPackTableProps {
    creditPacks: AdminCreditPackDto[];
    isLoading?: boolean;
    isFetching?: boolean;
    onEditPack: (pack: AdminCreditPackDto) => void;
    onManageOffers: (pack: AdminCreditPackDto) => void;
    onToggleListed: (pack: AdminCreditPackDto) => void;
    onToggleActive: (pack: AdminCreditPackDto) => void;
    onViewPack?: (pack: AdminCreditPackDto) => void;
    togglingPackId?: string | null;
}

export interface BillingOverviewTabProps {
    plans: SubscriptionPlanDto[];
    creditPacks: CreditPackDto[];
    transactions: AdminBillingTransactionDto[];
    totalTransactions: number;
    isLoading?: boolean;
    onNavigateTab: (tab: AdminBillingTab) => void;
    onOpenCreatePlan: () => void;
    onOpenCreateCreditPack: () => void;
    onSelectTransaction?: (transaction: AdminBillingTransactionDto) => void;
}

export interface PlanFormModalProps {
    isOpen: boolean;
    plan?: AdminSubscriptionPlanDto | null;
    existingPlans?: AdminSubscriptionPlanDto[];
    onClose: () => void;
    onSuccess?: (savedPlan: AdminSubscriptionPlanDto) => void;
}

export interface PlanListTableProps {
    plans: AdminSubscriptionPlanDto[];
    isLoading?: boolean;
    isFetching?: boolean;
    onEditPlan: (plan: AdminSubscriptionPlanDto) => void;
    onManageOffers: (plan: AdminSubscriptionPlanDto) => void;
    onToggleStatus: (plan: AdminSubscriptionPlanDto) => void;
    onViewPlan?: (plan: AdminSubscriptionPlanDto) => void;
    togglingPlanId?: string | null;
}

export interface PlanOffersModalProps {
    isOpen: boolean;
    plan: AdminSubscriptionPlanDto | null;
    onClose: () => void;
}

export interface BillingBadgeProps {
    children: React.ReactNode;
    variant?: BadgeVariant;
    dot?: boolean;
    className?: string;
}

export interface MetricCardProps {
    title: string;
    value: string | number;
    subtitle?: string;
    trend?: MetricTrend;
    icon?: React.ReactNode;
    isLoading?: boolean;
    className?: string;
    onClick?: () => void;
}

export interface PromotionalOffersModalItem {
    id: string;
    name: string;
    code: string;
    offers?: AdminPlanOfferDto[];
}

export interface PromotionalOffersModalProps {
    isOpen: boolean;
    item: PromotionalOffersModalItem | null;
    itemTypeLabel: 'Plan' | 'Credit Package';
    onClose: () => void;
    onUpdateOffers: (id: string, offers: PlanOfferInputPayload[]) => Promise<AdminPlanOfferDto[] | void>;
    isUpdating?: boolean;
}

export interface TransactionDetailDrawerProps {
    isOpen: boolean;
    transaction: AdminBillingTransactionDto | null;
    onClose: () => void;
}

export interface TransactionFiltersProps {
    userId: string;
    type: BillingTransactionType | '';
    status: TransactionStatus | '';
    fromDate: string;
    toDate: string;
    onUserIdChange: (val: string) => void;
    onTypeChange: (val: BillingTransactionType | '') => void;
    onStatusChange: (val: TransactionStatus | '') => void;
    onFromDateChange: (val: string) => void;
    onToDateChange: (val: string) => void;
    onResetFilters: () => void;
    hasActiveFilters: boolean;
}

export interface TransactionListTableProps {
    transactions: AdminBillingTransactionDto[];
    total: number;
    page: number;
    limit: number;
    isLoading?: boolean;
    isFetching?: boolean;
    onPageChange: (newPage: number) => void;
    onSelectTransaction: (transaction: AdminBillingTransactionDto) => void;
}
