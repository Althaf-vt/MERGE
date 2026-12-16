import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { SubscriptionEntitlement } from '../../../../../shared/domain/enums/subscription-entitlement.enum';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import type { IBillingSubscriptionFacade } from '../../../../billing/application/interfaces/billing-facades.interface';
import type { IConnectionsFacade } from '../../../../connections/application/interfaces/connections-facade.interface';
import type { IAuthSettingsFacade } from '../../../../system-settings/application/interfaces/auth-settings-facade.interface';
import type { IMediaFacade } from '../../../../users/application/interfaces/media-facade.interface';
import type {
  IPublicProfileFacade,
  PublicProfileDto,
} from '../../../../users/application/interfaces/public-profile-facade.interface';
import { DISCOVERY_ERROR_MESSAGES } from '../../../domain/constants/discovery-error-messages.constant';
import { DISCOVERY_CONSTANTS } from '../../../domain/constants/discovery.constants';
import type { IDiscoveryPassRepository } from '../../../domain/interfaces/discovery-pass-repository.interface';
import type { IDiscoveryRepository } from '../../../domain/interfaces/discovery-repository.interface';
import type { DiscoveryUserSearchContext } from '../../../domain/interfaces/discovery.types';
import { FindVectorCandidatesUseCase } from '../find-vector-candidates.use-case';
import { GetCandidateProfileUseCase } from '../get-candidate-profile.use-case';
import { GetRecommendationsUseCase } from '../get-recommendations.use-case';

const DEFAULT_SESSION_DAYS = 7;
const DEFAULT_MAX_FAILED_ATTEMPTS = 5;
const DEFAULT_LOCKOUT_MINUTES = 30;
const DEFAULT_VERIFICATION_EXPIRY_HOURS = 24;
const VECTOR_VALUE = 0.1;
const TEST_PAGE = 1;
const TEST_LIMIT = 10;
const MIN_HEIGHT_FILTER_CM = 160;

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

const createValidVector = (): number[] =>
  Array.from({ length: DISCOVERY_CONSTANTS.PERSONALITY_VECTOR_DIMENSIONS }, () => VECTOR_VALUE);

const createUserContext = (personalityVector: number[] = createValidVector()): DiscoveryUserSearchContext => ({
  id: 'viewer-1',
  personalityVector,
  location: { type: 'Point', coordinates: [77.5946, 12.9716] },
});

const createCandidateProfileDto = (id: string): PublicProfileDto => ({
  id,
  displayName: 'Candidate',
  customLabel: null,
  profilePhotoUrl: null,
  age: 28,
  city: 'Bengaluru',
  country: 'India',
  isKycVerified: true,
  isPhotoVerified: true,
  isInteractable: true,
  state: 'Karnataka',
  bio: 'Bio',
  genderIdentity: 'Woman',
  pronouns: 'she/her',
  sexualOrientation: 'Bisexual',
  intersex: 'No',
  outnessLevel: 3,
  heightCm: 165,
  languages: ['English'],
  education: ['Bachelors'],
  occupation: 'Designer',
  incomeRange: [],
  religion: null,
  disability: null,
  interests: [],
  selectedTraits: [],
  relationshipGoal: null,
  relationshipStatus: null,
  maritalStatus: null,
  openToAdoption: null,
  immigrationReady: null,
  preferredGender: [],
  partnerExpectations: null,
  diet: null,
  smokingHabit: null,
  drinkingHabit: null,
  blurPhotos: false,
  photos: [],
  medicalRecord: null,
});

