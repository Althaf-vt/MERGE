import { Inject, Injectable } from '@nestjs/common';
import { AdminPermission, AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  ADMIN_USER_ACTIVITY_FACADE,
  IAdminUserActivityFacade,
} from '../../../admin/application/interfaces/admin-user-activity-facade.interface';
import {
  BILLING_USER_ACTIVITY_FACADE,
  IBillingUserActivityFacade,
} from '../../../billing/application/interfaces/billing-user-activity-facade.interface';
import {
  IReportsUserActivityFacade,
  REPORTS_USER_ACTIVITY_FACADE,
} from '../../../reports/application/interfaces/reports-user-activity-facade.interface';
import {
  ISupportUserActivityFacade,
  SUPPORT_USER_ACTIVITY_FACADE,
} from '../../../support/application/interfaces/support-user-activity-facade.interface';
import {
  IUserManagementFacade,
  USER_MANAGEMENT_FACADE,
} from '../../../users/application/interfaces/user-management-facade.interface';
import {
  USER_ACTIVITY_ERROR_MESSAGES,
  USER_ACTIVITY_PAGINATION_LIMITS,
} from '../../domain/constants/user-activity-inspector.constants';
import { UserActivityCategory } from '../../domain/enums/user-activity.enums';
import {
  UserActivityBillingSummaryDto,
  UserActivityItemDto,
  UserActivityResponseDto,
} from '../dtos/user-activity-log.dto';
import {
  GetUserActivityLogsInput,
  IGetUserActivityLogsUseCase,
} from '../interfaces/get-user-activity-logs.use-case.interface';
import { UserActivityLogMapper } from '../mappers/user-activity-log.mapper';

@Injectable()
export class GetUserActivityLogsUseCase implements IGetUserActivityLogsUseCase {
  constructor(
    @Inject(USER_MANAGEMENT_FACADE)
    private readonly _userManagementFacade: IUserManagementFacade,
    @Inject(BILLING_USER_ACTIVITY_FACADE)
    private readonly _billingUserActivityFacade: IBillingUserActivityFacade,
    @Inject(REPORTS_USER_ACTIVITY_FACADE)
    private readonly _reportsUserActivityFacade: IReportsUserActivityFacade,
    @Inject(SUPPORT_USER_ACTIVITY_FACADE)
    private readonly _supportUserActivityFacade: ISupportUserActivityFacade,
    @Inject(ADMIN_USER_ACTIVITY_FACADE)
    private readonly _adminUserActivityFacade: IAdminUserActivityFacade,
  ) {}

  async execute(input: GetUserActivityLogsInput): Promise<UserActivityResponseDto> {
    const user = await this._userManagementFacade.getUserById(input.userId);
    if (!user) {
      throw new DomainException(ErrorCode.USER_NOT_FOUND, USER_ACTIVITY_ERROR_MESSAGES.USER_NOT_FOUND);
    }

    const page = Math.min(
      Math.max(USER_ACTIVITY_PAGINATION_LIMITS.MIN_PAGE, Math.floor(input.page)),
      USER_ACTIVITY_PAGINATION_LIMITS.MAX_PAGE,
    );
    const limit = Math.min(
      Math.max(USER_ACTIVITY_PAGINATION_LIMITS.MIN_LIMIT, Math.floor(input.limit)),
      USER_ACTIVITY_PAGINATION_LIMITS.MAX_LIMIT,
    );
    const fetchWindow = page * limit;

    const isSuperAdmin = input.actorRole === AdminRole.SUPER_ADMIN;
    const canViewBilling = isSuperAdmin || input.actorPermissions.includes(AdminPermission.BILLING_VIEW);
    const canViewReports = isSuperAdmin || input.actorPermissions.includes(AdminPermission.REPORTS_VIEW);
    const canViewSupport = isSuperAdmin || input.actorPermissions.includes(AdminPermission.SUPPORT_VIEW);

    const includeBilling =
      canViewBilling &&
      (input.category === UserActivityCategory.ALL || input.category === UserActivityCategory.BILLING);
    const includeReports =
      canViewReports &&
      (input.category === UserActivityCategory.ALL || input.category === UserActivityCategory.REPORTS);
    const includeSupport =
      canViewSupport &&
      (input.category === UserActivityCategory.ALL || input.category === UserActivityCategory.SUPPORT);
    const includeAdminHistory =
      input.category === UserActivityCategory.ALL ||
      input.category === UserActivityCategory.MODERATION ||
      input.category === UserActivityCategory.VERIFICATION;

    const [billingData, reportData, supportData, adminData] = await Promise.all([
      canViewBilling
        ? this._billingUserActivityFacade.getUserBillingActivity(input.userId, includeBilling ? fetchWindow : 1)
        : Promise.resolve(null),
      includeReports
        ? this._reportsUserActivityFacade.getUserReportHistory(input.userId, fetchWindow)
        : Promise.resolve([]),
      includeSupport
        ? this._supportUserActivityFacade.getUserSupportTicketHistory(input.userId, fetchWindow)
        : Promise.resolve([]),
      includeAdminHistory
        ? this._adminUserActivityFacade.getUserActivityHistory(input.userId, fetchWindow)
        : Promise.resolve(null),
    ]);

    const billingSummary: UserActivityBillingSummaryDto | null = billingData
      ? UserActivityLogMapper.toBillingSummaryDto(billingData)
      : null;

    const collectedItems: UserActivityItemDto[] = [];

    if (includeBilling && billingData) {
      collectedItems.push(...UserActivityLogMapper.fromBillingTransactions(billingData.transactions));
    }
    if (includeReports) {
      collectedItems.push(...UserActivityLogMapper.fromReports(reportData));
    }
    if (includeSupport) {
      collectedItems.push(...UserActivityLogMapper.fromSupportTickets(supportData));
    }
    if (adminData) {
      if (input.category === UserActivityCategory.ALL || input.category === UserActivityCategory.MODERATION) {
        collectedItems.push(
          ...UserActivityLogMapper.fromModerationLogs(adminData.moderationLogs),
          ...UserActivityLogMapper.fromAdminAuditLogs(adminData.adminAuditLogs),
        );
      }
      if (input.category === UserActivityCategory.ALL || input.category === UserActivityCategory.VERIFICATION) {
        collectedItems.push(
          ...UserActivityLogMapper.fromKycTasks(adminData.kycTasks),
          ...UserActivityLogMapper.fromPhotoTasks(adminData.photoTasks),
        );
      }
    }

    collectedItems.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    const startIndex = (page - 1) * limit;
    const pagedItems = collectedItems.slice(startIndex, startIndex + limit);

    return UserActivityLogMapper.toResponseDto(billingSummary, pagedItems, collectedItems.length, page, limit);
  }
}
