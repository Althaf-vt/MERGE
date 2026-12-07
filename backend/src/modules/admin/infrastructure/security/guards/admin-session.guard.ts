import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
} from '@nestjs/common';
import {
  ADMIN_SESSION_SERVICE,
  IAdminSessionService,
} from '../../../domain/interfaces/admin-session.interface';
import {
  ADMIN_REPOSITORY,
  IAdminRepository,
} from '../../../domain/interfaces/admin-repository.interface';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { AuthenticatedRequest } from '../../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { ADMIN_ERROR_MESSAGES } from '../../../domain/constants/admin-error-messages.constant';
import { AdminStatus } from '../../../domain/enums/admin.enums';

@Injectable()
export class AdminSessionGuard implements CanActivate {
  constructor(
    @Inject(ADMIN_SESSION_SERVICE)
    private readonly _sessionService: IAdminSessionService,
    @Inject(ADMIN_REPOSITORY)
    private readonly _adminRepository: IAdminRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const userId = request.user?.userId; // Set by JwtAuthGuard previously
    const sessionId = request.user?.sessionId;

    if (!userId || !sessionId) {
      throw new DomainException(
        ErrorCode.UNAUTHORIZED,
        ADMIN_ERROR_MESSAGES.AUTH_CONTEXT_MISSING,
      );
    }

    const hasSession = await this._sessionService.validateSession(
      userId,
      sessionId,
    );
    if (!hasSession) {
      throw new DomainException(
        ErrorCode.UNAUTHORIZED,
        ADMIN_ERROR_MESSAGES.SESSION_EXPIRED_OR_TERMINATED,
      );
    }

    let rbacSnapshot = await this._sessionService.getRbacSnapshot(userId);
    if (!rbacSnapshot) {
      const admin = await this._adminRepository.findById(userId);
      if (!admin) {
        throw new DomainException(
          ErrorCode.UNAUTHORIZED,
          ADMIN_ERROR_MESSAGES.ACCOUNT_INACTIVE_OR_DELETED,
        );
      }

      rbacSnapshot = {
        status: admin.status,
        role: admin.role,
        permissions: [...admin.permissions],
      };
      await this._sessionService.setRbacSnapshot(userId, rbacSnapshot);
    }

    if (rbacSnapshot.status !== AdminStatus.ACTIVE) {
      throw new DomainException(
        ErrorCode.FORBIDDEN,
        ADMIN_ERROR_MESSAGES.ACCOUNT_SUSPENDED_OR_DEACTIVATED,
      );
    }

    // Hydrate request context with live Redis/DB RBAC claims
    request.user.role = rbacSnapshot.role;
    request.user.permissions = [...rbacSnapshot.permissions];

    return true;
  }
}
