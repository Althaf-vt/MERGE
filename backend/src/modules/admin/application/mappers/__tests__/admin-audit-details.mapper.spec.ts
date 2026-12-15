import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { ADMIN_AUDIT_DETAILS_LIMITS } from '../../../domain/constants/admin-audit.constants';
import { AdminAuditLog } from '../../../domain/entities/admin-audit-log.entity';
import { AdminAuditAction, AdminAuditResourceType } from '../../../domain/enums/admin-audit.enums';
import { AdminAuditLogSnapshot } from '../../../domain/interfaces/admin-audit-log.types';
import { AdminAuditDetailsMapper } from '../admin-audit-details.mapper';
import { AdminAuditDtoMapper } from '../admin-audit-dto.mapper';

describe('AdminAuditDetailsMapper & AdminAuditDtoMapper', () => {
  it('strips legacy Support assignment reason while preserving safe assignment fields', () => {
    const sanitized = AdminAuditDetailsMapper.sanitize(AdminAuditAction.SUPPORT_TICKET_REASSIGNED, {
      assigneeId: 'admin-2',
      previousAssigneeId: 'admin-1',
      capacityOverridden: true,
      reason: 'Private escalation justification',
      requesterEmail: 'user@example.com',
    });

    expect(sanitized).toEqual({
      assigneeId: 'admin-2',
      previousAssigneeId: 'admin-1',
      capacityOverridden: true,
    });
  });

  it('drops nested secrets, raw session identifiers, and unknown metadata', () => {
    const settingsSanitized = AdminAuditDetailsMapper.sanitize(AdminAuditAction.SETTINGS_UPDATED, {
      section: 'AUTHENTICATION',
      version: 4,
      changedFields: ['sessionTimeoutMinutes'],
      nestedSecret: { apiKey: 'secret-123' },
      jwtSecret: 'raw-secret',
    });

    expect(settingsSanitized).toEqual({
      section: 'AUTHENTICATION',
      version: 4,
      changedFields: ['sessionTimeoutMinutes'],
    });

    const sessionSanitized = AdminAuditDetailsMapper.sanitize(AdminAuditAction.ADMIN_SESSION_REVOKED, {
      scope: 'OTHER_SESSIONS',
      targetSessionId: 'sess-raw-123',
    });

    expect(sessionSanitized).toEqual({
      scope: 'OTHER_SESSIONS',
    });
  });

  it('bounds oversized strings/arrays, strips control chars, preserves raw text, and drops malformed types', () => {
    const longString = 'a'.repeat(ADMIN_AUDIT_DETAILS_LIMITS.MAX_STRING_LENGTH + 50);
    const oversizedArray = Array.from({ length: ADMIN_AUDIT_DETAILS_LIMITS.MAX_ARRAY_LENGTH + 10 }, (_, idx) =>
      idx === 0 ? '<script>alert(1)</script>\u0000' : `field-${idx}`,
    );

    const sanitized = AdminAuditDetailsMapper.sanitize(AdminAuditAction.SCENARIO_UPDATED, {
      title: `${longString}\u0007`,
      category: 12345,
      isActive: 'not-a-boolean',
      updatedFields: [...oversizedArray, 999],
    });

    expect(sanitized).toEqual({
      title: 'a'.repeat(ADMIN_AUDIT_DETAILS_LIMITS.MAX_STRING_LENGTH),
      updatedFields: [
        '<script>alert(1)</script>',
        ...Array.from({ length: ADMIN_AUDIT_DETAILS_LIMITS.MAX_ARRAY_LENGTH - 1 }, (_, idx) => `field-${idx + 1}`),
      ],
    });
  });

  it('handles nulls, non-object details, and unknown actions safely', () => {
    expect(AdminAuditDetailsMapper.sanitize(AdminAuditAction.LUMEN_MANUAL_TRIGGERED, null)).toBeNull();
    expect(AdminAuditDetailsMapper.sanitize(AdminAuditAction.LUMEN_MANUAL_TRIGGERED, ['bad'])).toBeNull();
    expect(AdminAuditDetailsMapper.sanitize('UNKNOWN_ACTION' as AdminAuditAction, { triggered: true })).toBeNull();

    expect(
      AdminAuditDetailsMapper.sanitize(AdminAuditAction.LUMEN_MANUAL_TRIGGERED, {
        triggered: false,
        reasonCode: 'QUOTA_REACHED',
        recommendationId: null,
        draftPrompt: 'private prompt',
      }),
    ).toEqual({
      triggered: false,
      reasonCode: 'QUOTA_REACHED',
      recommendationId: null,
    });
  });

  it('sanitizes scenario activity history DTOs without breaking existing safe fields', () => {
    const scenarioLog = AdminAuditLog.create({
      id: 'audit-1',
      adminId: 'admin-1',
      action: AdminAuditAction.SCENARIO_UPDATED,
      resourceType: AdminAuditResourceType.SCENARIO,
      resourceId: 'sc-1',
      details: {
        title: 'Coffee Shop Intro',
        category: 'DAILY_LIFE',
        isActive: true,
        updatedFields: ['title', 'category'],
        internalPrompt: 'should be stripped',
      },
    });

    const paginated = AdminAuditDtoMapper.toPaginatedResponseDto({
      data: [scenarioLog],
      total: 1,
      page: 1,
      limit: 20,
    });

    expect(paginated.data[0].details).toEqual({
      title: 'Coffee Shop Intro',
      category: 'DAILY_LIFE',
      isActive: true,
      updatedFields: ['title', 'category'],
    });
  });

  it('treats invalid persisted enum values as an observable data-quality DomainException', () => {
    const invalidSnapshot = {
      id: 'audit-bad',
      adminId: 'admin-1',
      action: 'LEGACY_REMOVED_ACTION' as AdminAuditAction,
      resourceType: AdminAuditResourceType.ADMIN,
      resourceId: 'res-1',
      createdAt: new Date('2026-12-16T00:00:00.000Z'),
    } satisfies AdminAuditLogSnapshot;

    expect.assertions(2);
    try {
      AdminAuditLog.restore(invalidSnapshot);
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(DomainException);
      if (error instanceof DomainException) {
        expect(error.code).toBe(ErrorCode.VALIDATION_FAILED);
      }
    }
  });
});