describe('Batch 16: Discovery profile eligibility', () => {
  const createDeps = (requireProfileCompletion: boolean) => {
    const repository: jest.Mocked<IDiscoveryRepository> = {
      getUserSearchContext: jest.fn().mockResolvedValue(createUserContext()),
      findVectorMatches: jest.fn().mockResolvedValue([]),
    };
    const passRepository = {
      getPassedUserIds: jest.fn().mockResolvedValue([]),
    } as unknown as jest.Mocked<IDiscoveryPassRepository>;
    const mediaFacade = {
      getPresignedMediaUrl: jest.fn(),
    } as unknown as jest.Mocked<IMediaFacade>;
    const publicProfileFacade = {
      isProfileInteractable: jest.fn().mockResolvedValue(true),
      isProfileEligible: jest.fn().mockResolvedValue(true),
      isBlockedBetween: jest.fn().mockResolvedValue(false),
      getBlockedUserIds: jest.fn().mockResolvedValue([]),
      getPublicProfile: jest.fn().mockResolvedValue(createCandidateProfileDto('candidate-1')),
      getPublicProfiles: jest.fn().mockResolvedValue(new Map()),
      blockUser: jest.fn(),
    } as unknown as jest.Mocked<IPublicProfileFacade>;
    const connectionsFacade = {
      getInteractedUserIds: jest.fn().mockResolvedValue([]),
    } as unknown as jest.Mocked<IConnectionsFacade>;
    const billingSubscriptionFacade = {
      hasActiveSubscription: jest.fn().mockResolvedValue(true),
      getEntitlements: jest.fn().mockResolvedValue([SubscriptionEntitlement.ADVANCED_DISCOVERY_FILTERS]),
      hasEntitlement: jest.fn().mockResolvedValue(true),
      canStartSession: jest.fn().mockResolvedValue(true),
      getActiveSubscriptionDetails: jest.fn(),
    } as unknown as jest.Mocked<IBillingSubscriptionFacade>;
    const authSettingsFacade: jest.Mocked<IAuthSettingsFacade> = {
      getAuthPolicy: jest.fn().mockResolvedValue(createAuthPolicy(requireProfileCompletion)),
    };

    return {
      repository,
      publicProfileFacade,
      billingSubscriptionFacade,
      authSettingsFacade,
      getRecommendations: new GetRecommendationsUseCase(
        repository,
        passRepository,
        mediaFacade,
        publicProfileFacade,
        connectionsFacade,
        billingSubscriptionFacade,
        authSettingsFacade,
      ),
      getCandidateProfile: new GetCandidateProfileUseCase(repository, publicProfileFacade, mediaFacade),
      findVectorCandidates: new FindVectorCandidatesUseCase(
        repository,
        passRepository,
        publicProfileFacade,
        connectionsFacade,
      ),
    };
  };

  it('rejects ineligible viewers in GetRecommendationsUseCase and passes requireCompletedProfile into vector search', async () => {
    const deps = createDeps(true);

    await deps.getRecommendations.execute('viewer-1', { page: TEST_PAGE, limit: TEST_LIMIT });
    expect(deps.repository.findVectorMatches).toHaveBeenCalledWith(
      expect.objectContaining({
        requireCompletedProfile: true,
      }),
    );

    deps.publicProfileFacade.isProfileEligible.mockResolvedValueOnce(false);
    await expect(
      deps.getRecommendations.execute('viewer-1', { page: TEST_PAGE, limit: TEST_LIMIT }),
    ).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: DISCOVERY_ERROR_MESSAGES.VIEWER_PROFILE_INELIGIBLE,
    } satisfies Partial<DomainException>);
  });

  it('retains Billing entitlement check for advanced filters', async () => {
    const deps = createDeps(false);
    deps.billingSubscriptionFacade.hasEntitlement.mockResolvedValueOnce(false);

    await expect(
      deps.getRecommendations.execute('viewer-1', {
        page: TEST_PAGE,
        limit: TEST_LIMIT,
        heightMinCm: MIN_HEIGHT_FILTER_CM,
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: DISCOVERY_ERROR_MESSAGES.ADVANCED_FILTERS_SUBSCRIPTION_REQUIRED,
    } satisfies Partial<DomainException>);
  });

  it('returns a valid empty feed when completion is optional and no usable personality vector exists', async () => {
    const optionalDeps = createDeps(false);
    optionalDeps.repository.getUserSearchContext.mockResolvedValueOnce(createUserContext([]));

    const result = await optionalDeps.getRecommendations.execute('viewer-1', { page: TEST_PAGE, limit: TEST_LIMIT });
    expect(result).toEqual({
      data: [],
      total: 0,
      page: TEST_PAGE,
      limit: TEST_LIMIT,
      hasMore: false,
    });
    expect(optionalDeps.repository.findVectorMatches).not.toHaveBeenCalled();

    const requiredDeps = createDeps(true);
    requiredDeps.repository.getUserSearchContext.mockResolvedValueOnce(createUserContext([]));
    await expect(
      requiredDeps.getRecommendations.execute('viewer-1', { page: TEST_PAGE, limit: TEST_LIMIT }),
    ).rejects.toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
      message: DISCOVERY_ERROR_MESSAGES.INVALID_PERSONALITY_VECTOR,
    } satisfies Partial<DomainException>);
  });

  it('enforces viewer and candidate eligibility in GetCandidateProfileUseCase while preserving block checks', async () => {
    const deps = createDeps(true);

    await deps.getCandidateProfile.execute('viewer-1', 'candidate-1');
    expect(deps.publicProfileFacade.getPublicProfile).toHaveBeenCalledWith('candidate-1', {
      includeMatchOnlyMedical: false,
      enforceProfileCompletionPolicy: true,
    });
    expect(deps.publicProfileFacade.getPublicProfile).toHaveBeenCalledWith('viewer-1', {
      enforceProfileCompletionPolicy: true,
    });

    deps.publicProfileFacade.isBlockedBetween.mockResolvedValueOnce(true);
    await expect(deps.getCandidateProfile.execute('viewer-1', 'candidate-1')).rejects.toMatchObject({
      code: ErrorCode.USER_NOT_FOUND,
      message: DISCOVERY_ERROR_MESSAGES.CANDIDATE_PROFILE_UNAVAILABLE,
    } satisfies Partial<DomainException>);

    deps.publicProfileFacade.isProfileEligible.mockResolvedValueOnce(false);
    await expect(deps.getCandidateProfile.execute('viewer-1', 'candidate-1')).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: DISCOVERY_ERROR_MESSAGES.VIEWER_PROFILE_INELIGIBLE,
    } satisfies Partial<DomainException>);
  });

  it('keeps internal Lumen vector search on existing criteria', async () => {
    const deps = createDeps(true);
    await deps.findVectorCandidates.execute({ userId: 'viewer-1', limit: TEST_LIMIT });
    expect(deps.repository.findVectorMatches).toHaveBeenCalledWith(
      expect.not.objectContaining({ requireCompletedProfile: true }),
    );
  });
});
