import { UserAggregate } from '../../domain/entities/user.entity';
import {
  FacadeUserDetailDto,
  FacadeUserDto,
  FacadeUserStatus,
  PaginatedUsersResult,
} from '../interfaces/user-management-facade.interface';
import { VerificationStatus } from '../../domain/enums/user.enums';
import { PaginatedResult } from '../../domain/interfaces/user-repository.interface';

export class UserFacadeMapper {
  public static toDto(user: UserAggregate): FacadeUserDto {
    return {
      id: user.id as string,
      email: user.email.getValue(),
      legalName: user.kycVerification?.legalName ?? null,
      displayName: user.profile?.displayName ?? null,
      accountStatus: user.accountStatus as FacadeUserStatus,
      kycCompleted: user.kycCompleted,
      suspendedUntil: user.suspendedUntil ?? null,
      statusReason: user.statusReason ?? null,
      createdAt: user.createdAt as Date,
    };
  }

  public static toDetailDto(user: UserAggregate): FacadeUserDetailDto {
    return {
      ...UserFacadeMapper.toDto(user),
      displayName: user.profile?.displayName ?? null,
      legalName: user.kycVerification?.legalName ?? null,
      phoneNumber: user.profile?.phoneNumber ?? null,
      isEmailVerified: user.isEmailVerified,
      authProvider: user.authProvider,
      lastLogin: user.lastLogin ?? null,
      timezone: user.timezone,
      kycVerificationStatus: user.kycVerification?.verificationStatus ?? VerificationStatus.NOT_STARTED,
      onboardingCompleted: user.onboardingCompleted,
      onboardingStep: user.onboardingStep,
      profileCompleted: user.profileCompleted,
      castingDirectorCompleted: user.castingDirectorCompleted,
      lumenEnabled: user.lumenEnabled,
      city: user.profile?.city ?? null,
      state: user.profile?.state ?? null,
      country: user.profile?.country ?? null,
      occupation: user.profile?.occupation ?? null,
    };
  }

  public static toDtoList(users: UserAggregate[]): FacadeUserDto[] {
    return users.map((user) => UserFacadeMapper.toDto(user));
  }

  public static toPaginatedResponseDto(result: PaginatedResult<UserAggregate>): PaginatedUsersResult {
    return {
      data: UserFacadeMapper.toDtoList(result.data),
      total: result.total,
      page: result.page,
      limit: result.limit,
    };
  }
}
