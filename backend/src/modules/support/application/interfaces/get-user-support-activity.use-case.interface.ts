import { SupportUserActivityTicketDto } from './support-user-activity-facade.interface';

export const GET_USER_SUPPORT_ACTIVITY_USE_CASE = 'GET_USER_SUPPORT_ACTIVITY_USE_CASE';

export interface IGetUserSupportActivityUseCase {
  execute(userId: string, limit?: number): Promise<SupportUserActivityTicketDto[]>;
}
