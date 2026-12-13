import { Inject, Injectable } from '@nestjs/common';
import { IConnectionsFacade } from '../interfaces/connections-facade.interface';
import {
  CHECK_USERS_MATCHED_USE_CASE,
  ICheckUsersMatchedUseCase,
} from '../interfaces/check-users-matched.use-case.interface';
import {
  GET_INTERACTED_USER_IDS_USE_CASE,
  IGetInteractedUserIdsUseCase,
} from '../interfaces/get-interacted-user-ids.use-case.interface';

@Injectable()
export class ConnectionsFacade implements IConnectionsFacade {
  constructor(
    @Inject(GET_INTERACTED_USER_IDS_USE_CASE)
    private readonly _getInteractedUserIdsUseCase: IGetInteractedUserIdsUseCase,
    @Inject(CHECK_USERS_MATCHED_USE_CASE)
    private readonly _checkUsersMatchedUseCase: ICheckUsersMatchedUseCase,
  ) {}

  async getInteractedUserIds(userId: string): Promise<string[]> {
    return this._getInteractedUserIdsUseCase.execute(userId);
  }

  async areUsersMatched(userAId: string, userBId: string): Promise<boolean> {
    return this._checkUsersMatchedUseCase.execute(userAId, userBId);
  }
}
