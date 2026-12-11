import { Inject, Injectable } from '@nestjs/common';
import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import {
  FacadeAdminSummaryDto,
  FacadeSupportAdminDto,
  IAdminFacade,
  SupportAdminAuthorizationQuery,
} from '../interfaces/admin-facade.interface';
import {
  CHECK_SUPPORT_ADMIN_AUTHORIZATION_USE_CASE,
  GET_ADMIN_SUMMARIES_BY_IDS_USE_CASE,
  GET_ELIGIBLE_SUPPORT_ADMINS_USE_CASE,
  ICheckSupportAdminAuthorizationUseCase,
  IGetAdminSummariesByIdsUseCase,
  IGetEligibleSupportAdminsUseCase,
  IInvalidateAdminAuthCacheUseCase,
  INVALIDATE_ADMIN_AUTH_CACHE_USE_CASE,
  IRevokeAllAdminSessionsUseCase,
  REVOKE_ALL_ADMIN_SESSIONS_USE_CASE,
} from '../interfaces/admin-facade-use-cases.interface';

@Injectable()
export class AdminFacade implements IAdminFacade {
  constructor(
    @Inject(GET_ELIGIBLE_SUPPORT_ADMINS_USE_CASE)
    private readonly _getEligibleSupportAdminsUseCase: IGetEligibleSupportAdminsUseCase,
    @Inject(CHECK_SUPPORT_ADMIN_AUTHORIZATION_USE_CASE)
    private readonly _checkSupportAdminAuthorizationUseCase: ICheckSupportAdminAuthorizationUseCase,
    @Inject(GET_ADMIN_SUMMARIES_BY_IDS_USE_CASE)
    private readonly _getAdminSummariesByIdsUseCase: IGetAdminSummariesByIdsUseCase,
    @Inject(INVALIDATE_ADMIN_AUTH_CACHE_USE_CASE)
    private readonly _invalidateAdminAuthCacheUseCase: IInvalidateAdminAuthCacheUseCase,
    @Inject(REVOKE_ALL_ADMIN_SESSIONS_USE_CASE)
    private readonly _revokeAllAdminSessionsUseCase: IRevokeAllAdminSessionsUseCase,
  ) {}

  async getEligibleSupportAdmins(requiredPermissions: AdminPermission[]): Promise<FacadeSupportAdminDto[]> {
    return this._getEligibleSupportAdminsUseCase.execute(requiredPermissions);
  }

  async isAdminAuthorizedForSupport(query: SupportAdminAuthorizationQuery): Promise<boolean> {
    return this._checkSupportAdminAuthorizationUseCase.execute(query);
  }

  async getAdminSummariesByIds(adminIds: string[]): Promise<FacadeAdminSummaryDto[]> {
    return this._getAdminSummariesByIdsUseCase.execute(adminIds);
  }

  async invalidateAdminAuthCache(adminId: string): Promise<void> {
    return this._invalidateAdminAuthCacheUseCase.execute(adminId);
  }

  async revokeAllAdminSessions(adminId: string): Promise<void> {
    return this._revokeAllAdminSessionsUseCase.execute(adminId);
  }
}
