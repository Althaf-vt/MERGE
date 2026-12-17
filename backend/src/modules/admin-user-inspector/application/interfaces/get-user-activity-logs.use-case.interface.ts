import { UserActivityCategory } from '../../domain/enums/user-activity.enums';
import { UserActivityResponseDto } from '../dtos/user-activity-log.dto';

export interface GetUserActivityLogsInput {
  userId: string;
  page: number;
  limit: number;
  category: UserActivityCategory;
  actorRole: string;
  actorPermissions: readonly string[];
}

export const GET_USER_ACTIVITY_LOGS_USE_CASE = Symbol('GET_USER_ACTIVITY_LOGS_USE_CASE');

export interface IGetUserActivityLogsUseCase {
  execute(input: GetUserActivityLogsInput): Promise<UserActivityResponseDto>;
}
