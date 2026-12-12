import { Inject, Injectable } from '@nestjs/common';
import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import {
  CHECK_SUPPORT_ADMIN_AUTHORIZATION_USE_CASE,
  GET_ASSIGNABLE_SUPPORT_ADMINS_USE_CASE,
  GET_ELIGIBLE_SUPPORT_ADMINS_USE_CASE,
  GET_SUPPORT_SUPERVISOR_RECIPIENTS_USE_CASE,
  ICheckSupportAdminAuthorizationUseCase,
  IGetAssignableSupportAdminsUseCase,
  IGetEligibleSupportAdminsUseCase,
  IGetSupportSupervisorRecipientsUseCase,
} from '../interfaces/admin-facade-use-cases.interface';
import {
  FacadeSupportAdminDto,
  IAdminSupportFacade,
  IAdminSupportSupervisorRecipientFacade,
  SupportAdminAuthorizationQuery,
  SupportSupervisorRecipientDto,
} from '../interfaces/admin-support-facade.interface';

@Injectable()
export class AdminSupportFacade implements IAdminSupportFacade, IAdminSupportSupervisorRecipientFacade {
  constructor(
    @Inject(GET_ELIGIBLE_SUPPORT_ADMINS_USE_CASE)
    private readonly _getEligibleSupportAdmins: IGetEligibleSupportAdminsUseCase,
    @Inject(GET_ASSIGNABLE_SUPPORT_ADMINS_USE_CASE)
    private readonly _getAssignableSupportAdmins: IGetAssignableSupportAdminsUseCase,
    @Inject(CHECK_SUPPORT_ADMIN_AUTHORIZATION_USE_CASE)
    private readonly _checkSupportAdminAuthorization: ICheckSupportAdminAuthorizationUseCase,
    @Inject(GET_SUPPORT_SUPERVISOR_RECIPIENTS_USE_CASE)
    private readonly _getSupportSupervisorRecipients: IGetSupportSupervisorRecipientsUseCase,
  ) {}

  public getEligibleSupportAdmins(requiredPermissions: AdminPermission[]): Promise<FacadeSupportAdminDto[]> {
    return this._getEligibleSupportAdmins.execute(requiredPermissions);
  }

  public getAssignableSupportAdmins(requiredPermissions: AdminPermission[]): Promise<FacadeSupportAdminDto[]> {
    return this._getAssignableSupportAdmins.execute(requiredPermissions);
  }

  public isAdminAuthorizedForSupport(query: SupportAdminAuthorizationQuery): Promise<boolean> {
    return this._checkSupportAdminAuthorization.execute(query);
  }

  public getSupportSupervisorRecipients(requiresSafetyOversight: boolean): Promise<SupportSupervisorRecipientDto[]> {
    return this._getSupportSupervisorRecipients.execute(requiresSafetyOversight);
  }
}
