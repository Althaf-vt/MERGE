import { applyDecorators, UseGuards } from '@nestjs/common';
import { AdminRolesGuard } from '../../../../shared/infrastructure/security/guards/admin-roles.guard';
import { JwtAuthGuard } from '../../../../shared/infrastructure/security/guards/jwt-auth.guard';
import { AdminSessionGuard } from '../../infrastructure/security/guards/admin-session.guard';

export function UseAdminSessionAndRolesSecurity(): ClassDecorator {
  return applyDecorators(UseGuards(JwtAuthGuard, AdminSessionGuard, AdminRolesGuard));
}
