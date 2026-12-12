import {
  ADMIN_SUPPORT_ELIGIBILITY_CHANGED,
  AdminSupportEligibilityChangedEvent,
  AdminSupportEligibilityChangeReason,
} from '../../../../shared/domain/events/admin-support-events.contract';

export class AdminSupportEligibilityChangedDomainEvent implements AdminSupportEligibilityChangedEvent {
  public readonly eventName = ADMIN_SUPPORT_ELIGIBILITY_CHANGED;
  public readonly occuredOn = new Date();

  constructor(
    public readonly adminId: string,
    public readonly reason: AdminSupportEligibilityChangeReason,
  ) {}
}
