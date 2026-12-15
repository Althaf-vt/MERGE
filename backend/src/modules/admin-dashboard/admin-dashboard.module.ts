import { Module } from '@nestjs/common';
import { AdminModule } from '../admin/admin.module';
import { BillingModule } from '../billing/billing.module';
import { CastingDirectorModule } from '../casting-director/casting-director.module';
import { ChatModule } from '../chat/chat.module';
import { ConnectionsModule } from '../connections/connections.module';
import { LumenModule } from '../lumen/lumen.module';
import { ReportsModule } from '../reports/reports.module';
import { ScenePartnerModule } from '../scene-partner/scene-partner.module';
import { SupportModule } from '../support/support.module';
import { SystemSettingsModule } from '../system-settings/system-settings.module';
import { UserModule } from '../users/users.module';
import {
  GET_ADMIN_DASHBOARD_OVERVIEW_USE_CASE,
  GET_ADMIN_REVENUE_METRICS_USE_CASE,
} from './application/interfaces/admin-dashboard.use-cases.interface';
import { GetAdminDashboardOverviewUseCase } from './application/use-cases/get-admin-dashboard-overview.use-case';
import { GetAdminRevenueMetricsUseCase } from './application/use-cases/get-admin-revenue-metrics.use-case';
import { AdminDashboardController } from './presentation/controllers/admin-dashboard.controller';

@Module({
  imports: [
    AdminModule,
    UserModule,
    BillingModule,
    ScenePartnerModule,
    SupportModule,
    ReportsModule,
    LumenModule,
    ConnectionsModule,
    ChatModule,
    CastingDirectorModule,
    SystemSettingsModule,
  ],
  controllers: [AdminDashboardController],
  providers: [
    { provide: GET_ADMIN_DASHBOARD_OVERVIEW_USE_CASE, useClass: GetAdminDashboardOverviewUseCase },
    { provide: GET_ADMIN_REVENUE_METRICS_USE_CASE, useClass: GetAdminRevenueMetricsUseCase },
  ],
})
export class AdminDashboardModule {}
