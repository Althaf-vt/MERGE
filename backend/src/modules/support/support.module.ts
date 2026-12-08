import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { SUPPORT_MESSAGE_REPOSITORY } from './domain/interfaces/support-message-repository.interface';
import { SUPPORT_TICKET_ACTIVITY_REPOSITORY } from './domain/interfaces/support-ticket-activity-repository.interface';
import { SUPPORT_TICKET_REPOSITORY } from './domain/interfaces/support-ticket-repository.interface';
import { SUPPORT_TRANSACTION_RUNNER } from './domain/interfaces/support-transaction.interface';
import {
  SUPPORT_AGENT_WORKLOAD_REPOSITORY,
  SUPPORT_ROTATION_POOL_REPOSITORY,
} from './domain/interfaces/support-workload-pool-repository.interface';
import { MongoSupportAgentWorkloadRepository } from './infrastructure/persistence/repositories/mongo-support-agent-workload.repository';
import { MongoSupportMessageRepository } from './infrastructure/persistence/repositories/mongo-support-message.repository';
import { MongoSupportRotationPoolRepository } from './infrastructure/persistence/repositories/mongo-support-rotation-pool.repository';
import { MongoSupportTicketActivityRepository } from './infrastructure/persistence/repositories/mongo-support-ticket-activity.repository';
import { MongoSupportTicketRepository } from './infrastructure/persistence/repositories/mongo-support-ticket.repository';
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
import { MongoSupportTransactionRunner } from './infrastructure/persistence/services/mongo-support-transaction.runner';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SupportTicketSchemaClass.name, schema: SupportTicketSchema },
      { name: SupportMessageSchemaClass.name, schema: SupportMessageSchema },
      { name: SupportAgentWorkloadSchemaClass.name, schema: SupportAgentWorkloadSchema },
      { name: SupportRotationPoolSchemaClass.name, schema: SupportRotationPoolSchema },
      { name: SupportTicketActivitySchemaClass.name, schema: SupportTicketActivitySchema },
    ]),
  ],
  providers: [
    { provide: SUPPORT_TRANSACTION_RUNNER, useClass: MongoSupportTransactionRunner },
    { provide: SUPPORT_TICKET_REPOSITORY, useClass: MongoSupportTicketRepository },
    { provide: SUPPORT_MESSAGE_REPOSITORY, useClass: MongoSupportMessageRepository },
    { provide: SUPPORT_AGENT_WORKLOAD_REPOSITORY, useClass: MongoSupportAgentWorkloadRepository },
    { provide: SUPPORT_ROTATION_POOL_REPOSITORY, useClass: MongoSupportRotationPoolRepository },
    { provide: SUPPORT_TICKET_ACTIVITY_REPOSITORY, useClass: MongoSupportTicketActivityRepository },
  ],
  exports: [
    SUPPORT_TRANSACTION_RUNNER,
    SUPPORT_TICKET_REPOSITORY,
    SUPPORT_MESSAGE_REPOSITORY,
    SUPPORT_AGENT_WORKLOAD_REPOSITORY,
    SUPPORT_ROTATION_POOL_REPOSITORY,
    SUPPORT_TICKET_ACTIVITY_REPOSITORY,
  ],
})
export class SupportModule {}
