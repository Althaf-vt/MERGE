import { AdminPermission } from '../../../../shared/domain/enums/admin-rbac.enums';
import { FacadeAdminSummaryDto } from './admin-facade.interface';
import {
  FacadeSupportAdminDto,
  SupportAdminAuthorizationQuery,
  SupportSupervisorRecipientDto,
} from './admin-support-facade.interface';

export const GET_ELIGIBLE_SUPPORT_ADMINS_USE_CASE = 'GET_ELIGIBLE_SUPPORT_ADMINS_USE_CASE';
export const GET_ASSIGNABLE_SUPPORT_ADMINS_USE_CASE = 'GET_ASSIGNABLE_SUPPORT_ADMINS_USE_CASE';
export const CHECK_SUPPORT_ADMIN_AUTHORIZATION_USE_CASE = 'CHECK_SUPPORT_ADMIN_AUTHORIZATION_USE_CASE';
export const GET_SUPPORT_SUPERVISOR_RECIPIENTS_USE_CASE = 'GET_SUPPORT_SUPERVISOR_RECIPIENTS_USE_CASE';
export const GET_ADMIN_SUMMARIES_BY_IDS_USE_CASE = 'GET_ADMIN_SUMMARIES_BY_IDS_USE_CASE';
export const INVALIDATE_ADMIN_AUTH_CACHE_USE_CASE = 'INVALIDATE_ADMIN_AUTH_CACHE_USE_CASE';
export const REVOKE_ALL_ADMIN_SESSIONS_USE_CASE = 'REVOKE_ALL_ADMIN_SESSIONS_USE_CASE';

export interface IGetEligibleSupportAdminsUseCase {
  execute(requiredPermissions: AdminPermission[]): Promise<FacadeSupportAdminDto[]>;
}

export interface IGetAssignableSupportAdminsUseCase {
  execute(requiredPermissions: AdminPermission[]): Promise<FacadeSupportAdminDto[]>;
}

export interface ICheckSupportAdminAuthorizationUseCase {
  execute(query: SupportAdminAuthorizationQuery): Promise<boolean>;
}

export interface IGetSupportSupervisorRecipientsUseCase {
  execute(requiresSafetyOversight: boolean): Promise<SupportSupervisorRecipientDto[]>;
}

export interface IGetAdminSummariesByIdsUseCase {
  execute(adminIds: string[]): Promise<FacadeAdminSummaryDto[]>;
}

export interface IInvalidateAdminAuthCacheUseCase {
  execute(adminId: string): Promise<void>;
}

export interface IRevokeAllAdminSessionsUseCase {
  execute(adminId: string): Promise<void>;
}
