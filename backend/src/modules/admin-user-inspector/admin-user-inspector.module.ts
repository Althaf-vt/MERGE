import { Module } from '@nestjs/common';
import { AdminModule } from '../admin/admin.module';
import { BillingModule } from '../billing/billing.module';
import { ReportsModule } from '../reports/reports.module';
import { SupportModule } from '../support/support.module';
import { UserModule } from '../users/users.module';
import { GET_USER_ACTIVITY_LOGS_USE_CASE } from './application/interfaces/get-user-activity-logs.use-case.interface';
import { GetUserActivityLogsUseCase } from './application/use-cases/get-user-activity-logs.use-case';
import { AdminUserActivityController } from './presentation/controllers/admin-user-activity.controller';

@Module({
  imports: [AdminModule, UserModule, BillingModule, ReportsModule, SupportModule],
  controllers: [AdminUserActivityController],
  providers: [
    {
      provide: GET_USER_ACTIVITY_LOGS_USE_CASE,
      useClass: GetUserActivityLogsUseCase,
    },
  ],
})
export class AdminUserInspectorModule {}
