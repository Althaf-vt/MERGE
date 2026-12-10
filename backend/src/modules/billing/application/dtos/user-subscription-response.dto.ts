import { Currency, SubscriptionStatus } from '../../domain/enums/billing.enums';
import { SubscriptionEntitlement } from '../../../../shared/domain/enums/subscription-entitlement.enum';

export interface SubscriptionMoneyDto {
    amount: number;
    currency: Currency;
    formatted: string;
}

export interface UserSubscriptionResponseDto {
    id: string;
    userId: string;
    planId: string;
    status: SubscriptionStatus;
    currentPeriodStart: Date;
    currentPeriodEnd: Date;
    autoRenew: boolean;
    canceledAt: Date | null;
    cancelReason: string | null;
    paymentMethodRef: string | null;
    entitlements: SubscriptionEntitlement[];
    effectiveValue?: SubscriptionMoneyDto | null;
    prorationCreditApplied?: SubscriptionMoneyDto | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}
