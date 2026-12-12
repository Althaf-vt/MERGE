import { Logger } from '@nestjs/common';
import { AdminPermission } from '../../../../../shared/domain/enums/admin-rbac.enums';
import {
  ADMIN_SUPPORT_AVAILABILITY_CHANGED,
  AdminSupportAvailabilityChangedEvent,
} from '../../../../../shared/domain/events/admin-support-events.contract';
import { SupportAdminAuthorizationQuery } from '../../../../admin/application/interfaces/admin-support-facade.interface';
import { SupportRoutingPoolKey } from '../../../domain/enums/support.enums';
import { AdminSupportAvailabilityListener } from '../admin-support-availability.listener';

jest.mock('@nestjs/event-emitter', () => ({ OnEvent: () => () => undefined }));

describe('AdminSupportAvailabilityListener', () => {
  it('drains currently authorized pools on opt-in and isolates a failed enqueue', async () => {
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const adminId = '507f1f77bcf86cd799439011';
    const permissions: AdminPermission[] = [
      AdminPermission.SUPPORT_VIEW,
      AdminPermission.SUPPORT_MANAGE,
      AdminPermission.USERS_VIEW,
    ];
    const authorize = jest.fn<Promise<boolean>, [SupportAdminAuthorizationQuery]>((query) =>
      Promise.resolve(query.requiredPermissions.every((permission) => permissions.includes(permission))),
    );
    const enqueue = jest.fn().mockRejectedValueOnce(new Error('Redis unavailable')).mockResolvedValue(undefined);
    const listener = new AdminSupportAvailabilityListener(
      { isAdminAuthorizedForSupport: authorize },
      { enqueuePoolDrain: enqueue },
    );

    try {
      const event: AdminSupportAvailabilityChangedEvent = {
        eventName: ADMIN_SUPPORT_AVAILABILITY_CHANGED,
        occuredOn: new Date(),
        adminId,
        isAvailableForSupport: true,
      };
      await listener.scheduleEligiblePoolDrains({ ...event, isAvailableForSupport: false });
      expect(authorize).not.toHaveBeenCalled();
      expect(enqueue).not.toHaveBeenCalled();

      await listener.scheduleEligiblePoolDrains(event);
      expect(authorize.mock.calls.every(([query]) => query.adminId === adminId && query.requireAvailability)).toBe(
        true,
      );
      expect(enqueue.mock.calls).toEqual([[SupportRoutingPoolKey.ACCOUNT], [SupportRoutingPoolKey.GENERAL]]);
      expect(warn).toHaveBeenCalledTimes(1);

      authorize.mockResolvedValue(false);
      await listener.scheduleEligiblePoolDrains(event);
      expect(enqueue).toHaveBeenCalledTimes(2);
    } finally {
      warn.mockRestore();
    }
  });
});
