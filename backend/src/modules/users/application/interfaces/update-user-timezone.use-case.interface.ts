import { UpdateTimezoneDto } from '../dtos/update-timezone.dto';

export const UPDATE_USER_TIMEZONE_USE_CASE = Symbol('UPDATE_USER_TIMEZONE_USE_CASE');

export interface UpdateUserTimezoneResult {
  timezone: string;
}

export interface IUpdateUserTimezoneUseCase {
  execute(userId: string, dto: UpdateTimezoneDto): Promise<UpdateUserTimezoneResult>;
}
