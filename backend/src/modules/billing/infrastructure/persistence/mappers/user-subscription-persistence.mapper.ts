import { UserSubscription } from '../../../domain/entities/user-subscription.entity';
import { UserSubscriptionDocument } from '../schemas/user-subscription.schema';

export class UserSubscriptionPersistenceMapper {
    public static toDomain(raw: UserSubscriptionDocument): UserSubscription {
        return new UserSubscription({
            id: raw._id ? raw._id.toString() : '',
            userId: raw.userId,
            planId: raw.planId,
            status: raw.status,
            currentPeriodStart: raw.currentPeriodStart,
            currentPeriodEnd: raw.currentPeriodEnd,
            autoRenew: raw.autoRenew ?? true,
            canceledAt: raw.canceledAt ?? null,
            cancelReason: raw.cancelReason ?? null,
            paymentMethodRef: raw.paymentMethodRef ?? null,
            entitlements: raw.entitlements ?? [],
            effectiveValue: raw.effectiveValue
                ? {
                    amount: raw.effectiveValue.amount,
                    currency: raw.effectiveValue.currency,
                }
                : null,
            amountPaid: raw.amountPaid
                ? {
                    amount: raw.amountPaid.amount,
                    currency: raw.amountPaid.currency,
                }
                : null,
            prorationCreditApplied: raw.prorationCreditApplied
                ? {
                    amount: raw.prorationCreditApplied.amount,
                    currency: raw.prorationCreditApplied.currency,
                }
                : null,
            previousSubscriptionId: raw.previousSubscriptionId ?? null,
            upgradedToSubscriptionId: raw.upgradedToSubscriptionId ?? null,
            upgradedAt: raw.upgradedAt ?? null,
            createdAt: raw.createdAt,
            updatedAt: raw.updatedAt,
        });
    }

    public static toDomainList(rawList: UserSubscriptionDocument[]): UserSubscription[] {
        return rawList.map((raw) => this.toDomain(raw));
    }

    public static toPersistence(entity: UserSubscription): Record<string, unknown> {
        const data = entity.toJSON();
        return {
            _id: data.id,
            userId: data.userId,
            planId: data.planId,
            status: data.status,
            currentPeriodStart: data.currentPeriodStart,
            currentPeriodEnd: data.currentPeriodEnd,
            autoRenew: data.autoRenew,
            canceledAt: data.canceledAt ?? null,
            cancelReason: data.cancelReason ?? null,
            paymentMethodRef: data.paymentMethodRef ?? null,
            entitlements: [...data.entitlements],
            effectiveValue: data.effectiveValue
                ? {
                    amount: data.effectiveValue.amount,
                    currency: data.effectiveValue.currency,
                }
                : null,
            amountPaid: data.amountPaid
                ? {
                    amount: data.amountPaid.amount,
                    currency: data.amountPaid.currency,
                }
                : null,
            prorationCreditApplied: data.prorationCreditApplied
                ? {
                    amount: data.prorationCreditApplied.amount,
                    currency: data.prorationCreditApplied.currency,
                }
                : null,
            previousSubscriptionId: data.previousSubscriptionId ?? null,
            upgradedToSubscriptionId: data.upgradedToSubscriptionId ?? null,
            upgradedAt: data.upgradedAt ?? null,
        };
    }
}
