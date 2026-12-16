import {
  AdminUserActivityAuditDto,
  AdminUserActivityKycTaskDto,
  AdminUserActivityModerationDto,
  AdminUserActivityPhotoTaskDto,
} from '../../../admin/application/interfaces/admin-user-activity-facade.interface';
import { BillingTransactionResponseDto } from '../../../billing/application/dtos/billing-transaction-response.dto';
import { BillingUserActivityDto } from '../../../billing/application/dtos/billing-user-activity.dto';
import { ReportUserActivityDto } from '../../../reports/application/interfaces/reports-user-activity-facade.interface';
import { SupportUserActivityTicketDto } from '../../../support/application/interfaces/support-user-activity-facade.interface';
import { UserActivityCategory, UserActivityItemType } from '../../domain/enums/user-activity.enums';
import {
  UserActivityBillingSummaryDto,
  UserActivityItemDto,
  UserActivityResponseDto,
} from '../dtos/user-activity-log.dto';

export class UserActivityLogMapper {
  public static toBillingSummaryDto(activity: BillingUserActivityDto): UserActivityBillingSummaryDto {
    return {
      planId: activity.subscription?.planId ?? null,
      subscriptionStatus: activity.subscription?.status ?? null,
      currentPeriodEnd: activity.subscription?.currentPeriodEnd ?? null,
      autoRenew: activity.subscription?.autoRenew ?? null,
      creditBalance: activity.creditBalance,
    };
  }

  public static fromBillingTransactions(transactions: BillingTransactionResponseDto[]): UserActivityItemDto[] {
    return transactions.map((txn) => ({
      id: `billing:${txn.id}`,
      category: UserActivityCategory.BILLING,
      itemType: UserActivityItemType.BILLING_TRANSACTION,
      title: txn.type,
      summary: txn.amount ? `${txn.description} (${txn.amount.formatted})` : txn.description,
      status: txn.status,
      referenceCode: txn.receiptNumber ?? txn.gatewayPaymentId ?? txn.referenceId ?? null,
      environment: txn.environment,
      metadata: {
        creditsDelta: txn.creditsDelta,
        gatewayOrderId: txn.gatewayOrderId,
      },
      createdAt: new Date(txn.createdAt),
    }));
  }

  public static fromReports(reports: ReportUserActivityDto[]): UserActivityItemDto[] {
    return reports.map((report) => ({
      id: `report:${report.id}`,
      category: UserActivityCategory.REPORTS,
      itemType:
        report.direction === 'FILED' ? UserActivityItemType.REPORT_FILED : UserActivityItemType.REPORTED_AGAINST,
      title: report.direction === 'FILED' ? 'REPORT FILED BY USER' : 'REPORTED BY ANOTHER USER',
      summary: report.actionTaken
        ? `${report.reason} · ${report.source} · Action: ${report.actionTaken}`
        : `${report.reason} · ${report.source}`,
      status: report.status,
      referenceCode: report.reportCode,
      environment: null,
      metadata: {
        direction: report.direction,
        severityRank: report.severityRank,
        actionTaken: report.actionTaken,
      },
      createdAt: new Date(report.createdAt),
    }));
  }

  public static fromSupportTickets(tickets: SupportUserActivityTicketDto[]): UserActivityItemDto[] {
    return tickets.map((ticket) => ({
      id: `support:${ticket.id}`,
      category: UserActivityCategory.SUPPORT,
      itemType: UserActivityItemType.SUPPORT_TICKET,
      title: ticket.category ?? 'SUPPORT_TICKET',
      summary: `${ticket.subject} (${ticket.priority} · ${ticket.submissionChannel})`,
      status: ticket.status,
      referenceCode: ticket.ticketCode,
      environment: null,
      metadata: {
        priority: ticket.priority,
        submissionChannel: ticket.submissionChannel,
      },
      createdAt: new Date(ticket.createdAt),
    }));
  }

  public static fromModerationLogs(logs: AdminUserActivityModerationDto[]): UserActivityItemDto[] {
    return logs.map((log) => ({
      id: `moderation:${log.id}`,
      category: UserActivityCategory.MODERATION,
      itemType: UserActivityItemType.MODERATION_ACTION,
      title: log.action,
      summary: log.durationContext ? `${log.reason} (${log.durationContext})` : log.reason,
      status: log.action,
      referenceCode: null,
      environment: null,
      metadata: {
        adminId: log.adminId,
        durationContext: log.durationContext,
      },
      createdAt: new Date(log.createdAt),
    }));
  }

  public static fromAdminAuditLogs(logs: AdminUserActivityAuditDto[]): UserActivityItemDto[] {
    return logs.map((log) => ({
      id: `audit:${log.id}`,
      category: UserActivityCategory.MODERATION,
      itemType: UserActivityItemType.ADMIN_USER_AUDIT,
      title: log.action,
      summary: log.adminName ? `Action by ${log.adminName}` : `Action by ${log.adminId}`,
      status: log.action,
      referenceCode: null,
      environment: null,
      metadata: log.details,
      createdAt: new Date(log.createdAt),
    }));
  }

  public static fromKycTasks(tasks: AdminUserActivityKycTaskDto[]): UserActivityItemDto[] {
    return tasks.map((task) => ({
      id: `kyc:${task.id}`,
      category: UserActivityCategory.VERIFICATION,
      itemType: UserActivityItemType.KYC_VERIFICATION,
      title: `KYC_${task.taskStatus}`,
      summary: task.rejectionReason
        ? `${task.documentType} (${task.issuingCountry}) · ${task.rejectionReason}`
        : `${task.documentType} (${task.issuingCountry})`,
      status: task.taskStatus,
      referenceCode: null,
      environment: null,
      metadata: {
        reviewDecision: task.reviewDecision,
        resubmissionReasons: task.resubmissionReasons,
      },
      createdAt: new Date(task.resolvedAt ?? task.createdAt),
    }));
  }

  public static fromPhotoTasks(tasks: AdminUserActivityPhotoTaskDto[]): UserActivityItemDto[] {
    return tasks.map((task) => ({
      id: `photo:${task.id}`,
      category: UserActivityCategory.VERIFICATION,
      itemType: UserActivityItemType.PHOTO_VERIFICATION,
      title: `PHOTO_${task.taskStatus}`,
      summary: task.rejectionReason ? `Photo ${task.photoId} · ${task.rejectionReason}` : `Photo ${task.photoId}`,
      status: task.taskStatus,
      referenceCode: task.photoId,
      environment: null,
      metadata: null,
      createdAt: new Date(task.resolvedAt ?? task.createdAt),
    }));
  }

  public static toResponseDto(
    billingSummary: UserActivityBillingSummaryDto | null,
    items: UserActivityItemDto[],
    total: number,
    page: number,
    limit: number,
  ): UserActivityResponseDto {
    return {
      billingSummary,
      items,
      total,
      page,
      limit,
    };
  }
}
