export const CHECK_USERS_MATCHED_USE_CASE = 'CHECK_USERS_MATCHED_USE_CASE';

export interface ICheckUsersMatchedUseCase {
  execute(userAId: string, userBId: string): Promise<boolean>;
}
