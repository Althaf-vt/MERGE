import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { ScenarioCategory, SimulationType } from '../../../../../shared/domain/enums/scene-partner.enums';
import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import type {
  IPublicProfileFacade,
  PublicProfileDto,
} from '../../../../users/application/interfaces/public-profile-facade.interface';
import { SCENE_PARTNER_ERROR_MESSAGES } from '../../../domain/constants/scene-partner.constants';
import { Scenario } from '../../../domain/entities/scenario.entity';
import { UserContextAdapter } from '../user-context.adapter';

const createScenarioFixture = (): Scenario =>
  Scenario.createPredefined({
    id: 'scenario-1',
    title: 'First Coffee',
    description: 'Practice a relaxed first coffee conversation.',
    category: ScenarioCategory.FIRST_MESSAGE,
    promptContext: 'You are meeting at a quiet neighborhood coffee shop.',
    difficultyLevel: 1,
    isActive: true,
  });

const createProfileDto = (id: string): PublicProfileDto => ({
  id,
  displayName: `User ${id}`,
  customLabel: null,
  profilePhotoUrl: null,
  age: 26,
  city: 'Bengaluru',
  country: 'India',
  isKycVerified: true,
  isPhotoVerified: true,
  isInteractable: true,
  state: 'Karnataka',
  bio: 'Friendly bio',
  genderIdentity: 'Woman',
  pronouns: 'she/her',
  sexualOrientation: 'Bisexual',
  intersex: 'No',
  outnessLevel: 3,
  heightCm: 165,
  languages: ['English'],
  education: ['Bachelors'],
  occupation: 'Engineer',
  incomeRange: [],
  religion: null,
  disability: null,
  interests: [],
  selectedTraits: ['Empathetic'],
  relationshipGoal: 'Long-term',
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

describe('UserContextAdapter (scoped profile completion policy)', () => {
  it('uses scoped profile completion policy for user and match context while preserving target availability', async () => {
    const publicProfileFacade = {
      isProfileEligible: jest.fn().mockResolvedValue(true),
      getPublicProfile: jest.fn(async (id: string) => createProfileDto(id)),
    } as unknown as jest.Mocked<IPublicProfileFacade>;

    const adapter = new UserContextAdapter(publicProfileFacade);
    const context = await adapter.buildSimulationContext(
      'viewer-1',
      createScenarioFixture(),
      SimulationType.MATCH_BASED,
      'target-1',
    );

    expect(publicProfileFacade.isProfileEligible).toHaveBeenCalledWith('viewer-1');
    expect(publicProfileFacade.getPublicProfile).toHaveBeenCalledWith('viewer-1', {
      enforceProfileCompletionPolicy: true,
    });
    expect(publicProfileFacade.getPublicProfile).toHaveBeenCalledWith('target-1', {
      enforceProfileCompletionPolicy: true,
    });
    expect(context.partnerProfile?.displayName).toBe('User target-1');

    publicProfileFacade.isProfileEligible.mockResolvedValueOnce(false);
    await expect(
      adapter.buildSimulationContext('viewer-1', createScenarioFixture(), SimulationType.GENERIC),
    ).rejects.toMatchObject({
      code: ErrorCode.FORBIDDEN,
      message: SCENE_PARTNER_ERROR_MESSAGES.USER_PROFILE_INELIGIBLE,
    } satisfies Partial<DomainException>);

    publicProfileFacade.isProfileEligible.mockResolvedValue(true);
    publicProfileFacade.getPublicProfile
      .mockResolvedValueOnce(createProfileDto('viewer-1'))
      .mockResolvedValueOnce(null);
    await expect(
      adapter.buildSimulationContext('viewer-1', createScenarioFixture(), SimulationType.MATCH_BASED, 'target-1'),
    ).rejects.toMatchObject({
      code: ErrorCode.USER_NOT_FOUND,
      message: SCENE_PARTNER_ERROR_MESSAGES.TARGET_PROFILE_UNAVAILABLE,
    } satisfies Partial<DomainException>);
  });
});
