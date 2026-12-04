import { SubscriptionStatus } from '../../domain/enums/billing.enums';
import { SubscriptionEntitlement } from '../../../../shared/domain/enums/subscription-entitlement.enum';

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
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}
