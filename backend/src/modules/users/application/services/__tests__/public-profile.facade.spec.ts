import { EmailVO } from '../../../../../shared/domain/value-objects/email.vo';
import type { IAuthSettingsFacade } from '../../../../system-settings/application/interfaces/auth-settings-facade.interface';
import { USER_POLICY } from '../../../domain/constants/user.constants';
import { UserAggregate } from '../../../domain/entities/user.entity';
import { UserPrivacy } from '../../../domain/entities/user-privacy.entity';
import { ProfileVisibility } from '../../../domain/enums/profile.enums';
import { AuthProvider, BlockReason, UserStatus } from '../../../domain/enums/user.enums';
import type { IBlockedRelationshipRepository } from '../../../domain/interfaces/blocked-relationship-repository.interface';
import type { IUserRepository } from '../../../domain/interfaces/user-repository.interface';
import { IBlockUserUseCase } from '../../interfaces/block-management.use-case.interface';
import { IGetPublicProfileUseCase } from '../../interfaces/get-public-profile.use-case.interface';
import { GetPublicProfileUseCase } from '../../use-cases/get-public-profile.use-case';
import { PublicProfileFacade } from '../public-profile.facade';

const DEFAULT_SESSION_DAYS = 7;
const DEFAULT_MAX_FAILED_ATTEMPTS = 5;
const DEFAULT_LOCKOUT_MINUTES = 30;
const DEFAULT_VERIFICATION_EXPIRY_HOURS = 24;

type AuthPolicy = Awaited<ReturnType<IAuthSettingsFacade['getAuthPolicy']>>;

const createAuthPolicy = (requireProfileCompletion: boolean): AuthPolicy => ({
  allowRegistrations: true,
  requireEmailVerification: true,
  requireProfileCompletion,
  enableEmailLogin: true,
  enableGoogleLogin: true,
  sessionTimeoutDays: DEFAULT_SESSION_DAYS,
  maxFailedLoginAttempts: DEFAULT_MAX_FAILED_ATTEMPTS,
  lockoutDurationMinutes: DEFAULT_LOCKOUT_MINUTES,
  verificationLinkExpiryHours: DEFAULT_VERIFICATION_EXPIRY_HOURS,
});

const createUserFixture = (options: {
  id: string;
  profileCompleted: boolean;
  accountStatus?: UserStatus;
  profileVisibility?: ProfileVisibility;
}): UserAggregate =>
  new UserAggregate({
    id: options.id,
    email: new EmailVO(`${options.id}@example.com`),
    passwordHash: 'hash',
    authProvider: AuthProvider.EMAIL,
    isEmailVerified: true,
    accountStatus: options.accountStatus ?? UserStatus.ACTIVE,
    kycCompleted: true,
    onboardingStep: USER_POLICY.ONBOARDING_STEPS.INITIAL,
    onboardingCompleted: options.profileCompleted,
    profileCompleted: options.profileCompleted,
    castingDirectorCompleted: false,
    lumenEnabled: true,
    dailyMatchHours: [],
    lumenRecommendationGeneratedToday: 0,
    lastLumenReset: new Date(),
    privacySettings: options.profileVisibility
      ? new UserPrivacy({
          showAge: true,
          showOccupation: true,
          blurPhotos: false,
          profileVisibility: options.profileVisibility,
        })
      : undefined,
  });

