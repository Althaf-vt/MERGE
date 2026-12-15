import { DomainEvent } from './domain-events.interface';

export const LUMEN_PREREQ_EVENTS = {
  CASTING_DIRECTOR_COMPLETED: 'users.casting_director.completed',
  SUBSCRIPTION_ACTIVATED: 'billing.subscription.activated',
} as const;

export interface CastingDirectorCompletedDomainEvent extends DomainEvent {
  readonly eventName: typeof LUMEN_PREREQ_EVENTS.CASTING_DIRECTOR_COMPLETED;
  readonly userId: string;
}

export interface SubscriptionActivatedDomainEvent extends DomainEvent {
  readonly eventName: typeof LUMEN_PREREQ_EVENTS.SUBSCRIPTION_ACTIVATED;
  readonly userId: string;
  readonly subscriptionId: string;
  readonly planId: string;
  readonly entitlements: readonly string[];
}
