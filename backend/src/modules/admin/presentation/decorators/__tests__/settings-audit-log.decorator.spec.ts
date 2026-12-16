import { CallHandler, ConflictException, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { of, throwError } from 'rxjs';
import { AuthenticatedRequest } from '../../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { ApiResponse } from '../../../../../shared/presentation/interfaces/api-response.interface';
import { AdminSystemSettingsResponseDto } from '../../../../system-settings/application/dtos/system-settings-response.dto';
import { IAdminAuditFacade } from '../../../application/interfaces/admin-audit-facade.interface';
import { ADMIN_SETTINGS_AUDIT_SECTION } from '../../../domain/constants/admin-audit.constants';
import { AdminAuditAction, AdminAuditResourceType } from '../../../domain/enums/admin-audit.enums';
import { AdminSettingsController } from '../../controllers/admin-settings.controller';
import { AdminAuditInterceptor } from '../../interceptors/admin-audit.interceptor';
import { AUDIT_LOG_METADATA_KEY, AuditLogMetadataOptions } from '../audit-log.decorator';

describe('AuditSettingsUpdate & AdminSettingsController audit wiring', () => {
  const reflector = new Reflector();

  function getHandlerMetadata(
    methodName: keyof AdminSettingsController,
  ): AuditLogMetadataOptions<AdminSystemSettingsResponseDto> {
    const descriptor = Object.getOwnPropertyDescriptor(AdminSettingsController.prototype, methodName);
    const handler = descriptor?.value as (...args: never[]) => unknown;
    const metadata = reflector.get<AuditLogMetadataOptions<AdminSystemSettingsResponseDto>>(
      AUDIT_LOG_METADATA_KEY,
      handler,
    );
    expect(metadata).toBeDefined();
    return metadata;
  }

  it.each([
    {
      method: 'updateGeneral' as const,
      section: ADMIN_SETTINGS_AUDIT_SECTION.GENERAL,
      field: 'platformName',
      value: 'MERGE',
    },
    {
      method: 'updateAuthentication' as const,
      section: ADMIN_SETTINGS_AUDIT_SECTION.AUTHENTICATION,
      field: 'jwtSecretHint',
      value: 'secret-val',
    },
    {
      method: 'updateMonetization' as const,
      section: ADMIN_SETTINGS_AUDIT_SECTION.MONETIZATION,
      field: 'subscriptionsEnabled',
      value: true,
    },
    {
      method: 'updateAiFeatures' as const,
      section: ADMIN_SETTINGS_AUDIT_SECTION.AI_FEATURES,
      field: 'lumenEnabled',
      value: true,
    },
    {
      method: 'updateModeration' as const,
      section: ADMIN_SETTINGS_AUDIT_SECTION.MODERATION,
      field: 'autoFlagThreshold',
      value: 3,
    },
    {
      method: 'updateSupport' as const,
      section: ADMIN_SETTINGS_AUDIT_SECTION.SUPPORT,
      field: 'supportEmail',
      value: 'help@merge.test',
    },
    {
      method: 'updateNotifications' as const,
      section: ADMIN_SETTINGS_AUDIT_SECTION.NOTIFICATIONS,
      field: 'emailTemplateBody',
      value: 'Sensitive template body',
    },
  ])(
    'binds $section metadata and excludes expectedRevision and sensitive values on $method',
    ({ method, section, field, value }) => {
      const metadata = getHandlerMetadata(method);
      expect(metadata.action).toBe(AdminAuditAction.SETTINGS_UPDATED);
      expect(metadata.resourceType).toBe(AdminAuditResourceType.SETTINGS);

      const req = {
        body: {
          expectedRevision: 5,
          [field]: value,
          omittedField: undefined,
        },
      } as unknown as AuthenticatedRequest;

      const res = {
        success: true,
        message: 'ok',
        timestamp: '2026-12-16T00:00:00.000Z',
        data: {
          id: 'settings-doc-1',
          revision: 6,
          version: '1.0.5',
          lastUpdatedSection: 'OTHER_PARALLEL_SECTION',
        } as unknown as AdminSystemSettingsResponseDto,
      } as ApiResponse<AdminSystemSettingsResponseDto>;

      expect(metadata.extractResourceId(req, res)).toBe('settings-doc-1');
      const details = metadata.extractDetails?.(req, res);
      expect(details).toEqual({
        section,
        revision: 6,
        version: '1.0.5',
        changedFields: [field],
      });
      expect(JSON.stringify(details)).not.toContain(String(value));
      expect(JSON.stringify(details)).not.toContain('expectedRevision');
    },
  );

  it('handles missing or non-object request body safely', () => {
    const metadata = getHandlerMetadata('updateGeneral');
    const res = {
      success: true,
      message: 'ok',
      timestamp: '2026-12-16T00:00:00.000Z',
      data: { id: 'settings-doc-1', revision: 2, version: '1.0.1' } as unknown as AdminSystemSettingsResponseDto,
    } as ApiResponse<AdminSystemSettingsResponseDto>;

    expect(metadata.extractDetails?.({ body: undefined } as AuthenticatedRequest, res)).toEqual({
      section: 'GENERAL',
      revision: 2,
      version: '1.0.1',
      changedFields: [],
    });
    expect(metadata.extractDetails?.({ body: ['invalid'] } as unknown as AuthenticatedRequest, res)).toEqual({
      section: 'GENERAL',
      revision: 2,
      version: '1.0.1',
      changedFields: [],
    });
  });

  it('does not record audit logs on stale version conflict or unauthenticated mutation', async () => {
    const executeMock = jest.fn().mockResolvedValue(undefined);
    const adminAuditFacade: IAdminAuditFacade = { recordAuditLog: executeMock };
    const interceptor = new AdminAuditInterceptor(reflector, adminAuditFacade);
    const handler = Object.getOwnPropertyDescriptor(AdminSettingsController.prototype, 'updateGeneral')
      ?.value as object;

    const conflictContext = {
      getHandler: () => handler,
      switchToHttp: () => ({
        getRequest: () => ({
          user: { userId: 'admin-1', email: 'admin@merge.test' },
          body: { expectedRevision: 1, platformName: 'MERGE' },
          ip: '127.0.0.1',
          headers: {},
        }),
      }),
    } as unknown as ExecutionContext;

    const conflictNext: CallHandler = {
      handle: () => throwError(() => new ConflictException('Stale version')),
    };

    await new Promise<void>((resolve) => {
      interceptor.intercept(conflictContext, conflictNext).subscribe({
        error: () => {
          setImmediate(resolve);
        },
      });
    });

    expect(executeMock).not.toHaveBeenCalled();

    const unauthContext = {
      getHandler: () => handler,
      switchToHttp: () => ({
        getRequest: () => ({
          user: undefined,
          body: { expectedRevision: 1, platformName: 'MERGE' },
          ip: '127.0.0.1',
          headers: {},
        }),
      }),
    } as unknown as ExecutionContext;

    const okNext: CallHandler = {
      handle: () =>
        of({
          data: { id: 'settings-doc-1', version: 2, lastUpdatedSection: 'GENERAL' },
        }),
    };

    await new Promise<void>((resolve) => {
      interceptor.intercept(unauthContext, okNext).subscribe({
        complete: () => {
          setImmediate(resolve);
        },
      });
    });

    expect(executeMock).not.toHaveBeenCalled();
  });
});
