import { Inject, Injectable } from '@nestjs/common';
import { IGetAdminUserDetailsUseCase } from '../interfaces/get-admin-user-details.use-case.interface';
import {
  FacadeUserDetailDto,
  IUserManagementFacade,
  USER_MANAGEMENT_FACADE,
} from '../../../users/application/interfaces/user-management-facade.interface';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { ADMIN_ERROR_MESSAGES } from '../../domain/constants/admin-error-messages.constant';

@Injectable()
export class GetAdminUserDetailsUseCase implements IGetAdminUserDetailsUseCase {
  constructor(@Inject(USER_MANAGEMENT_FACADE) private readonly _userFacade: IUserManagementFacade) {}

  async execute(userId: string): Promise<FacadeUserDetailDto> {
    const user = await this._userFacade.getUserDetailById(userId);
    if (!user) {
      throw new DomainException(ErrorCode.USER_NOT_FOUND, ADMIN_ERROR_MESSAGES.USER_NOT_FOUND);
    }
    return user;
  }
}
