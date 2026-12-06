import {
    DisabilityOption,
    IntersexOption,
    MaritalStatus,
    RelationshipStatus,
} from "../../domain/enums/user.enums";
import {
    AdoptionPreference,
    DietType,
    DrinkingHabit,
    ImmigrationReadiness,
    RelationshipGoal,
    SmokingHabit
} from "../../../../shared/domain/enums/profile-preferences.enums";

export interface UserProfileResponseDto {
    id?: string;
    displayName?: string;
    customLabel?: string;
    bio?: string;
    phoneNumber?: string;
    pronouns?: string;
    genderIdentity?: string;
    sexualOrientation?: string;
    intersex?: IntersexOption;
    outnessLevel?: number;
    city?: string;
    state?: string;
    country?: string;
    heightCm?: number;
    languages?: string[];
    selectedTraits?: string[];
    interests?: string[];
    education?: string[];
    occupation?: string;
    incomeRange?: string[];
    religion?: string;
    disability?: DisabilityOption;
    diet?: DietType;
    smokingHabit?: SmokingHabit;
    drinkingHabit?: DrinkingHabit;
    relationshipGoal?: RelationshipGoal;
    relationshipStatus?: RelationshipStatus;
    maritalStatus?: MaritalStatus;
    immigrationReady?: ImmigrationReadiness;
    openToAdoption?: AdoptionPreference;
    profileCompletion?: number;
    isProfileVisible?: boolean;
}

