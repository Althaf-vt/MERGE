export const CONNECTIONS_FACADE = 'CONNECTIONS_FACADE';

export interface FacadeConnectionsDateRangeDto {
  readonly startDate: Date;
  readonly endDate: Date;
}

export interface FacadeConnectionsDashboardMetricsDto {
  readonly totalMatches: number;
  readonly pendingRequests: number;
  readonly priorityIntrosSent: number;
  readonly acceptedInRange: number;
  readonly declinedInRange: number;
}

export interface LumenConnectionRequestResultDto {
  isMatch: boolean;
  connectionId: string;
}

export interface IConnectionsFacade {
  getInteractedUserIds(userId: string): Promise<string[]>;

  // Checks whether two users currently share an ACCEPTED connection.
  areUsersMatched(userAId: string, userBId: string): Promise<boolean>;

  // Establishes or accepts a connection when a message request is accepted.
  ensureAcceptedConnection(requesterId: string, recipientId: string): Promise<void>;

  // Declines any pending connection when a message request is declined.
  declinePendingConnection(userAId: string, userBId: string): Promise<void>;

  // Sends a Lumen-approved connection request or auto-accepts an existing reverse pending request.
  sendLumenConnectionRequest(
    senderId: string,
    recipientId: string,
    introMessage?: string,
  ): Promise<LumenConnectionRequestResultDto>;

  getDashboardMetrics(range?: FacadeConnectionsDateRangeDto): Promise<FacadeConnectionsDashboardMetricsDto>;
}
