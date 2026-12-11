import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EnvConfig } from '../../shared/infrastructure/config/env.config';
import { AdminModule } from '../admin/admin.module';
import { SystemSettingsModule } from '../system-settings/system-settings.module';
import { ASSIGN_SUPPORT_TICKET_MANUALLY_USE_CASE } from './application/interfaces/assign-support-ticket-manually.use-case.interface';
import { ASSIGN_SUPPORT_TICKET_ROUND_ROBIN_USE_CASE } from './application/interfaces/assign-support-ticket-round-robin.use-case.interface';
import { CLASSIFY_SUPPORT_TICKET_USE_CASE } from './application/interfaces/classify-support-ticket.use-case.interface';
import { REPLAY_SUPPORT_ASSIGNMENT_AUDIT_USE_CASE } from './application/interfaces/replay-support-assignment-audit.use-case.interface';
import {
  FALLBACK_TICKET_CLASSIFIER,
  ISupportClassifierConfig,
  PRIMARY_TICKET_CLASSIFIER,
  SUPPORT_CLASSIFIER_CONFIG,
  TICKET_CLASSIFIER_PORT,
} from './application/interfaces/ticket-classifier-port.interface';
import { AssignSupportTicketManuallyUseCase } from './application/use-cases/assign-support-ticket-manually.use-case';
import { AssignSupportTicketRoundRobinUseCase } from './application/use-cases/assign-support-ticket-round-robin.use-case';
import { ClassifySupportTicketUseCase } from './application/use-cases/classify-support-ticket.use-case';
import { ReplaySupportAssignmentAuditUseCase } from './application/use-cases/replay-support-assignment-audit.use-case';
import { SUPPORT_MESSAGE_REPOSITORY } from './domain/interfaces/support-message-repository.interface';
import { SUPPORT_TICKET_ACTIVITY_REPOSITORY } from './domain/interfaces/support-ticket-activity-repository.interface';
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
import { SupportRotationPoolRepository } from './infrastructure/persistence/repositories/support-rotation-pool.repository';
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
  SupportRotationPoolSchema,
  SupportRotationPoolSchemaClass,
} from './infrastructure/persistence/schemas/support-rotation-pool.schema';
import {
  SupportTicketActivitySchema,
  SupportTicketActivitySchemaClass,
} from './infrastructure/persistence/schemas/support-ticket-activity.schema';
import {
  SupportTicketSchema,
  SupportTicketSchemaClass,
} from './infrastructure/persistence/schemas/support-ticket.schema';
import { SupportTransactionRunner } from './infrastructure/persistence/services/support-transaction.runner';

@Module({
  imports: [
    AdminModule,
    SystemSettingsModule,
    MongooseModule.forFeature([
      { name: SupportTicketSchemaClass.name, schema: SupportTicketSchema },
      { name: SupportMessageSchemaClass.name, schema: SupportMessageSchema },
      { name: SupportAgentWorkloadSchemaClass.name, schema: SupportAgentWorkloadSchema },
      { name: SupportRotationPoolSchemaClass.name, schema: SupportRotationPoolSchema },
      { name: SupportTicketActivitySchemaClass.name, schema: SupportTicketActivitySchema },
    ]),
  ],
  providers: [
    { provide: SUPPORT_TRANSACTION_RUNNER, useClass: SupportTransactionRunner },
    { provide: SUPPORT_TICKET_REPOSITORY, useClass: SupportTicketRepository },
    { provide: SUPPORT_MESSAGE_REPOSITORY, useClass: SupportMessageRepository },
    { provide: SUPPORT_AGENT_WORKLOAD_REPOSITORY, useClass: SupportAgentWorkloadRepository },
    { provide: SUPPORT_ROTATION_POOL_REPOSITORY, useClass: SupportRotationPoolRepository },
    { provide: SUPPORT_TICKET_ACTIVITY_REPOSITORY, useClass: SupportTicketActivityRepository },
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
    { provide: ASSIGN_SUPPORT_TICKET_ROUND_ROBIN_USE_CASE, useClass: AssignSupportTicketRoundRobinUseCase },
    { provide: ASSIGN_SUPPORT_TICKET_MANUALLY_USE_CASE, useClass: AssignSupportTicketManuallyUseCase },
    { provide: REPLAY_SUPPORT_ASSIGNMENT_AUDIT_USE_CASE, useClass: ReplaySupportAssignmentAuditUseCase },
  ],
  exports: [
    SUPPORT_TRANSACTION_RUNNER,
    SUPPORT_TICKET_REPOSITORY,
    SUPPORT_MESSAGE_REPOSITORY,
    SUPPORT_AGENT_WORKLOAD_REPOSITORY,
    SUPPORT_ROTATION_POOL_REPOSITORY,
    SUPPORT_TICKET_ACTIVITY_REPOSITORY,
    TICKET_CLASSIFIER_PORT,
    CLASSIFY_SUPPORT_TICKET_USE_CASE,
  ],
})
export class SupportModule {}
