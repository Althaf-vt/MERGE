export const CONNECTIONS_FACADE = 'CONNECTIONS_FACADE';

export interface IConnectionsFacade {
  getInteractedUserIds(userId: string): Promise<string[]>;

  // Checks whether two users currently share an ACCEPTED connection.
  areUsersMatched(userAId: string, userBId: string): Promise<boolean>;
}
