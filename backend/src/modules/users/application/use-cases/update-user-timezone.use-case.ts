import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { USER_ERROR_MESSAGES } from '../../domain/constants/user-error-messages.constant';
import { IUserRepository, USER_REPOSITORY } from '../../domain/interfaces/user-repository.interface';
import { UpdateTimezoneDto } from '../dtos/update-timezone.dto';
import {
  IUpdateUserTimezoneUseCase,
  UpdateUserTimezoneResult,
} from '../interfaces/update-user-timezone.use-case.interface';
import { UserResponseMapper } from '../mappers/user-response.mapper';

@Injectable()
export class UpdateUserTimezoneUseCase implements IUpdateUserTimezoneUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository) {}

  async execute(userId: string, dto: UpdateTimezoneDto): Promise<UpdateUserTimezoneResult> {
    const user = await this._userRepository.findById(userId);
    if (!user) {
      throw new DomainException(ErrorCode.USER_NOT_FOUND, USER_ERROR_MESSAGES.USER_NOT_FOUND);
    }

    user.updateTimezone(dto.timezone);
    await this._userRepository.update(user);

    return UserResponseMapper.toTimezoneResult(user);
  }
}
