import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/require-roles.decorator';
import { AdminRole } from '../../../domain/enums/admin-rbac.enums';
import { SHARED_ERROR_MESSAGES } from '../../../domain/constants/shared-error-messages.constant';
import { ErrorCode } from '../../../domain/enums/error-code.enum';
import { DomainException } from '../../../domain/exceptions/domain.exception';
import { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';

@Injectable()
export class AdminRolesGuard implements CanActivate {
  constructor(private readonly _reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this._reflector.getAllAndOverride<AdminRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;

    if (!user) {
      throw new DomainException(
        ErrorCode.UNAUTHORIZED,
        SHARED_ERROR_MESSAGES.AUTH_PAYLOAD_MISSING,
      );
    }

    if (!requiredRoles.includes(user.role as AdminRole)) {
      throw new DomainException(
        ErrorCode.FORBIDDEN,
        SHARED_ERROR_MESSAGES.INSUFFICIENT_ROLE,
      );
    }

    return true;
  }
}
