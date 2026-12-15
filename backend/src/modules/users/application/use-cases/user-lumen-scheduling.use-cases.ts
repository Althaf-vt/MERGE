import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { USER_ERROR_MESSAGES } from '../../domain/constants/user-error-messages.constant';
import { IUserRepository, USER_REPOSITORY } from '../../domain/interfaces/user-repository.interface';
import { UpdateUserLumenScheduleInput, UserLumenScheduleDto } from '../interfaces/user-lumen-facade.interface';
import {
  IClaimUserLumenMatchSlotUseCase,
  IFindEligibleLumenUsersUseCase,
  IFindUsersScheduledForLumenHourUseCase,
  IGetUserLumenScheduleUseCase,
  IIncrementUserLumenGeneratedTodayUseCase,
  ISetUserLumenEnabledUseCase,
  IUpdateUserLumenScheduleUseCase,
} from '../interfaces/user-lumen.use-cases.interface';
import { UserLumenFacadeMapper } from '../mappers/user-lumen-facade.mapper';

@Injectable()
export class GetUserLumenScheduleUseCase implements IGetUserLumenScheduleUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository) {}

  async execute(userId: string): Promise<UserLumenScheduleDto | null> {
    const user = await this._userRepository.findById(userId);
    if (!user) return null;
    return UserLumenFacadeMapper.toScheduleDto(user);
  }
}

@Injectable()
export class FindEligibleLumenUsersUseCase implements IFindEligibleLumenUsersUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository) {}

  async execute(activeSince: Date): Promise<UserLumenScheduleDto[]> {
    const users = await this._userRepository.findEligibleLumenUsers(activeSince);
    return UserLumenFacadeMapper.toScheduleDtoList(users);
  }
}

@Injectable()
export class FindUsersScheduledForLumenHourUseCase implements IFindUsersScheduledForLumenHourUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository) {}

  async execute(utcHour: number, activeSince: Date): Promise<string[]> {
    return this._userRepository.findUserIdsScheduledForLumenHour(utcHour, activeSince);
  }
}

@Injectable()
export class UpdateUserLumenScheduleUseCase implements IUpdateUserLumenScheduleUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository) {}

  async execute(input: UpdateUserLumenScheduleInput): Promise<void> {
    await this._userRepository.updateLumenSchedule(
      input.userId,
      input.dailyMatchHours,
      input.resetLocalDate,
      input.resetDailyCounter,
    );
  }
}

@Injectable()
export class ClaimUserLumenMatchSlotUseCase implements IClaimUserLumenMatchSlotUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository) {}

  async execute(userId: string, utcHour: number, maxDailyQuota: number): Promise<boolean> {
    return this._userRepository.claimLumenMatchSlot(userId, utcHour, maxDailyQuota);
  }
}

@Injectable()
export class IncrementUserLumenGeneratedTodayUseCase implements IIncrementUserLumenGeneratedTodayUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository) {}

  async execute(userId: string, maxDailyQuota: number): Promise<boolean> {
    return this._userRepository.incrementLumenGeneratedToday(userId, maxDailyQuota);
  }
}

@Injectable()
export class SetUserLumenEnabledUseCase implements ISetUserLumenEnabledUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly _userRepository: IUserRepository) {}

  async execute(userId: string, enabled: boolean): Promise<UserLumenScheduleDto> {
    const user = await this._userRepository.findById(userId);
    if (!user) {
      throw new DomainException(ErrorCode.USER_NOT_FOUND, USER_ERROR_MESSAGES.USER_NOT_FOUND);
    }

    user.toggleLumen(enabled);
    await this._userRepository.update(user);
    return UserLumenFacadeMapper.toScheduleDto(user);
  }
}
