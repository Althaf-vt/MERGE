import { AdminAggregate } from '../../domain/entities/admin.entity';
import { AdminLiveRbacSnapshot } from '../../domain/interfaces/admin-session.interface';
import { ActiveAdminRbacVO } from '../../domain/value-objects/active-admin-rbac.vo';
import { AdminSessionClaims } from '../interfaces/admin-session-authorization-facade.interface';

export class AdminSessionMapper {
  static toRbacSnapshot(admin: AdminAggregate): AdminLiveRbacSnapshot {
    return {
      status: admin.status,
      role: admin.role,
      permissions: [...admin.permissions],
    };
  }

  static toSessionClaims(rbac: ActiveAdminRbacVO): AdminSessionClaims {
    return { role: rbac.role, permissions: rbac.permissions };
  }
}
