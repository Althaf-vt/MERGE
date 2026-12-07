import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { PERMISSION_KEY } from '../decorators/require-permissions.decorator';
import { ROLES_KEY } from '../decorators/require-roles.decorator';
import {
  AdminPermission,
  AdminRole,
} from '../../../domain/enums/admin-rbac.enums';
import { SHARED_ERROR_MESSAGES } from '../../../domain/constants/shared-error-messages.constant';
import { ErrorCode } from '../../../domain/enums/error-code.enum';
import { DomainException } from '../../../domain/exceptions/domain.exception';
import { AuthenticatedRequest } from '../interfaces/authenticated-request.interface';

@Injectable()
export class AdminPermissionsGuard implements CanActivate {
  constructor(private readonly _reflector: Reflector) {}

  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    // 1. Extract the required roles and permissions for this specific route
    const requiredRoles = this._reflector.getAllAndOverride<AdminRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    const requiredPermissions = this._reflector.getAllAndOverride<
      AdminPermission[]
    >(PERMISSION_KEY, [context.getHandler(), context.getClass()]);

    const hasRoleRequirements = Boolean(
      requiredRoles && requiredRoles.length > 0,
    );
    const hasPermissionRequirements = Boolean(
      requiredPermissions && requiredPermissions.length > 0,
    );

    // 2. If neither roles nor permissions are required, allow access
    if (!hasRoleRequirements && !hasPermissionRequirements) {
      return true;
    }

    // 3. Extract the user payload from the request (hydrated by JwtAuthGuard + AdminSessionGuard)
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;

    if (!user) {
      throw new DomainException(
        ErrorCode.UNAUTHORIZED,
        SHARED_ERROR_MESSAGES.AUTH_PAYLOAD_MISSING,
      );
    }

    // 4. Role check: if specific roles are required, verify user role matches
    if (
      hasRoleRequirements &&
      !requiredRoles.includes(user.role as AdminRole)
    ) {
      throw new DomainException(
        ErrorCode.FORBIDDEN,
        SHARED_ERROR_MESSAGES.INSUFFICIENT_ROLE,
      );
    }

    // 5. Permission check: if permissions are required
    if (hasPermissionRequirements) {
      // Super Admins automatically bypass granular permission check
      if (user.role === AdminRole.SUPER_ADMIN) {
        return true;
      }

      // Normal Admins must have every permission required by the route
      const adminPermissions: AdminPermission[] = (user.permissions ||
        []) as AdminPermission[];
      const hasAllRequired = requiredPermissions.every((permission) =>
        adminPermissions.includes(permission),
      );

      if (!hasAllRequired) {
        throw new DomainException(
          ErrorCode.FORBIDDEN,
          SHARED_ERROR_MESSAGES.INSUFFICIENT_PERMISSION,
        );
      }
    }

    return true;
  }
}
