import { Inject, Injectable } from '@nestjs/common';
import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import {
  CHECK_SUPPORT_ADMIN_AUTHORIZATION_USE_CASE,
  GET_ELIGIBLE_SUPPORT_ADMINS_USE_CASE,
  ICheckSupportAdminAuthorizationUseCase,
  IGetEligibleSupportAdminsUseCase,
} from '../interfaces/admin-facade-use-cases.interface';
import {
  FacadeSupportAdminDto,
  IAdminSupportFacade,
  SupportAdminAuthorizationQuery,
} from '../interfaces/admin-support-facade.interface';

@Injectable()
export class AdminSupportFacade implements IAdminSupportFacade {
  constructor(
    @Inject(GET_ELIGIBLE_SUPPORT_ADMINS_USE_CASE)
    private readonly _getEligibleSupportAdmins: IGetEligibleSupportAdminsUseCase,
    @Inject(CHECK_SUPPORT_ADMIN_AUTHORIZATION_USE_CASE)
    private readonly _checkSupportAdminAuthorization: ICheckSupportAdminAuthorizationUseCase,
  ) {}

  public getEligibleSupportAdmins(requiredPermissions: AdminPermission[]): Promise<FacadeSupportAdminDto[]> {
    return this._getEligibleSupportAdmins.execute(requiredPermissions);
  }

  public isAdminAuthorizedForSupport(query: SupportAdminAuthorizationQuery): Promise<boolean> {
    return this._checkSupportAdminAuthorization.execute(query);
  }
}
