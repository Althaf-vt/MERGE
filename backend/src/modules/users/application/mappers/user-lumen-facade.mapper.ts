import { UserAggregate } from '../../domain/entities/user.entity';
import { UserStatus, VerificationStatus } from '../../domain/enums/user.enums';
import { UserLumenScheduleDto } from '../interfaces/user-lumen-facade.interface';

export class UserLumenFacadeMapper {
  public static toScheduleDto(user: UserAggregate): UserLumenScheduleDto {
    return {
      userId: user.id ?? '',
      lumenEnabled: user.lumenEnabled,
      timezone: user.timezone,
      dailyMatchHours: [...user.dailyMatchHours],
      lumenRecommendationGeneratedToday: user.lumenRecommendationsGeneratedToday,
      lastLumenResetLocalDate: user.lastLumenResetLocalDate,
      castingDirectorCompleted: user.castingDirectorCompleted,
      isKycApproved: user.kycVerification?.verificationStatus === VerificationStatus.APPROVED,
      isAccountActive: user.accountStatus === UserStatus.ACTIVE,
      lastLogin: user.lastLogin ?? null,
    };
  }

  public static toScheduleDtoList(users: UserAggregate[]): UserLumenScheduleDto[] {
    return users.map((user) => UserLumenFacadeMapper.toScheduleDto(user));
  }
}
