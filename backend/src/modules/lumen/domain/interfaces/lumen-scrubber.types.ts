export interface LumenProfileScrubInput {
  displayName: string;
  age: number | null;
  city: string | null;
  country: string | null;
  bio: string | null;
  occupation: string | null;
  interests: string[];
  selectedTraits: string[];
  relationshipGoal: string | null;
  // Sensitive fields that may exist on raw inputs and must always be stripped
  medicalRecord?: unknown;
  kycDocumentNumber?: unknown;
  legalName?: unknown;
  dob?: unknown;
  email?: unknown;
  phoneNumber?: unknown;
  gpsCoordinates?: unknown;
}

export interface LumenScrubbedProfile {
  displayName: string;
  age: number | null;
  city: string | null;
  country: string | null;
  bio: string | null;
  occupation: string | null;
  interests: string[];
  selectedTraits: string[];
  relationshipGoal: string | null;
}

export interface LumenDeterministicFallbackInput {
  viewer: LumenScrubbedProfile;
  candidate: LumenScrubbedProfile;
  matchScore: number;
  deterministicHighlights: string[];
  draftGenerationEnabled: boolean;
}

export interface LumenDeterministicFallbackOutput {
  assessment: string;
  compatibilityHighlights: string[];
  selectionReasons: string[];
  alignmentAreas: string[];
  draftMessage: string | null;
  aiFallbackUsed: boolean;
  modelUsed: string;
}