describe('PublicProfileFacade', () => {
  const createDeps = () => {
    const getPublicProfileUseCase: jest.Mocked<IGetPublicProfileUseCase> = {
      isProfileInteractable: jest.fn(),
      isProfileEligible: jest.fn(),
      isBlockedBetween: jest.fn(),
      getBlockedUserIds: jest.fn(),
      getPublicProfile: jest.fn(),
      getPublicProfiles: jest.fn(),
    };
    const blockExecuteMock = jest.fn().mockResolvedValue(undefined);
    const blockUserUseCase: jest.Mocked<IBlockUserUseCase> = {
      execute: blockExecuteMock,
    };

    return {
      blockExecuteMock,
      facade: new PublicProfileFacade(getPublicProfileUseCase, blockUserUseCase),
    };
  };

  const createEligibilityDeps = (requireProfileCompletion: boolean) => {
    const activeComplete = createUserFixture({ id: 'active-complete', profileCompleted: true });
    const activeIncomplete = createUserFixture({ id: 'active-incomplete', profileCompleted: false });
    const inactiveComplete = createUserFixture({
      id: 'inactive-complete',
      profileCompleted: true,
      accountStatus: UserStatus.SUSPENDED,
    });
    const hiddenComplete = createUserFixture({
      id: 'hidden-complete',
      profileCompleted: true,
      profileVisibility: ProfileVisibility.HIDDEN,
    });
    const users = [activeComplete, activeIncomplete, inactiveComplete, hiddenComplete];

    const userRepository = {
      findById: jest.fn(async (id: string) => users.find((u) => u.id === id) ?? null),
      findByIds: jest.fn(async (ids: string[]) => users.filter((u) => u.id && ids.includes(u.id))),
    } as unknown as jest.Mocked<IUserRepository>;
    const blockedRepository = {
      isBlockedBetween: jest.fn(),
      findBlockedUserIdsForUser: jest.fn(),
    } as unknown as jest.Mocked<IBlockedRelationshipRepository>;
    const authSettingsFacade: jest.Mocked<IAuthSettingsFacade> = {
      getAuthPolicy: jest.fn().mockResolvedValue(createAuthPolicy(requireProfileCompletion)),
    };
    const blockUserUseCase: jest.Mocked<IBlockUserUseCase> = {
      execute: jest.fn(),
    };

    const useCase = new GetPublicProfileUseCase(userRepository, blockedRepository, authSettingsFacade);
    return {
      facade: new PublicProfileFacade(useCase, blockUserUseCase),
      ids: users.map((u) => u.id as string),
    };
  };

  it('delegates blockUser directly to BlockUserUseCase with optional reason', async () => {
    const { facade, blockExecuteMock } = createDeps();

    await facade.blockUser('user-1', 'user-2', BlockReason.HARASSMENT);
    expect(blockExecuteMock).toHaveBeenCalledWith('user-1', {
      blockedId: 'user-2',
      reason: BlockReason.HARASSMENT,
    });

    await facade.blockUser('user-1', 'user-2');
    expect(blockExecuteMock).toHaveBeenCalledWith('user-1', {
      blockedId: 'user-2',
      reason: undefined,
    });
  });

  it('enforces profile completion for scoped eligibility when requireProfileCompletion is true while preserving inactive and hidden blocks', async () => {
    const { facade, ids } = createEligibilityDeps(true);

    await expect(facade.isProfileEligible('active-complete')).resolves.toBe(true);
    await expect(facade.isProfileEligible('active-incomplete')).resolves.toBe(false);
    await expect(facade.isProfileEligible('inactive-complete')).resolves.toBe(false);
    await expect(facade.isProfileEligible('hidden-complete')).resolves.toBe(false);

    await expect(
      facade.getPublicProfile('active-incomplete', { enforceProfileCompletionPolicy: true }),
    ).resolves.toBeNull();
    await expect(
      facade.getPublicProfile('active-complete', { enforceProfileCompletionPolicy: true }),
    ).resolves.toMatchObject({
      id: 'active-complete',
    });

    const scopedMap = await facade.getPublicProfiles(ids, { enforceProfileCompletionPolicy: true });
    expect(Array.from(scopedMap.keys())).toEqual(['active-complete']);

    // Existing baseline calls outside scoped eligibility remain compatible
    await expect(facade.isProfileInteractable('active-incomplete')).resolves.toBe(true);
    const baselineMap = await facade.getPublicProfiles(ids);
    expect(Array.from(baselineMap.keys())).toEqual(['active-complete', 'active-incomplete']);
  });

  it('allows active incomplete accounts when requireProfileCompletion is false while still rejecting inactive and hidden accounts', async () => {
    const { facade, ids } = createEligibilityDeps(false);

    await expect(facade.isProfileEligible('active-complete')).resolves.toBe(true);
    await expect(facade.isProfileEligible('active-incomplete')).resolves.toBe(true);
    await expect(facade.isProfileEligible('inactive-complete')).resolves.toBe(false);
    await expect(facade.isProfileEligible('hidden-complete')).resolves.toBe(false);

    await expect(
      facade.getPublicProfile('active-incomplete', { enforceProfileCompletionPolicy: true }),
    ).resolves.toMatchObject({ id: 'active-incomplete' });
    await expect(
      facade.getPublicProfile('hidden-complete', { enforceProfileCompletionPolicy: true }),
    ).resolves.toBeNull();

    const scopedMap = await facade.getPublicProfiles(ids, { enforceProfileCompletionPolicy: true });
    expect(Array.from(scopedMap.keys())).toEqual(['active-complete', 'active-incomplete']);
  });
});
