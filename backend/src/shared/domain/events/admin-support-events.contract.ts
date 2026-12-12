import { DomainEvent } from './domain-events.interface';

export const ADMIN_SUPPORT_AVAILABILITY_CHANGED = 'admin.support.availability.changed';
export const ADMIN_SUPPORT_ELIGIBILITY_CHANGED = 'admin.support.eligibility.changed';

export enum AdminSupportEligibilityChangeReason {
  SUSPENDED = 'SUSPENDED',
  DEACTIVATED = 'DEACTIVATED',
  PERMISSIONS_OR_ROLE_UPDATED = 'PERMISSIONS_OR_ROLE_UPDATED',
}

export interface AdminSupportAvailabilityChangedEvent extends DomainEvent {
  readonly eventName: typeof ADMIN_SUPPORT_AVAILABILITY_CHANGED;
  readonly adminId: string;
  readonly isAvailableForSupport: boolean;
}

export interface AdminSupportEligibilityChangedEvent extends DomainEvent {
  readonly eventName: typeof ADMIN_SUPPORT_ELIGIBILITY_CHANGED;
  readonly adminId: string;
  readonly reason: AdminSupportEligibilityChangeReason;
}
