export const ENSURE_ACCEPTED_CONNECTION_USE_CASE = 'ENSURE_ACCEPTED_CONNECTION_USE_CASE';
export const DECLINE_PENDING_CONNECTION_USE_CASE = 'DECLINE_PENDING_CONNECTION_USE_CASE';

export interface IEnsureAcceptedConnectionUseCase {
  execute(requesterId: string, recipientId: string): Promise<void>;
}

export interface IDeclinePendingConnectionUseCase {
  execute(userAId: string, userBId: string): Promise<void>;
}
