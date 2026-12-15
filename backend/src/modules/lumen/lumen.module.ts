import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EnvConfig } from '../../shared/infrastructure/config/env.config';
import { BillingModule } from '../billing/billing.module';
import { ConnectionsModule } from '../connections/connections.module';
import { DiscoveryModule } from '../discovery/discovery.module';
import { SystemSettingsModule } from '../system-settings/system-settings.module';
import { UserModule } from '../users/users.module';
import { LUMEN_AI_SERVICE } from './application/interfaces/lumen-ai-service.interface';
import { LUMEN_QUEUE_BRIDGE } from './application/interfaces/lumen-queue-bridge.interface';
import {
  GENERATE_LUMEN_RECOMMENDATION_USE_CASE,
  RECONCILE_USER_DAILY_SCHEDULE_USE_CASE,
  RUN_LUMEN_HOURLY_DISPATCHER_USE_CASE,
  RUN_LUMEN_HOURLY_PLANNER_USE_CASE,
  SWEEP_EXPIRED_LUMEN_RECOMMENDATIONS_USE_CASE,
} from './application/interfaces/lumen-scheduler.use-cases.interface';
import { LumenPrereqEventsListener } from './application/listeners/lumen-prereq-events.listener';
import { GenerateLumenRecommendationUseCase } from './application/use-cases/generate-lumen-recommendation.use-case';
import { ReconcileUserDailyScheduleUseCase } from './application/use-cases/reconcile-user-daily-schedule.use-case';
import { RunLumenHourlyDispatcherUseCase } from './application/use-cases/run-lumen-hourly-dispatcher.use-case';
import { RunLumenHourlyPlannerUseCase } from './application/use-cases/run-lumen-hourly-planner.use-case';
import { SweepExpiredLumenRecommendationsUseCase } from './application/use-cases/sweep-expired-lumen-recommendations.use-case';
import { LUMEN_ACTIVITY_LOG_REPOSITORY } from './domain/interfaces/lumen-activity-log-repository.interface';
import { LUMEN_RECOMMENDATION_REPOSITORY } from './domain/interfaces/lumen-recommendation-repository.interface';
import { GeminiLumenAiService } from './infrastructure/ai/gemini-lumen-ai.service';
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
    DiscoveryModule,
    ConnectionsModule,
    BillingModule,
    SystemSettingsModule,
  ],
  providers: [
    { provide: LUMEN_RECOMMENDATION_REPOSITORY, useClass: MongoLumenRecommendationRepository },
    { provide: LUMEN_ACTIVITY_LOG_REPOSITORY, useClass: MongoLumenActivityLogRepository },
    { provide: LUMEN_AI_SERVICE, useClass: GeminiLumenAiService },
    { provide: RECONCILE_USER_DAILY_SCHEDULE_USE_CASE, useClass: ReconcileUserDailyScheduleUseCase },
    { provide: GENERATE_LUMEN_RECOMMENDATION_USE_CASE, useClass: GenerateLumenRecommendationUseCase },
    { provide: SWEEP_EXPIRED_LUMEN_RECOMMENDATIONS_USE_CASE, useClass: SweepExpiredLumenRecommendationsUseCase },
    { provide: RUN_LUMEN_HOURLY_PLANNER_USE_CASE, useClass: RunLumenHourlyPlannerUseCase },
    { provide: RUN_LUMEN_HOURLY_DISPATCHER_USE_CASE, useClass: RunLumenHourlyDispatcherUseCase },
    { provide: LUMEN_QUEUE_BRIDGE, useClass: BullMqLumenQueueBridge },
    LumenPrereqEventsListener,
    LumenSchedulerProcessor,
  ],
  exports: [],
})
export class LumenModule {}
