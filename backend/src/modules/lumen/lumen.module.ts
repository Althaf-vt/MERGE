import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EnvConfig } from '../../shared/infrastructure/config/env.config';
import { AdminModule } from '../admin/admin.module';
import { BillingModule } from '../billing/billing.module';
import { ConnectionsModule } from '../connections/connections.module';
import { DiscoveryModule } from '../discovery/discovery.module';
import { SystemSettingsModule } from '../system-settings/system-settings.module';
import { UserModule } from '../users/users.module';
import { LUMEN_AI_SERVICE } from './application/interfaces/lumen-ai-service.interface';
import {
  GET_ADMIN_LUMEN_ACTIVITY_USE_CASE,
  GET_ADMIN_LUMEN_ANALYTICS_USE_CASE,
  GET_ADMIN_LUMEN_RECOMMENDATIONS_USE_CASE,
  TRIGGER_ADMIN_LUMEN_FOR_USER_USE_CASE,
} from './application/interfaces/lumen-admin.use-cases.interface';
import { GET_LUMEN_DASHBOARD_METRICS_USE_CASE } from './application/interfaces/get-lumen-dashboard-metrics.use-case.interface';
import { GetLumenDashboardMetricsUseCase } from './application/use-cases/get-lumen-dashboard-metrics.use-case';
import { LUMEN_METRICS_FACADE } from './application/interfaces/lumen-metrics-facade.interface';
import { LumenMetricsFacade } from './application/services/lumen-metrics.facade';
import { LUMEN_QUEUE_BRIDGE } from './application/interfaces/lumen-queue-bridge.interface';
import {
  GENERATE_LUMEN_RECOMMENDATION_USE_CASE,
  RECONCILE_USER_DAILY_SCHEDULE_USE_CASE,
  RUN_LUMEN_HOURLY_DISPATCHER_USE_CASE,
  RUN_LUMEN_HOURLY_PLANNER_USE_CASE,
  SWEEP_EXPIRED_LUMEN_RECOMMENDATIONS_USE_CASE,
} from './application/interfaces/lumen-scheduler.use-cases.interface';
import {
  APPROVE_LUMEN_RECOMMENDATION_USE_CASE,
  DISCARD_LUMEN_RECOMMENDATION_USE_CASE,
  GET_USER_LUMEN_DETAIL_USE_CASE,
  GET_USER_LUMEN_FEED_USE_CASE,
  TOGGLE_USER_LUMEN_USE_CASE,
} from './application/interfaces/lumen-user.use-cases.interface';
import { LumenPrereqEventsListener } from './application/listeners/lumen-prereq-events.listener';
import {
  ApproveLumenRecommendationUseCase,
  DiscardLumenRecommendationUseCase,
} from './application/use-cases/act-on-lumen-recommendation.use-cases';
import {
  GetAdminLumenActivityUseCase,
  GetAdminLumenAnalyticsUseCase,
  GetAdminLumenRecommendationsUseCase,
  TriggerAdminLumenForUserUseCase,
} from './application/use-cases/admin-lumen-management.use-cases';
import { GenerateLumenRecommendationUseCase } from './application/use-cases/generate-lumen-recommendation.use-case';
import {
  GetUserLumenDetailUseCase,
  GetUserLumenFeedUseCase,
} from './application/use-cases/get-user-lumen-recommendations.use-cases';
import { ReconcileUserDailyScheduleUseCase } from './application/use-cases/reconcile-user-daily-schedule.use-case';
import { RunLumenHourlyDispatcherUseCase } from './application/use-cases/run-lumen-hourly-dispatcher.use-case';
import { RunLumenHourlyPlannerUseCase } from './application/use-cases/run-lumen-hourly-planner.use-case';
import { SweepExpiredLumenRecommendationsUseCase } from './application/use-cases/sweep-expired-lumen-recommendations.use-case';
import { ToggleUserLumenUseCase } from './application/use-cases/toggle-user-lumen.use-case';
import { LUMEN_ACTIVITY_LOG_REPOSITORY } from './domain/interfaces/lumen-activity-log-repository.interface';
import { LUMEN_RECOMMENDATION_REPOSITORY } from './domain/interfaces/lumen-recommendation-repository.interface';
import { OpenRouterLumenAiService } from './infrastructure/ai/openrouter-lumen-ai.service';
import {
  LumenActivityLogSchema,
  LumenActivityLogSchemaClass,
} from './infrastructure/persistence/lumen-activity-log.schema';
import {
  LumenRecommendationSchema,
  LumenRecommendationSchemaClass,
} from './infrastructure/persistence/lumen-recommendation.schema';
import { MongoLumenActivityLogRepository } from './infrastructure/persistence/mongo-lumen-activity-log.repository';
import { MongoLumenRecommendationRepository } from './infrastructure/persistence/mongo-lumen-recommendation.repository';
import { BullMqLumenQueueBridge } from './infrastructure/queue/bullmq-lumen-queue.bridge';
import { LUMEN_QUEUE_CONFIG } from './infrastructure/queue/lumen-queue.constants';
import { LumenSchedulerProcessor } from './infrastructure/queue/lumen-scheduler.processor';
import { AdminLumenController } from './presentation/controllers/admin-lumen.controller';
import { LumenController } from './presentation/controllers/lumen.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: LumenRecommendationSchemaClass.name, schema: LumenRecommendationSchema },
      { name: LumenActivityLogSchemaClass.name, schema: LumenActivityLogSchema },
    ]),
    BullModule.registerQueueAsync({
      name: LUMEN_QUEUE_CONFIG.QUEUE_NAME,
      useFactory: () => ({
        connection: { url: EnvConfig.redis.uri },
        defaultJobOptions: {
          attempts: LUMEN_QUEUE_CONFIG.JOB_ATTEMPTS,
          backoff: {
            type: LUMEN_QUEUE_CONFIG.BACKOFF_TYPE,
            delay: LUMEN_QUEUE_CONFIG.JOB_BACKOFF_DELAY_MS,
          },
          removeOnComplete: true,
          removeOnFail: LUMEN_QUEUE_CONFIG.REMOVE_ON_FAIL_COUNT,
        },
      }),
    }),
    UserModule,
    AdminModule,
    DiscoveryModule,
    ConnectionsModule,
    BillingModule,
    SystemSettingsModule,
  ],
  controllers: [LumenController, AdminLumenController],
  providers: [
    { provide: LUMEN_RECOMMENDATION_REPOSITORY, useClass: MongoLumenRecommendationRepository },
    { provide: LUMEN_ACTIVITY_LOG_REPOSITORY, useClass: MongoLumenActivityLogRepository },
    { provide: LUMEN_AI_SERVICE, useClass: OpenRouterLumenAiService },
    { provide: RECONCILE_USER_DAILY_SCHEDULE_USE_CASE, useClass: ReconcileUserDailyScheduleUseCase },
    { provide: GENERATE_LUMEN_RECOMMENDATION_USE_CASE, useClass: GenerateLumenRecommendationUseCase },
    { provide: SWEEP_EXPIRED_LUMEN_RECOMMENDATIONS_USE_CASE, useClass: SweepExpiredLumenRecommendationsUseCase },
    { provide: RUN_LUMEN_HOURLY_PLANNER_USE_CASE, useClass: RunLumenHourlyPlannerUseCase },
    { provide: RUN_LUMEN_HOURLY_DISPATCHER_USE_CASE, useClass: RunLumenHourlyDispatcherUseCase },
    { provide: TOGGLE_USER_LUMEN_USE_CASE, useClass: ToggleUserLumenUseCase },
    { provide: GET_USER_LUMEN_FEED_USE_CASE, useClass: GetUserLumenFeedUseCase },
    { provide: GET_USER_LUMEN_DETAIL_USE_CASE, useClass: GetUserLumenDetailUseCase },
    { provide: APPROVE_LUMEN_RECOMMENDATION_USE_CASE, useClass: ApproveLumenRecommendationUseCase },
    { provide: DISCARD_LUMEN_RECOMMENDATION_USE_CASE, useClass: DiscardLumenRecommendationUseCase },
    { provide: GET_ADMIN_LUMEN_RECOMMENDATIONS_USE_CASE, useClass: GetAdminLumenRecommendationsUseCase },
    { provide: GET_ADMIN_LUMEN_ACTIVITY_USE_CASE, useClass: GetAdminLumenActivityUseCase },
    { provide: GET_ADMIN_LUMEN_ANALYTICS_USE_CASE, useClass: GetAdminLumenAnalyticsUseCase },
    { provide: TRIGGER_ADMIN_LUMEN_FOR_USER_USE_CASE, useClass: TriggerAdminLumenForUserUseCase },
    { provide: GET_LUMEN_DASHBOARD_METRICS_USE_CASE, useClass: GetLumenDashboardMetricsUseCase },
    { provide: LUMEN_METRICS_FACADE, useClass: LumenMetricsFacade },
    { provide: LUMEN_QUEUE_BRIDGE, useClass: BullMqLumenQueueBridge },
    LumenPrereqEventsListener,
    LumenSchedulerProcessor,
  ],
  exports: [LUMEN_METRICS_FACADE],
})
export class LumenModule {}
