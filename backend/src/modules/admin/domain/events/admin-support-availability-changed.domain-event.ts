import {
  ADMIN_SUPPORT_AVAILABILITY_CHANGED,
  AdminSupportAvailabilityChangedEvent,
} from '../../../../shared/domain/events/admin-support-events.contract';

export class AdminSupportAvailabilityChangedDomainEvent implements AdminSupportAvailabilityChangedEvent {
  public readonly eventName = ADMIN_SUPPORT_AVAILABILITY_CHANGED;
  public readonly occuredOn = new Date();

  constructor(
    public readonly adminId: string,
    public readonly isAvailableForSupport: boolean,
  ) {}
}
