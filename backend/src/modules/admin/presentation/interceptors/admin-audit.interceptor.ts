import { CallHandler, ExecutionContext, Inject, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { normalizeError } from '../../../../shared/domain/utils/error.util';
import { AuthenticatedRequest } from '../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { ApiResponse } from '../../../../shared/presentation/interfaces/api-response.interface';
import { ADMIN_AUDIT_FACADE, IAdminAuditFacade } from '../../application/interfaces/admin-audit-facade.interface';
import { AUDIT_LOG_METADATA_KEY, AuditLogMetadataOptions } from '../decorators/audit-log.decorator';

@Injectable()
export class AdminAuditInterceptor implements NestInterceptor {
  private readonly _logger = new Logger(AdminAuditInterceptor.name);

  constructor(
    private readonly _reflector: Reflector,
    @Inject(ADMIN_AUDIT_FACADE) private readonly _adminAuditFacade: IAdminAuditFacade,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const metadata = this._reflector.get<AuditLogMetadataOptions<Record<string, unknown>>>(
      AUDIT_LOG_METADATA_KEY,
      context.getHandler(),
    );

    if (!metadata) {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    return next.handle().pipe(
      tap({
        next: (response: unknown) => {
          void (async () => {
            try {
              const adminId = request.user?.userId;
              if (!adminId) {
                return;
              }

              const typedResponse = (response ?? {}) as ApiResponse<Record<string, unknown>>;

              const action =
                typeof metadata.action === 'function' ? metadata.action(request, typedResponse) : metadata.action;

              const resourceId = metadata.extractResourceId(request, typedResponse);
              if (!resourceId) {
                return;
              }

              const details = metadata.extractDetails ? metadata.extractDetails(request, typedResponse) : undefined;

              const ipAddress = request.ip || request.socket?.remoteAddress || undefined;

              const rawUserAgent = request.headers['user-agent'];
              const userAgent =
                typeof rawUserAgent === 'string' && rawUserAgent.trim().length > 0 ? rawUserAgent.trim() : undefined;

              await this._adminAuditFacade.recordAuditLog({
                adminId,
                adminEmail: request.user.email,
                adminName: undefined,
                action,
                resourceType: metadata.resourceType,
                resourceId,
                details,
                ipAddress,
                userAgent,
              });
            } catch (error: unknown) {
              const { message, stack } = normalizeError(error);
              this._logger.error(`Failed to record admin audit log: ${message}`, stack);
            }
          })();
        },
      }),
    );
  }
}
