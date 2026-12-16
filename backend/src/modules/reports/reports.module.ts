import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminModule } from '../admin/admin.module';
import { ChatModule } from '../chat/chat.module';
import { UserModule } from '../users/users.module';
import { REPORT_AI_TRIAGE_PORT } from './application/interfaces/report-ai-triage.port';
import { REPORT_EVIDENCE_STORAGE_PORT } from './application/interfaces/report-evidence-storage.port';
import {
  CLAIM_REPORT_USE_CASE,
  CREATE_REPORT_USE_CASE,
  GET_ADMIN_REPORT_DETAIL_USE_CASE,
  GET_ADMIN_REPORTS_USE_CASE,
  RELEASE_REPORT_CLAIM_USE_CASE,
  RESOLVE_REPORT_USE_CASE,
  TAKEOVER_REPORT_CLAIM_USE_CASE,
} from './application/interfaces/report-use-cases.interface';
import { ClaimReportUseCase } from './application/use-cases/claim-report.use-case';
import { CreateReportUseCase } from './application/use-cases/create-report.use-case';
import { GetAdminReportDetailUseCase } from './application/use-cases/get-admin-report-detail.use-case';
import { GetAdminReportsUseCase } from './application/use-cases/get-admin-reports.use-case';
import { ReleaseReportClaimUseCase } from './application/use-cases/release-report-claim.use-case';
import { ResolveReportUseCase } from './application/use-cases/resolve-report.use-case';
import { TakeoverReportClaimUseCase } from './application/use-cases/takeover-report-claim.use-case';
import { REPORT_REPOSITORY } from './domain/interfaces/report-repository.interface';
import { GeminiReportTriageAdapter } from './infrastructure/adapters/gemini-report-triage.adapter';
import { S3ReportEvidenceStorageAdapter } from './infrastructure/adapters/s3-report-evidence-storage.adapter';
import { MongoReportRepository } from './infrastructure/persistence/repositories/mongo-report.repository';
import { ReportSchema, ReportSchemaClass } from './infrastructure/persistence/schemas/report.schema';
import { AdminReportsController } from './presentation/controllers/admin-reports.controller';
import { UserReportsController } from './presentation/controllers/user-reports.controller';
import { GET_REPORTS_DASHBOARD_METRICS_USE_CASE } from './application/interfaces/get-reports-dashboard-metrics.use-case.interface';
import { GetReportsDashboardMetricsUseCase } from './application/use-cases/get-reports-dashboard-metrics.use-case';
import { GET_USER_REPORT_ACTIVITY_USE_CASE } from './application/interfaces/get-user-report-activity.use-case.interface';
import { REPORTS_METRICS_FACADE } from './application/interfaces/reports-metrics-facade.interface';
import { REPORTS_USER_ACTIVITY_FACADE } from './application/interfaces/reports-user-activity-facade.interface';
import { ReportsMetricsFacade } from './application/services/reports-metrics.facade';
import { ReportsUserActivityFacade } from './application/services/reports-user-activity.facade';
import { GetUserReportActivityUseCase } from './application/use-cases/get-user-report-activity.use-case';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: ReportSchemaClass.name, schema: ReportSchema }]),
    AdminModule,
    UserModule,
    ChatModule,
  ],
  controllers: [UserReportsController, AdminReportsController],
  providers: [
    {
      provide: REPORT_REPOSITORY,
      useClass: MongoReportRepository,
    },
    {
      provide: REPORT_AI_TRIAGE_PORT,
      useClass: GeminiReportTriageAdapter,
    },
    {
      provide: REPORT_EVIDENCE_STORAGE_PORT,
      useClass: S3ReportEvidenceStorageAdapter,
    },
    {
      provide: CREATE_REPORT_USE_CASE,
      useClass: CreateReportUseCase,
    },
    {
      provide: GET_ADMIN_REPORTS_USE_CASE,
      useClass: GetAdminReportsUseCase,
    },
    {
      provide: GET_ADMIN_REPORT_DETAIL_USE_CASE,
      useClass: GetAdminReportDetailUseCase,
    },
    {
      provide: CLAIM_REPORT_USE_CASE,
      useClass: ClaimReportUseCase,
    },
    {
      provide: RELEASE_REPORT_CLAIM_USE_CASE,
      useClass: ReleaseReportClaimUseCase,
    },
    {
      provide: TAKEOVER_REPORT_CLAIM_USE_CASE,
      useClass: TakeoverReportClaimUseCase,
    },
    {
      provide: RESOLVE_REPORT_USE_CASE,
      useClass: ResolveReportUseCase,
    },
    {
      provide: GET_REPORTS_DASHBOARD_METRICS_USE_CASE,
      useClass: GetReportsDashboardMetricsUseCase,
    },
    {
      provide: REPORTS_METRICS_FACADE,
      useClass: ReportsMetricsFacade,
    },
    {
      provide: GET_USER_REPORT_ACTIVITY_USE_CASE,
      useClass: GetUserReportActivityUseCase,
    },
    {
      provide: REPORTS_USER_ACTIVITY_FACADE,
      useClass: ReportsUserActivityFacade,
    },
  ],
  exports: [REPORTS_METRICS_FACADE, REPORTS_USER_ACTIVITY_FACADE],
})
export class ReportsModule {}
