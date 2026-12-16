import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { AdminAuditAction, AdminAuditResourceType } from '../../enums/admin-audit.enums';
import { AdminAuditLog } from '../admin-audit-log.entity';

describe('AdminAuditLog', () => {
  const baseProps = {
    adminId: 'admin-123',
    adminEmail: 'admin@merge.test',
    adminName: 'Test Admin',
    resourceId: 'resource-456',
  };

  it('accepts every AdminAuditResourceType value on create and restore', () => {
    for (const resourceType of Object.values(AdminAuditResourceType)) {
      const created = AdminAuditLog.create({
        ...baseProps,
        action: AdminAuditAction.SETTINGS_UPDATED,
        resourceType,
      });

      expect(created.resourceType).toBe(resourceType);

      const restored = AdminAuditLog.restore(created.toSnapshot());
      expect(restored.resourceType).toBe(resourceType);
    }
  });

  it('accepts every AdminAuditAction value on create and restore', () => {
    for (const action of Object.values(AdminAuditAction)) {
      const created = AdminAuditLog.create({
        ...baseProps,
        action,
        resourceType: AdminAuditResourceType.ADMIN,
      });

      expect(created.action).toBe(action);

      const restored = AdminAuditLog.restore(created.toSnapshot());
      expect(restored.action).toBe(action);
    }
  });

  it.each([
    {
      resourceType: AdminAuditResourceType.LUMEN,
      action: AdminAuditAction.LUMEN_MANUAL_TRIGGERED,
    },
    {
      resourceType: AdminAuditResourceType.REPORT,
      action: AdminAuditAction.REPORT_RELEASED,
    },
    {
      resourceType: AdminAuditResourceType.REPORT,
      action: AdminAuditAction.REPORT_TAKEN_OVER,
    },
    {
      resourceType: AdminAuditResourceType.REPORT,
      action: AdminAuditAction.REPORT_SANCTION_FAILED,
    },
    {
      resourceType: AdminAuditResourceType.MODERATION,
      action: AdminAuditAction.MODERATION_RELEASED,
    },
    {
      resourceType: AdminAuditResourceType.MODERATION,
      action: AdminAuditAction.MODERATION_ACTION_TAKEN,
    },
  ])('preserves $resourceType / $action in snapshot and data', ({ resourceType, action }) => {
    const createdAt = new Date('2026-12-16T00:00:00.000Z');
    const entity = AdminAuditLog.create({
      ...baseProps,
      action,
      resourceType,
      createdAt,
    });

    expect(entity.toSnapshot()).toMatchObject({
      adminId: 'admin-123',
      resourceId: 'resource-456',
      action,
      resourceType,
      createdAt,
    });
    expect(entity.toData()).toMatchObject({
      adminId: 'admin-123',
      resourceId: 'resource-456',
      action,
      resourceType,
      createdAt,
    });
  });

  it('rejects unknown action or resourceType values', () => {
    expect.assertions(3);

    expect(() =>
      AdminAuditLog.create({
        ...baseProps,
        action: 'UNKNOWN_ACTION' as AdminAuditAction,
        resourceType: AdminAuditResourceType.REPORT,
      }),
    ).toThrow(DomainException);

    try {
      AdminAuditLog.create({
        ...baseProps,
        action: AdminAuditAction.LUMEN_MANUAL_TRIGGERED,
        resourceType: 'UNKNOWN_RESOURCE' as AdminAuditResourceType,
      });
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(DomainException);
      expect((error as DomainException).code).toBe(ErrorCode.VALIDATION_FAILED);
    }
  });
});
