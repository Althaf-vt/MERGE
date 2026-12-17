import { FacadeUserDetailDto } from './user-management-facade.interface';

export const GET_ADMIN_USER_DETAIL_BY_ID_USE_CASE = Symbol('GET_ADMIN_USER_DETAIL_BY_ID_USE_CASE');

export interface IGetAdminUserDetailByIdUseCase {
  execute(userId: string): Promise<FacadeUserDetailDto | null>;
}
