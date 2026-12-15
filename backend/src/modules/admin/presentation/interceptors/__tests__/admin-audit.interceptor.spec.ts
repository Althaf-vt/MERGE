import { CallHandler, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { of } from 'rxjs';
import { IRecordAdminAuditLogUseCase } from '../../../application/interfaces/admin-audit.use-cases.interface';
import { AdminAuditAction, AdminAuditResourceType } from '../../../domain/enums/admin-audit.enums';
import { AdminAuditInterceptor } from '../admin-audit.interceptor';

describe('AdminAuditInterceptor', () => {
  it('prefers Express server-resolved IP over client-controlled x-forwarded-for on new writes', async () => {
    const executeMock = jest.fn().mockResolvedValue(undefined);
    const recordUseCase: IRecordAdminAuditLogUseCase = { execute: executeMock };
    const reflector = {
      get: jest.fn().mockReturnValue({
        action: AdminAuditAction.SETTINGS_UPDATED,
        resourceType: AdminAuditResourceType.SETTINGS,
        extractResourceId: () => 'settings-1',
      }),
    } as unknown as Reflector;

    const interceptor = new AdminAuditInterceptor(reflector, recordUseCase);
    const context = {
      getHandler: () => jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({
          user: { userId: 'admin-1', email: 'admin@merge.test' },
          ip: '203.0.113.10',
          socket: { remoteAddress: '127.0.0.1' },
          headers: {
            'x-forwarded-for': '198.51.100.99',
            'user-agent': '  Mozilla/5.0  ',
          },
        }),
      }),
    } as unknown as ExecutionContext;

    const next: CallHandler = { handle: () => of({ data: { id: 'settings-1' } }) };
    await new Promise<void>((resolve) => {
      interceptor.intercept(context, next).subscribe({
        complete: () => {
          setImmediate(resolve);
        },
      });
    });

    expect(executeMock).toHaveBeenCalledWith(
      expect.objectContaining({
        ipAddress: '203.0.113.10',
        userAgent: 'Mozilla/5.0',
      }),
    );
  });
});
