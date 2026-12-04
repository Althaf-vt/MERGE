import { HealthConditionPreference } from "../enums/user.enums";
import { RelationshipGoal } from "../../../../shared/domain/enums/profile-preferences.enums";

export interface UserPreferenceProps {
    id?: string;
    userId?: string;
    preferredGender?: string[];
    preferredAgeMin?: number;
    preferredAgeMax?: number;
    prefferedAgeMax?: number;
    relationshipGoals?: RelationshipGoal;
    relationShipGoals?: RelationshipGoal;
    minimumOutnessLevel?: number;
    openToAdoption?: boolean;
    immigrationReady?: boolean; 
    partnerExpectations?: string;

    // Health compatibility preferences
    diabetesBpPreference?: HealthConditionPreference;
    diabeteBpPreference?: HealthConditionPreference;
    fertilityPreference?: HealthConditionPreference;
    geneticPreference?: HealthConditionPreference;
    infectiousPreference?: HealthConditionPreference;
    disabilityPreference?: HealthConditionPreference;
    disablilityPreferece?: HealthConditionPreference;

    createdAt?: Date;
    updatedAt?: Date;
}

export interface UpdatePreferencesPayload {
    preferredGender?: string[];
    preferredAgeMin?: number;
    preferredAgeMax?: number;
    prefferedAgeMax?: number;
    relationshipGoals?: RelationshipGoal;
    relationShipGoals?: RelationshipGoal;
    minimumOutnessLevel?: number;
    openToAdoption?: boolean;
    immigrationReady?: boolean;
    partnerExpectations?: string;

    diabetesBpPreference?: HealthConditionPreference;
    diabeteBpPreference?: HealthConditionPreference;
    fertilityPreference?: HealthConditionPreference;
    geneticPreference?: HealthConditionPreference;
    infectiousPreference?: HealthConditionPreference;
    disabilityPreference?: HealthConditionPreference;
    disablilityPreferece?: HealthConditionPreference;
}

export interface UserPreferenceSnapshot {
    id?: string;
    userId?: string;
    preferredGender?: string[];
    preferredAgeMin?: number;
    preferredAgeMax?: number;
    prefferedAgeMax?: number;
    relationshipGoals?: RelationshipGoal;
    relationShipGoals?: RelationshipGoal;
    minimumOutnessLevel?: number;
    openToAdoption?: boolean;
    immigrationReady?: boolean; 
    partnerExpectations?: string;
    diabetesBpPreference?: HealthConditionPreference;
    diabeteBpPreference?: HealthConditionPreference;
    fertilityPreference?: HealthConditionPreference;
    geneticPreference?: HealthConditionPreference;
    infectiousPreference?: HealthConditionPreference;
    disabilityPreference?: HealthConditionPreference;
    disablilityPreferece?: HealthConditionPreference;
    createdAt?: Date;
    updatedAt?: Date;
    [key: string]: unknown;
}
