import { Inject, Injectable } from '@nestjs/common';
import {
  FacadeConnectionsDashboardMetricsDto,
  FacadeConnectionsDateRangeDto,
  IConnectionsFacade,
  LumenConnectionRequestResultDto,
} from '../interfaces/connections-facade.interface';
import {
  GET_CONNECTIONS_DASHBOARD_METRICS_USE_CASE,
  IGetConnectionsDashboardMetricsUseCase,
} from '../interfaces/get-connections-dashboard-metrics.use-case.interface';
import {
  CHECK_USERS_MATCHED_USE_CASE,
  ICheckUsersMatchedUseCase,
} from '../interfaces/check-users-matched.use-case.interface';
import {
  DECLINE_PENDING_CONNECTION_USE_CASE,
  ENSURE_ACCEPTED_CONNECTION_USE_CASE,
  IDeclinePendingConnectionUseCase,
  IEnsureAcceptedConnectionUseCase,
} from '../interfaces/message-request-connection.use-cases.interface';
import {
  GET_INTERACTED_USER_IDS_USE_CASE,
  IGetInteractedUserIdsUseCase,
} from '../interfaces/get-interacted-user-ids.use-case.interface';
import {
  ISendLumenConnectionRequestUseCase,
  SEND_LUMEN_CONNECTION_REQUEST_USE_CASE,
} from '../interfaces/send-lumen-connection-request.use-case.interface';

@Injectable()
export class ConnectionsFacade implements IConnectionsFacade {
  constructor(
    @Inject(GET_INTERACTED_USER_IDS_USE_CASE)
    private readonly _getInteractedUserIdsUseCase: IGetInteractedUserIdsUseCase,
    @Inject(CHECK_USERS_MATCHED_USE_CASE)
    private readonly _checkUsersMatchedUseCase: ICheckUsersMatchedUseCase,
    @Inject(ENSURE_ACCEPTED_CONNECTION_USE_CASE)
    private readonly _ensureAcceptedConnectionUseCase: IEnsureAcceptedConnectionUseCase,
    @Inject(DECLINE_PENDING_CONNECTION_USE_CASE)
    private readonly _declinePendingConnectionUseCase: IDeclinePendingConnectionUseCase,
    @Inject(SEND_LUMEN_CONNECTION_REQUEST_USE_CASE)
    private readonly _sendLumenConnectionRequestUseCase: ISendLumenConnectionRequestUseCase,
    @Inject(GET_CONNECTIONS_DASHBOARD_METRICS_USE_CASE)
    private readonly _getConnectionsDashboardMetricsUseCase: IGetConnectionsDashboardMetricsUseCase,
  ) {}

  async getInteractedUserIds(userId: string): Promise<string[]> {
    return this._getInteractedUserIdsUseCase.execute(userId);
  }

  async areUsersMatched(userAId: string, userBId: string): Promise<boolean> {
    return this._checkUsersMatchedUseCase.execute(userAId, userBId);
  }

  async ensureAcceptedConnection(requesterId: string, recipientId: string): Promise<void> {
    return this._ensureAcceptedConnectionUseCase.execute(requesterId, recipientId);
  }

  async declinePendingConnection(userAId: string, userBId: string): Promise<void> {
    return this._declinePendingConnectionUseCase.execute(userAId, userBId);
  }

  async sendLumenConnectionRequest(
    senderId: string,
    recipientId: string,
    introMessage?: string,
  ): Promise<LumenConnectionRequestResultDto> {
    return this._sendLumenConnectionRequestUseCase.execute(senderId, recipientId, introMessage);
  }

  async getDashboardMetrics(range?: FacadeConnectionsDateRangeDto): Promise<FacadeConnectionsDashboardMetricsDto> {
    return this._getConnectionsDashboardMetricsUseCase.execute(range);
  }
}
