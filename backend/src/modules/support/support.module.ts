import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EnvConfig } from '../../shared/infrastructure/config/env.config';
import { AdminModule } from '../admin/admin.module';
import { SystemSettingsModule } from '../system-settings/system-settings.module';
import { UserModule } from '../users/users.module';
import { FRONTEND_ROUTES } from '../../shared/infrastructure/constants/frontend-routes.constant';
import { ASSIGN_SUPPORT_TICKET_MANUALLY_USE_CASE } from './application/interfaces/assign-support-ticket-manually.use-case.interface';
import { ASSIGN_SUPPORT_TICKET_ROUND_ROBIN_USE_CASE } from './application/interfaces/assign-support-ticket-round-robin.use-case.interface';
import { CHECK_SUPPORT_TICKET_SLA_USE_CASE } from './application/interfaces/check-support-ticket-sla.use-case.interface';
import { CLASSIFY_SUPPORT_TICKET_USE_CASE } from './application/interfaces/classify-support-ticket.use-case.interface';
import { DRAIN_SUPPORT_ROUTING_POOL_USE_CASE } from './application/interfaces/drain-support-routing-pool.use-case.interface';
import { NOTIFY_SUPPORT_SUPERVISORS_USE_CASE } from './application/interfaces/notify-support-supervisors.use-case.interface';
import { PROCESS_SUPPORT_CLASSIFICATION_JOB_USE_CASE } from './application/interfaces/process-support-classification-job.use-case.interface';
import { PROCESS_SUPPORT_TICKET_SLA_JOB_USE_CASE } from './application/interfaces/process-support-ticket-sla-job.use-case.interface';
import { RECOVER_SUPPORT_WORK_USE_CASE } from './application/interfaces/recover-support-work.use-case.interface';
import { REPLAY_SUPPORT_ASSIGNMENT_AUDIT_USE_CASE } from './application/interfaces/replay-support-assignment-audit.use-case.interface';
import {
  REPLY_ADMIN_SUPPORT_TICKET_USE_CASE,
  SUPPORT_ADMIN_REPLY_CONFIG,
  TRIAGE_SUPPORT_TICKET_USE_CASE,
} from './application/interfaces/admin-support-mutation.use-cases.interface';
import {
  GET_ADMIN_SUPPORT_METRICS_USE_CASE,
  GET_ADMIN_SUPPORT_QUEUE_USE_CASE,
  GET_ADMIN_SUPPORT_TICKET_DETAIL_USE_CASE,
  GET_ADMIN_SUPPORT_WORKLOAD_USE_CASE,
} from './application/interfaces/admin-support-query.use-cases.interface';
import {
  MARK_WAITING_INTERNAL_SUPPORT_TICKET_USE_CASE,
  RELEASE_ADMIN_SUPPORT_TICKET_USE_CASE,
  REQUEST_INFO_ADMIN_SUPPORT_TICKET_USE_CASE,
  RESOLVE_ADMIN_SUPPORT_TICKET_USE_CASE,
} from './application/interfaces/admin-support-ticket-lifecycle.use-cases.interface';
import { PRESIGN_ADMIN_SUPPORT_ATTACHMENT_USE_CASE } from './application/interfaces/admin-support-attachment.use-cases.interface';
import { RELEASE_SUPPORT_TICKET_ASSIGNMENT_USE_CASE } from './application/interfaces/release-support-ticket-assignment.use-case.interface';
import { REQUEST_SUPPORT_TICKET_INFORMATION_USE_CASE } from './application/interfaces/request-support-ticket-information.use-case.interface';
import { RESOLVE_SUPPORT_TICKET_USE_CASE } from './application/interfaces/resolve-support-ticket.use-case.interface';
import { RESUME_SUPPORT_TICKET_FROM_USER_REPLY_USE_CASE } from './application/interfaces/resume-support-ticket-from-user-reply.use-case.interface';
import { REOPEN_SUPPORT_TICKET_USE_CASE } from './application/interfaces/reopen-support-ticket.use-case.interface';
import { REQUEUE_INELIGIBLE_SUPPORT_ASSIGNMENTS_USE_CASE } from './application/interfaces/requeue-ineligible-support-assignments.use-case.interface';
import {
  ENQUEUE_SUPPORT_ATTACHMENT_SCAN_JOB,
  ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB,
  ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB,
  ENQUEUE_SUPPORT_TICKET_CLASSIFICATION_JOB,
  ENQUEUE_SUPPORT_TICKET_SLA_CHECK_JOB,
} from './application/interfaces/support-job-queue.interface';
import { SCAN_SUPPORT_ATTACHMENT_USE_CASE } from './application/interfaces/scan-support-attachment.use-case.interface';
import {
  CLAMAV_SUPPORT_ATTACHMENT_SCANNER,
  MAGIC_BYTES_SUPPORT_ATTACHMENT_SCANNER,
  SUPPORT_ATTACHMENT_SCANNER_PORT,
} from './application/interfaces/support-attachment-scanner.interface';
import { ScanSupportAttachmentUseCase } from './application/use-cases/scan-support-attachment.use-case';
import { SUPPORT_TICKET_LIFECYCLE_TRANSACTION } from './application/interfaces/support-ticket-lifecycle-transaction.interface';
import { SUPPORT_MESSAGE_REPLY_CORE_SERVICE } from './application/interfaces/support-message-reply-core.interface';
import {
  REQUEST_APPEAL_OTP_USE_CASE,
  SUPPORT_APPEAL_OTP_CONFIG,
  SupportAppealOtpConfig,
  VERIFY_APPEAL_OTP_USE_CASE,
} from './application/interfaces/appeal-otp.use-cases.interface';
import {
  CREATE_APPEAL_SUPPORT_TICKET_USE_CASE,
  GET_APPEAL_SUPPORT_TICKET_DETAIL_USE_CASE,
  PRESIGN_APPEAL_SUPPORT_ATTACHMENT_USE_CASE,
  REPLY_APPEAL_SUPPORT_TICKET_USE_CASE,
  REOPEN_APPEAL_SUPPORT_TICKET_USE_CASE,
  SUPPORT_APPEAL_TICKET_CONFIG,
  SupportAppealTicketConfig,
} from './application/interfaces/appeal-support-ticket.use-cases.interface';
import { APPEAL_SUPPORT_TICKET_ACCESS_SERVICE } from './application/interfaces/appeal-support-ticket-access.interface';
import {
  GET_USER_SUPPORT_TICKET_DETAIL_USE_CASE,
  GET_USER_SUPPORT_TICKETS_USE_CASE,
  PRESIGN_USER_SUPPORT_ATTACHMENT_USE_CASE,
  REOPEN_USER_SUPPORT_TICKET_USE_CASE,
  REPLY_USER_SUPPORT_TICKET_USE_CASE,
} from './application/interfaces/user-support-ticket.use-cases.interface';
import { SUPPORT_SUPERVISOR_ALERT_ELIGIBILITY_SERVICE } from './application/interfaces/support-supervisor-alert-eligibility.service.interface';
import { SUPPORT_APPEAL_OTP_STORE } from './application/interfaces/support-appeal-otp-store.interface';
import { SUPPORT_ATTACHMENT_STORAGE_SERVICE } from './application/interfaces/support-attachment-storage.interface';
import { SUPPORT_RATE_LIMITER } from './application/interfaces/support-rate-limiter.interface';
import { CREATE_USER_SUPPORT_TICKET_USE_CASE } from './application/interfaces/create-user-support-ticket.use-case.interface';
import {
  SUBMIT_SUPPORT_TICKET_CORE_SERVICE,
  SUPPORT_TICKET_INTAKE_CONFIG,
} from './application/interfaces/support-ticket-intake.interface';
import { SWEEP_SUPPORT_TICKET_LIFECYCLE_USE_CASE } from './application/interfaces/sweep-support-ticket-lifecycle.use-case.interface';
import {
  FALLBACK_TICKET_CLASSIFIER,
  ISupportClassifierConfig,
  PRIMARY_TICKET_CLASSIFIER,
  SUPPORT_CLASSIFIER_CONFIG,
  TICKET_CLASSIFIER_PORT,
} from './application/interfaces/ticket-classifier-port.interface';
import { AssignSupportTicketManuallyUseCase } from './application/use-cases/assign-support-ticket-manually.use-case';
import { AssignSupportTicketRoundRobinUseCase } from './application/use-cases/assign-support-ticket-round-robin.use-case';
import { CheckSupportTicketSlaUseCase } from './application/use-cases/check-support-ticket-sla.use-case';
import { SupportTicketLifecycleTransactionService } from './application/services/support-ticket-lifecycle-transaction.service';
import { SupportMessageReplyCoreService } from './application/services/support-message-reply-core.service';
import { SubmitSupportTicketCoreService } from './application/services/submit-support-ticket-core.service';
import { SupportSupervisorAlertEligibilityService } from './application/services/support-supervisor-alert-eligibility.service';
import { AdminSupportAvailabilityListener } from './application/listeners/admin-support-availability.listener';
import { AdminSupportEligibilityListener } from './application/listeners/admin-support-eligibility.listener';
import { ClassifySupportTicketUseCase } from './application/use-cases/classify-support-ticket.use-case';
import { DrainSupportRoutingPoolUseCase } from './application/use-cases/drain-support-routing-pool.use-case';
import { NotifySupportSupervisorsUseCase } from './application/use-cases/notify-support-supervisors.use-case';
import { ProcessSupportClassificationJobUseCase } from './application/use-cases/process-support-classification-job.use-case';
import { ProcessSupportTicketSlaJobUseCase } from './application/use-cases/process-support-ticket-sla-job.use-case';
import { RecoverSupportWorkUseCase } from './application/use-cases/recover-support-work.use-case';
import { ReleaseSupportTicketAssignmentUseCase } from './application/use-cases/release-support-ticket-assignment.use-case';
import { RequestSupportTicketInformationUseCase } from './application/use-cases/request-support-ticket-information.use-case';
import { ResolveSupportTicketUseCase } from './application/use-cases/resolve-support-ticket.use-case';
import { ResumeSupportTicketFromUserReplyUseCase } from './application/use-cases/resume-support-ticket-from-user-reply.use-case';
import { ReopenSupportTicketUseCase } from './application/use-cases/reopen-support-ticket.use-case';
import { RequeueIneligibleSupportAssignmentsUseCase } from './application/use-cases/requeue-ineligible-support-assignments.use-case';
import { ReplaySupportAssignmentAuditUseCase } from './application/use-cases/replay-support-assignment-audit.use-case';
import { GetAdminSupportQueueUseCase } from './application/use-cases/get-admin-support-queue.use-case';
import { GetAdminSupportTicketDetailUseCase } from './application/use-cases/get-admin-support-ticket-detail.use-case';
import { GetAdminSupportWorkloadUseCase } from './application/use-cases/get-admin-support-workload.use-case';
import { GetAdminSupportMetricsUseCase } from './application/use-cases/get-admin-support-metrics.use-case';
import { TriageSupportTicketUseCase } from './application/use-cases/triage-support-ticket.use-case';
import { ReplyAdminSupportTicketUseCase } from './application/use-cases/reply-admin-support-ticket.use-case';
import { RequestInfoAdminSupportTicketUseCase } from './application/use-cases/request-info-admin-support-ticket.use-case';
import { MarkWaitingInternalSupportTicketUseCase } from './application/use-cases/mark-waiting-internal-support-ticket.use-case';
import { ResolveAdminSupportTicketUseCase } from './application/use-cases/resolve-admin-support-ticket.use-case';
import { ReleaseAdminSupportTicketUseCase } from './application/use-cases/release-admin-support-ticket.use-case';
import { PresignAdminSupportAttachmentUseCase } from './application/use-cases/presign-admin-support-attachment.use-case';
import { SweepSupportTicketLifecycleUseCase } from './application/use-cases/sweep-support-ticket-lifecycle.use-case';
import { SUPPORT_MESSAGE_REPOSITORY } from './domain/interfaces/support-message-repository.interface';
import { SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_REPOSITORY } from './domain/interfaces/support-supervisor-alert-occurrence-repository.interface';
import { SUPPORT_SUPERVISOR_ALERT_REPOSITORY } from './domain/interfaces/support-supervisor-alert-repository.interface';
import { SUPPORT_TICKET_ACTIVITY_REPOSITORY } from './domain/interfaces/support-ticket-activity-repository.interface';
import { SUPPORT_RECOVERY_PROGRESS_REPOSITORY } from './domain/interfaces/support-recovery-progress.interface';
import { SUPPORT_ROUTING_PROGRESS_REPOSITORY } from './domain/interfaces/support-routing-progress.interface';
import { SUPPORT_TICKET_REPOSITORY } from './domain/interfaces/support-ticket-repository.interface';
import { SUPPORT_TRANSACTION_RUNNER } from './domain/interfaces/support-transaction.interface';
import {
  SUPPORT_AGENT_WORKLOAD_REPOSITORY,
  SUPPORT_ROTATION_POOL_REPOSITORY,
} from './domain/interfaces/support-workload-pool-repository.interface';
import { GeminiDecisionTicketClassifierAdapter } from './infrastructure/ai/gemini-decision-ticket-classifier.adapter';
import { GeminiStructuredJsonFallbackClassifierAdapter } from './infrastructure/ai/gemini-structured-json-fallback-classifier.adapter';
import { ResilientTicketClassifierAdapter } from './infrastructure/ai/resilient-ticket-classifier.adapter';
import { SupportAgentWorkloadRepository } from './infrastructure/persistence/repositories/support-agent-workload.repository';
import { SupportMessageRepository } from './infrastructure/persistence/repositories/support-message.repository';
import { SupportRecoveryProgressRepository } from './infrastructure/persistence/repositories/support-recovery-progress.repository';
import { SupportRotationPoolRepository } from './infrastructure/persistence/repositories/support-rotation-pool.repository';
import { SupportRoutingProgressRepository } from './infrastructure/persistence/repositories/support-routing-progress.repository';
import { SupportSupervisorAlertOccurrenceRepository } from './infrastructure/persistence/repositories/support-supervisor-alert-occurrence.repository';
import { SupportSupervisorAlertRepository } from './infrastructure/persistence/repositories/support-supervisor-alert.repository';
import { SupportTicketActivityRepository } from './infrastructure/persistence/repositories/support-ticket-activity.repository';
import { SupportTicketRepository } from './infrastructure/persistence/repositories/support-ticket.repository';
import {
  SupportAgentWorkloadSchema,
  SupportAgentWorkloadSchemaClass,
} from './infrastructure/persistence/schemas/support-agent-workload.schema';
import {
  SupportMessageSchema,
  SupportMessageSchemaClass,
} from './infrastructure/persistence/schemas/support-message.schema';
import {
  SupportRecoveryProgressSchema,
  SupportRecoveryProgressSchemaClass,
} from './infrastructure/persistence/schemas/support-recovery-progress.schema';
import {
  SupportRotationPoolSchema,
  SupportRotationPoolSchemaClass,
} from './infrastructure/persistence/schemas/support-rotation-pool.schema';
import {
  SupportRoutingProgressSchema,
  SupportRoutingProgressSchemaClass,
} from './infrastructure/persistence/schemas/support-routing-progress.schema';
import {
  SupportSupervisorAlertOccurrenceSchema,
  SupportSupervisorAlertOccurrenceSchemaClass,
} from './infrastructure/persistence/schemas/support-supervisor-alert-occurrence.schema';
import {
  SupportSupervisorAlertSchema,
  SupportSupervisorAlertSchemaClass,
} from './infrastructure/persistence/schemas/support-supervisor-alert.schema';
import {
  SupportTicketActivitySchema,
  SupportTicketActivitySchemaClass,
} from './infrastructure/persistence/schemas/support-ticket-activity.schema';
import {
  SupportTicketSchema,
  SupportTicketSchemaClass,
} from './infrastructure/persistence/schemas/support-ticket.schema';
import { SupportTransactionRunner } from './infrastructure/persistence/services/support-transaction.runner';
import { CreateUserSupportTicketUseCase } from './application/use-cases/create-user-support-ticket.use-case';
import { GetUserSupportTicketsUseCase } from './application/use-cases/get-user-support-tickets.use-case';
import { GetUserSupportTicketDetailUseCase } from './application/use-cases/get-user-support-ticket-detail.use-case';
import { PresignUserSupportAttachmentUseCase } from './application/use-cases/presign-user-support-attachment.use-case';
import { ReplyUserSupportTicketUseCase } from './application/use-cases/reply-user-support-ticket.use-case';
import { ReopenUserSupportTicketUseCase } from './application/use-cases/reopen-user-support-ticket.use-case';
import { RequestAppealOtpUseCase } from './application/use-cases/request-appeal-otp.use-case';
import { VerifyAppealOtpUseCase } from './application/use-cases/verify-appeal-otp.use-case';
import { CreateAppealSupportTicketUseCase } from './application/use-cases/create-appeal-support-ticket.use-case';
import { GetAppealSupportTicketDetailUseCase } from './application/use-cases/get-appeal-support-ticket-detail.use-case';
import { ReplyAppealSupportTicketUseCase } from './application/use-cases/reply-appeal-support-ticket.use-case';
import { ReopenAppealSupportTicketUseCase } from './application/use-cases/reopen-appeal-support-ticket.use-case';
import { PresignAppealSupportAttachmentUseCase } from './application/use-cases/presign-appeal-support-attachment.use-case';
import { AppealSupportTicketAccessService } from './application/services/appeal-support-ticket-access.service';
import { BullMqSupportJobQueueAdapter } from './infrastructure/queue/bullmq-support-job-queue.adapter';
import { BullMqSupportQueueBridge } from './infrastructure/queue/bullmq-support-queue.bridge';
import { SUPPORT_QUEUE_NAME } from './infrastructure/queue/constants/support-jobs.constant';
import {
  SUPPORT_JOB_SCHEDULER_CLIENT,
  SUPPORT_JOB_SUBMITTER,
} from './infrastructure/queue/interfaces/support-queue-bridge.interface';
import { SupportJobProcessor } from './infrastructure/queue/support-job.processor';
import { SupportJobScheduler } from './infrastructure/queue/support-job.scheduler';
import { RedisSupportAppealOtpService } from './infrastructure/security/redis-support-appeal-otp.service';
import { RedisSupportRateLimiterService } from './infrastructure/security/redis-support-rate-limiter.service';
import { ClamAvSupportAttachmentScannerAdapter } from './infrastructure/storage/clamav-support-attachment-scanner.adapter';
import { ConfigurableSupportAttachmentScannerAdapter } from './infrastructure/storage/configurable-support-attachment-scanner.adapter';
import { MagicBytesSupportAttachmentScannerAdapter } from './infrastructure/storage/magic-bytes-support-attachment-scanner.adapter';
import { SupportAttachmentStorageService } from './infrastructure/storage/support-attachment-storage.service';
import { SupportController } from './presentation/controllers/support.controller';
import { SupportAppealController } from './presentation/controllers/support-appeal.controller';
import { AdminSupportController } from './presentation/controllers/admin-support.controller';
import { GET_SUPPORT_DASHBOARD_METRICS_USE_CASE } from './application/interfaces/get-support-dashboard-metrics.use-case.interface';
import { GetSupportDashboardMetricsUseCase } from './application/use-cases/get-support-dashboard-metrics.use-case';
import { GET_USER_SUPPORT_ACTIVITY_USE_CASE } from './application/interfaces/get-user-support-activity.use-case.interface';
import { SUPPORT_METRICS_FACADE } from './application/interfaces/support-metrics-facade.interface';
import { SUPPORT_USER_ACTIVITY_FACADE } from './application/interfaces/support-user-activity-facade.interface';
import { SupportMetricsFacade } from './application/services/support-metrics.facade';
import { SupportUserActivityFacade } from './application/services/support-user-activity.facade';
import { GetUserSupportActivityUseCase } from './application/use-cases/get-user-support-activity.use-case';

