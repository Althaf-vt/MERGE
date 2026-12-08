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
