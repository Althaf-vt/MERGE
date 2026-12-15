import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { AdminPermission, AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import { ADMIN_ERROR_MESSAGES } from '../constants/admin-error-messages.constant';
import { AdminStatus } from '../enums/admin.enums';
import { AdminLiveRbacSnapshot } from '../interfaces/admin-session.interface';

export class ActiveAdminRbacVO {
  readonly role: AdminRole;
  readonly permissions: readonly AdminPermission[];

  constructor(snapshot: AdminLiveRbacSnapshot) {
    if (snapshot.status !== AdminStatus.ACTIVE) {
      throw new DomainException(ErrorCode.FORBIDDEN, ADMIN_ERROR_MESSAGES.ACCOUNT_SUSPENDED_OR_DEACTIVATED);
    }

    this.role = snapshot.role;
    this.permissions = [...snapshot.permissions];
  }
}
