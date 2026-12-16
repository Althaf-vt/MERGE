import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UserModule } from '../users/users.module';
import { BillingModule } from '../billing/billing.module';
import { SystemSettingsModule } from '../system-settings/system-settings.module';
import { BILLING_PRIORITY_CREDIT_FACADE } from '../billing/application/interfaces/billing-facades.interface';
import { CONNECTION_REPOSITORY } from './domain/interfaces/connection-repository.interface';
import { PRIVATE_LIST_REPOSITORY } from './domain/interfaces/private-list-repository.interface';
import { PRIORITY_INTRO_REPOSITORY } from './domain/interfaces/priority-intro-repository.interface';
import { ConnectionsController } from './presentation/controllers/connections.controller';
import { PrivateListsController } from './presentation/controllers/private-lists.controller';
import { PriorityIntrosController } from './presentation/controllers/priority-intros.controller';
import { BILLING_FACADE } from './application/interfaces/billing-facade.interface';
import { CONNECTIONS_FACADE } from './application/interfaces/connections-facade.interface';
import { CONNECTIONS_METRICS_FACADE } from './application/interfaces/connections-metrics-facade.interface';
import { ConnectionsFacade } from './application/services/connections.facade';
import { ConnectionsMetricsFacade } from './application/services/connections-metrics.facade';
import { SendConnectionRequestUseCase } from './application/use-cases/send-connection-request.use-case';
import { SendPriorityIntroUseCase } from './application/use-cases/send-priority-intro.use-case';
import { AcceptConnectionUseCase } from './application/use-cases/accept-connection.use-case';
import { DeclineConnectionUseCase } from './application/use-cases/decline-connection.use-case';
import { CancelConnectionUseCase } from './application/use-cases/cancel-connection.use-case';
import { RevokeMatchUseCase } from './application/use-cases/revoke-match.use-case';
import { AddToPrivateListUseCase } from './application/use-cases/add-to-private-list.use-case';
import { RemoveFromPrivateListUseCase } from './application/use-cases/remove-from-private-list.use-case';
import {
  ACCEPT_CONNECTION_USE_CASE,
  CANCEL_CONNECTION_USE_CASE,
  DECLINE_CONNECTION_USE_CASE,
  GET_CONNECTIONS_USE_CASE,
  REVOKE_MATCH_USE_CASE,
  SEND_CONNECTION_REQUEST_USE_CASE,
} from './application/interfaces/connection.use-cases.interface';
import { SEND_PRIORITY_INTRO_USE_CASE } from './application/interfaces/priority-intro.use-cases.interface';
import {
  ADD_TO_PRIVATE_LIST_USE_CASE,
  GET_PRIVATE_LIST_USE_CASE,
  REMOVE_FROM_PRIVATE_LIST_USE_CASE,
} from './application/interfaces/private-list.use-cases.interface';
import { ConnectionSchema, ConnectionSchemaClass } from './infrastructure/persistence/connection.schema';
import { ConnectionRepository } from './infrastructure/persistence/mongo-connection.repository';
import { PrivateListSchema, PrivateListSchemaClass } from './infrastructure/persistence/private-list.schema';
import { PrivateListRepository } from './infrastructure/persistence/mongo-private-list.repository';
import { PriorityIntroSchema, PriorityIntroSchemaClass } from './infrastructure/persistence/priority-intro.schema';
import { PriorityIntroRepository } from './infrastructure/persistence/mongo-priority-intro.repository';
import { GetPrivateListUseCase } from './application/use-cases/get-private-list.use-case';
import { GetConnectionsUseCase } from './application/use-cases/get-connections.use-case';
import { ConnectionAcceptedListener } from './application/listeners/connection-accepted.listener';
import { GET_INTERACTED_USER_IDS_USE_CASE } from './application/interfaces/get-interacted-user-ids.use-case.interface';
import { GetInteractedUserIdsUseCase } from './application/use-cases/get-interacted-user-ids.use-case';
import { CHECK_USERS_MATCHED_USE_CASE } from './application/interfaces/check-users-matched.use-case.interface';
import { CheckUsersMatchedUseCase } from './application/use-cases/check-users-matched.use-case';
import {
  DECLINE_PENDING_CONNECTION_USE_CASE,
  ENSURE_ACCEPTED_CONNECTION_USE_CASE,
} from './application/interfaces/message-request-connection.use-cases.interface';
import { EnsureAcceptedConnectionUseCase } from './application/use-cases/ensure-accepted-connection.use-case';
import { DeclinePendingConnectionUseCase } from './application/use-cases/decline-pending-connection.use-case';
import { SEND_LUMEN_CONNECTION_REQUEST_USE_CASE } from './application/interfaces/send-lumen-connection-request.use-case.interface';
import { SendLumenConnectionRequestUseCase } from './application/use-cases/send-lumen-connection-request.use-case';
import { GET_CONNECTIONS_DASHBOARD_METRICS_USE_CASE } from './application/interfaces/get-connections-dashboard-metrics.use-case.interface';
import { GetConnectionsDashboardMetricsUseCase } from './application/use-cases/get-connections-dashboard-metrics.use-case';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ConnectionSchemaClass.name, schema: ConnectionSchema },
      { name: PrivateListSchemaClass.name, schema: PrivateListSchema },
      { name: PriorityIntroSchemaClass.name, schema: PriorityIntroSchema },
    ]),
    UserModule,
    BillingModule,
    SystemSettingsModule,
  ],
  controllers: [ConnectionsController, PrivateListsController, PriorityIntrosController],
  providers: [
    { provide: CONNECTION_REPOSITORY, useClass: ConnectionRepository },
    { provide: PRIVATE_LIST_REPOSITORY, useClass: PrivateListRepository },
    { provide: PRIORITY_INTRO_REPOSITORY, useClass: PriorityIntroRepository },
    { provide: BILLING_FACADE, useExisting: BILLING_PRIORITY_CREDIT_FACADE },

    { provide: GET_INTERACTED_USER_IDS_USE_CASE, useClass: GetInteractedUserIdsUseCase },
    { provide: CHECK_USERS_MATCHED_USE_CASE, useClass: CheckUsersMatchedUseCase },
    { provide: ENSURE_ACCEPTED_CONNECTION_USE_CASE, useClass: EnsureAcceptedConnectionUseCase },
    { provide: DECLINE_PENDING_CONNECTION_USE_CASE, useClass: DeclinePendingConnectionUseCase },
    { provide: SEND_LUMEN_CONNECTION_REQUEST_USE_CASE, useClass: SendLumenConnectionRequestUseCase },
    { provide: GET_CONNECTIONS_DASHBOARD_METRICS_USE_CASE, useClass: GetConnectionsDashboardMetricsUseCase },
    { provide: CONNECTIONS_FACADE, useClass: ConnectionsFacade },
    { provide: CONNECTIONS_METRICS_FACADE, useClass: ConnectionsMetricsFacade },

    { provide: GET_CONNECTIONS_USE_CASE, useClass: GetConnectionsUseCase },
    { provide: SEND_CONNECTION_REQUEST_USE_CASE, useClass: SendConnectionRequestUseCase },
    { provide: SEND_PRIORITY_INTRO_USE_CASE, useClass: SendPriorityIntroUseCase },
    { provide: ACCEPT_CONNECTION_USE_CASE, useClass: AcceptConnectionUseCase },
    { provide: DECLINE_CONNECTION_USE_CASE, useClass: DeclineConnectionUseCase },
    { provide: CANCEL_CONNECTION_USE_CASE, useClass: CancelConnectionUseCase },
    { provide: REVOKE_MATCH_USE_CASE, useClass: RevokeMatchUseCase },

    { provide: GET_PRIVATE_LIST_USE_CASE, useClass: GetPrivateListUseCase },
    { provide: ADD_TO_PRIVATE_LIST_USE_CASE, useClass: AddToPrivateListUseCase },
    { provide: REMOVE_FROM_PRIVATE_LIST_USE_CASE, useClass: RemoveFromPrivateListUseCase },

    ConnectionAcceptedListener,
  ],
  exports: [CONNECTIONS_FACADE, CONNECTIONS_METRICS_FACADE],
})
export class ConnectionsModule {}
