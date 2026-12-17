import { Inject, Injectable } from '@nestjs/common';
import { IUserRepository, USER_REPOSITORY } from '../../domain/interfaces/user-repository.interface';
import { IGetAdminUserDetailByIdUseCase } from '../interfaces/get-admin-user-detail-by-id.use-case.interface';
import { FacadeUserDetailDto } from '../interfaces/user-management-facade.interface';
import { UserFacadeMapper } from '../mappers/user-facade.mapper';

@Injectable()
export class GetAdminUserDetailByIdUseCase implements IGetAdminUserDetailByIdUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository) {}

  async execute(userId: string): Promise<FacadeUserDetailDto | null> {
    const user = await this._userRepository.findById(userId);
    if (!user) return null;
    return UserFacadeMapper.toDetailDto(user);
  }
}