@Module({
  imports: [
    AdminModule,
    SystemSettingsModule,
    UserModule,
    BullModule.registerQueueAsync({
      name: SUPPORT_QUEUE_NAME,
      useFactory: () => ({
        connection: { url: EnvConfig.redis.uri },
        defaultJobOptions: EnvConfig.supportQueue.jobOptions,
      }),
    }),
    MongooseModule.forFeature([
      { name: SupportTicketSchemaClass.name, schema: SupportTicketSchema },
      { name: SupportMessageSchemaClass.name, schema: SupportMessageSchema },
      { name: SupportAgentWorkloadSchemaClass.name, schema: SupportAgentWorkloadSchema },
      { name: SupportRotationPoolSchemaClass.name, schema: SupportRotationPoolSchema },
      { name: SupportRecoveryProgressSchemaClass.name, schema: SupportRecoveryProgressSchema },
      { name: SupportRoutingProgressSchemaClass.name, schema: SupportRoutingProgressSchema },
      { name: SupportTicketActivitySchemaClass.name, schema: SupportTicketActivitySchema },
      { name: SupportSupervisorAlertSchemaClass.name, schema: SupportSupervisorAlertSchema },
      { name: SupportSupervisorAlertOccurrenceSchemaClass.name, schema: SupportSupervisorAlertOccurrenceSchema },
    ]),
  ],
  providers: [
    {
      provide: SUPPORT_ADMIN_REPLY_CONFIG,
      useFactory: () => ({
        supportPortalUrl: `${EnvConfig.app.frontendUrl.replace(/\/+$/, '')}${FRONTEND_ROUTES.SUPPORT_PORTAL}`,
        supportAppealUrl: `${EnvConfig.app.frontendUrl.replace(/\/+$/, '')}${FRONTEND_ROUTES.SUPPORT_APPEAL}`,
      }),
    },
    { provide: GET_ADMIN_SUPPORT_QUEUE_USE_CASE, useClass: GetAdminSupportQueueUseCase },
    { provide: GET_ADMIN_SUPPORT_TICKET_DETAIL_USE_CASE, useClass: GetAdminSupportTicketDetailUseCase },
    { provide: GET_ADMIN_SUPPORT_WORKLOAD_USE_CASE, useClass: GetAdminSupportWorkloadUseCase },
    { provide: GET_ADMIN_SUPPORT_METRICS_USE_CASE, useClass: GetAdminSupportMetricsUseCase },
    { provide: TRIAGE_SUPPORT_TICKET_USE_CASE, useClass: TriageSupportTicketUseCase },
    { provide: REPLY_ADMIN_SUPPORT_TICKET_USE_CASE, useClass: ReplyAdminSupportTicketUseCase },
    { provide: REQUEST_INFO_ADMIN_SUPPORT_TICKET_USE_CASE, useClass: RequestInfoAdminSupportTicketUseCase },
    { provide: MARK_WAITING_INTERNAL_SUPPORT_TICKET_USE_CASE, useClass: MarkWaitingInternalSupportTicketUseCase },
    { provide: RESOLVE_ADMIN_SUPPORT_TICKET_USE_CASE, useClass: ResolveAdminSupportTicketUseCase },
    { provide: RELEASE_ADMIN_SUPPORT_TICKET_USE_CASE, useClass: ReleaseAdminSupportTicketUseCase },
    { provide: PRESIGN_ADMIN_SUPPORT_ATTACHMENT_USE_CASE, useClass: PresignAdminSupportAttachmentUseCase },
    {
      provide: SUPPORT_TICKET_INTAKE_CONFIG,
      useFactory: () => ({
        supportPortalUrl: `${EnvConfig.app.frontendUrl.replace(/\/+$/, '')}${FRONTEND_ROUTES.SUPPORT_PORTAL}`,
        supportAppealUrl: `${EnvConfig.app.frontendUrl.replace(/\/+$/, '')}${FRONTEND_ROUTES.SUPPORT_APPEAL}`,
      }),
    },
    { provide: SUBMIT_SUPPORT_TICKET_CORE_SERVICE, useClass: SubmitSupportTicketCoreService },
    { provide: CREATE_USER_SUPPORT_TICKET_USE_CASE, useClass: CreateUserSupportTicketUseCase },
    { provide: SUPPORT_MESSAGE_REPLY_CORE_SERVICE, useClass: SupportMessageReplyCoreService },
    { provide: GET_USER_SUPPORT_TICKETS_USE_CASE, useClass: GetUserSupportTicketsUseCase },
    { provide: GET_USER_SUPPORT_TICKET_DETAIL_USE_CASE, useClass: GetUserSupportTicketDetailUseCase },
    { provide: PRESIGN_USER_SUPPORT_ATTACHMENT_USE_CASE, useClass: PresignUserSupportAttachmentUseCase },
    { provide: REPLY_USER_SUPPORT_TICKET_USE_CASE, useClass: ReplyUserSupportTicketUseCase },
    { provide: REOPEN_USER_SUPPORT_TICKET_USE_CASE, useClass: ReopenUserSupportTicketUseCase },
    {
      provide: SUPPORT_APPEAL_OTP_CONFIG,
      useFactory: (): SupportAppealOtpConfig => ({
        otpTtlSeconds: EnvConfig.support.appealOtpTtlSeconds,
        rateLimitMaxRequests: EnvConfig.support.appealRateLimitMaxRequests,
        rateLimitWindowSeconds: EnvConfig.support.appealRateLimitWindowSeconds,
      }),
    },
    {
      provide: SUPPORT_APPEAL_TICKET_CONFIG,
      useFactory: (): SupportAppealTicketConfig => ({
        rateLimitMaxRequests: EnvConfig.support.appealRateLimitMaxRequests,
        rateLimitWindowSeconds: EnvConfig.support.appealRateLimitWindowSeconds,
      }),
    },
    { provide: REQUEST_APPEAL_OTP_USE_CASE, useClass: RequestAppealOtpUseCase },
    { provide: VERIFY_APPEAL_OTP_USE_CASE, useClass: VerifyAppealOtpUseCase },
    { provide: APPEAL_SUPPORT_TICKET_ACCESS_SERVICE, useClass: AppealSupportTicketAccessService },
    { provide: CREATE_APPEAL_SUPPORT_TICKET_USE_CASE, useClass: CreateAppealSupportTicketUseCase },
    { provide: GET_APPEAL_SUPPORT_TICKET_DETAIL_USE_CASE, useClass: GetAppealSupportTicketDetailUseCase },
    { provide: REPLY_APPEAL_SUPPORT_TICKET_USE_CASE, useClass: ReplyAppealSupportTicketUseCase },
    { provide: REOPEN_APPEAL_SUPPORT_TICKET_USE_CASE, useClass: ReopenAppealSupportTicketUseCase },
    { provide: PRESIGN_APPEAL_SUPPORT_ATTACHMENT_USE_CASE, useClass: PresignAppealSupportAttachmentUseCase },
    { provide: SUPPORT_TRANSACTION_RUNNER, useClass: SupportTransactionRunner },
    { provide: SUPPORT_TICKET_REPOSITORY, useClass: SupportTicketRepository },
    { provide: SUPPORT_MESSAGE_REPOSITORY, useClass: SupportMessageRepository },
    { provide: SUPPORT_AGENT_WORKLOAD_REPOSITORY, useClass: SupportAgentWorkloadRepository },
    { provide: SUPPORT_ROTATION_POOL_REPOSITORY, useClass: SupportRotationPoolRepository },
    { provide: SUPPORT_RECOVERY_PROGRESS_REPOSITORY, useClass: SupportRecoveryProgressRepository },
    { provide: SUPPORT_ROUTING_PROGRESS_REPOSITORY, useClass: SupportRoutingProgressRepository },
    { provide: SUPPORT_TICKET_ACTIVITY_REPOSITORY, useClass: SupportTicketActivityRepository },
    { provide: SUPPORT_SUPERVISOR_ALERT_REPOSITORY, useClass: SupportSupervisorAlertRepository },
    { provide: SUPPORT_SUPERVISOR_ALERT_OCCURRENCE_REPOSITORY, useClass: SupportSupervisorAlertOccurrenceRepository },
    { provide: SUPPORT_ATTACHMENT_STORAGE_SERVICE, useClass: SupportAttachmentStorageService },
    { provide: MAGIC_BYTES_SUPPORT_ATTACHMENT_SCANNER, useClass: MagicBytesSupportAttachmentScannerAdapter },
    { provide: CLAMAV_SUPPORT_ATTACHMENT_SCANNER, useClass: ClamAvSupportAttachmentScannerAdapter },
    { provide: SUPPORT_ATTACHMENT_SCANNER_PORT, useClass: ConfigurableSupportAttachmentScannerAdapter },
    { provide: SCAN_SUPPORT_ATTACHMENT_USE_CASE, useClass: ScanSupportAttachmentUseCase },
    { provide: SUPPORT_RATE_LIMITER, useClass: RedisSupportRateLimiterService },
    { provide: SUPPORT_APPEAL_OTP_STORE, useClass: RedisSupportAppealOtpService },
    BullMqSupportQueueBridge,
    { provide: SUPPORT_JOB_SUBMITTER, useExisting: BullMqSupportQueueBridge },
    { provide: SUPPORT_JOB_SCHEDULER_CLIENT, useExisting: BullMqSupportQueueBridge },
    BullMqSupportJobQueueAdapter,
    { provide: ENQUEUE_SUPPORT_TICKET_CLASSIFICATION_JOB, useExisting: BullMqSupportJobQueueAdapter },
    { provide: ENQUEUE_SUPPORT_ROUTING_POOL_DRAIN_JOB, useExisting: BullMqSupportJobQueueAdapter },
    { provide: ENQUEUE_SUPPORT_TICKET_SLA_CHECK_JOB, useExisting: BullMqSupportJobQueueAdapter },
    { provide: ENQUEUE_SUPPORT_SUPERVISOR_ALERT_JOB, useExisting: BullMqSupportJobQueueAdapter },
    { provide: ENQUEUE_SUPPORT_ATTACHMENT_SCAN_JOB, useExisting: BullMqSupportJobQueueAdapter },
    SupportJobProcessor,
    SupportJobScheduler,
    AdminSupportAvailabilityListener,
    AdminSupportEligibilityListener,
    { provide: PRIMARY_TICKET_CLASSIFIER, useClass: GeminiDecisionTicketClassifierAdapter },
    { provide: FALLBACK_TICKET_CLASSIFIER, useClass: GeminiStructuredJsonFallbackClassifierAdapter },
    { provide: TICKET_CLASSIFIER_PORT, useClass: ResilientTicketClassifierAdapter },
    {
      provide: SUPPORT_CLASSIFIER_CONFIG,
      useFactory: (): ISupportClassifierConfig => ({
        confidenceThreshold: EnvConfig.gemini.supportClassifierConfidenceThreshold,
        safetyThreshold: EnvConfig.gemini.supportClassifierSafetyThreshold,
      }),
    },
    { provide: CLASSIFY_SUPPORT_TICKET_USE_CASE, useClass: ClassifySupportTicketUseCase },
    { provide: PROCESS_SUPPORT_CLASSIFICATION_JOB_USE_CASE, useClass: ProcessSupportClassificationJobUseCase },
    { provide: DRAIN_SUPPORT_ROUTING_POOL_USE_CASE, useClass: DrainSupportRoutingPoolUseCase },
    { provide: CHECK_SUPPORT_TICKET_SLA_USE_CASE, useClass: CheckSupportTicketSlaUseCase },
    { provide: PROCESS_SUPPORT_TICKET_SLA_JOB_USE_CASE, useClass: ProcessSupportTicketSlaJobUseCase },
    { provide: NOTIFY_SUPPORT_SUPERVISORS_USE_CASE, useClass: NotifySupportSupervisorsUseCase },
    { provide: RECOVER_SUPPORT_WORK_USE_CASE, useClass: RecoverSupportWorkUseCase },
    { provide: SWEEP_SUPPORT_TICKET_LIFECYCLE_USE_CASE, useClass: SweepSupportTicketLifecycleUseCase },
    { provide: ASSIGN_SUPPORT_TICKET_ROUND_ROBIN_USE_CASE, useClass: AssignSupportTicketRoundRobinUseCase },
    { provide: ASSIGN_SUPPORT_TICKET_MANUALLY_USE_CASE, useClass: AssignSupportTicketManuallyUseCase },
    { provide: REPLAY_SUPPORT_ASSIGNMENT_AUDIT_USE_CASE, useClass: ReplaySupportAssignmentAuditUseCase },
    { provide: SUPPORT_TICKET_LIFECYCLE_TRANSACTION, useClass: SupportTicketLifecycleTransactionService },
    { provide: SUPPORT_SUPERVISOR_ALERT_ELIGIBILITY_SERVICE, useClass: SupportSupervisorAlertEligibilityService },
    { provide: RELEASE_SUPPORT_TICKET_ASSIGNMENT_USE_CASE, useClass: ReleaseSupportTicketAssignmentUseCase },
    { provide: REQUEST_SUPPORT_TICKET_INFORMATION_USE_CASE, useClass: RequestSupportTicketInformationUseCase },
    { provide: RESOLVE_SUPPORT_TICKET_USE_CASE, useClass: ResolveSupportTicketUseCase },
    { provide: RESUME_SUPPORT_TICKET_FROM_USER_REPLY_USE_CASE, useClass: ResumeSupportTicketFromUserReplyUseCase },
    { provide: REOPEN_SUPPORT_TICKET_USE_CASE, useClass: ReopenSupportTicketUseCase },
    { provide: REQUEUE_INELIGIBLE_SUPPORT_ASSIGNMENTS_USE_CASE, useClass: RequeueIneligibleSupportAssignmentsUseCase },
    { provide: GET_SUPPORT_DASHBOARD_METRICS_USE_CASE, useClass: GetSupportDashboardMetricsUseCase },
    { provide: SUPPORT_METRICS_FACADE, useClass: SupportMetricsFacade },
    { provide: GET_USER_SUPPORT_ACTIVITY_USE_CASE, useClass: GetUserSupportActivityUseCase },
    { provide: SUPPORT_USER_ACTIVITY_FACADE, useClass: SupportUserActivityFacade },
  ],
  exports: [SUPPORT_METRICS_FACADE, SUPPORT_USER_ACTIVITY_FACADE],
  controllers: [SupportController, SupportAppealController, AdminSupportController],
})
export class SupportModule {}
