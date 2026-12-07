import type { Results } from '@mediapipe/face_mesh';
import type { UserPreferenceDetails, UserProfileDetails } from '../../profile/types/profile.types';

export const DocumentType = {
    AADHAAR_XML: 'AADHAAR_XML',
    EPAN_PDF: 'EPAN_PDF',
    DIGILOCKER_DL: 'DIGILOCKER_DL',
    PASSPORT: 'PASSPORT',
} as const;

export type DocumentType = (typeof DocumentType)[keyof typeof DocumentType];

export interface SubmitKycPayload {
    documentType: DocumentType;
    issuingCountry: string;
    sharedCode?: string;
}

export interface LivenessResponse {
    livenessScore: number;
    status: 'APPROVED' | 'REJECTED' | 'UNDER_REVIEW';
}

export interface UpdatePersonaPayload {
    displayName: string;
    phoneNumber: string;
    pronouns?: string;
    genderIdentity: string;
    customLabel?: string;
    city: string;
    state: string;
    country: string;
    heightCm: number;
    languages: string[];
    intersex?: string;
    outnessLevel: number;
    relationshipStatus?: string;
    relationshipGoal?: string;
    maritalStatus?: string;
    openToAdoption?: string;
    immigrationReady?: string;
}

export interface UpdatePersonaResponseData {
    profile: UserProfileDetails;
    verifiedDOB?: string | Date;
}

export interface UpdateLifestylePayload {
    education: string[];
    occupation: string;
    incomeRange: string[];
    religion: string;
    disability: string;
    diet: string;
    smokingHabit: string;
    drinkingHabit: string;
    relationshipStatus?: string;
    maritalStatus?: string;
}

export interface UpdateLifestyleResponseData {
    profile: UserProfileDetails;
}

export interface UpdatePreferencesPayload {
    preferredGender: string[];
    preferredAgeMin: number;
    preferredAgeMax: number;
    relationshipGoals: string | string[];
    minimumOutnessLevel: number;
    openToAdoption: boolean | string[];
    immigrationReady: boolean | string[];
    partnerExpectations?: string;
}

export interface UpdatePreferencesResponseData {
    preferences: UserPreferenceDetails;
}

export interface GenerateBioPayload {
    selectedTraits: string[];
    interests: string[];
    additionalNotes?: string;
}

export interface GenerateBioResponseData {
    bios: string[];
    remainingAttempts: number;
}

export interface SaveBioPayload {
    bio: string;
    selectedTraits: string[];
    interests: string[];
}

export interface HandoffSessionData {
    sessionId: string;
    qrCodeUrl: string;
    expiresAt: string;
}

export interface ValidateMobileSessionData {
    accessToken: string;
    status: string;
}

export interface ExtractedKycData {
    legalName: string;
    dateOfBirth: string;
    fullName?: string;
    dob?: string;
    gender?: string;
    documentNumber?: string;
    documentType?: string;
    [key: string]: unknown;
}

export interface SubmitKycDocumentData {
    extractedData?: ExtractedKycData;
    verifiedName?: string;
    verifiedDOB?: string;
    documentType?: string;
    verificationStatus?: string;
}

export interface SubmitLiveSelfieData {
    status: string;
    faceMatchScore?: number;
    photoUrl?: string;
}

export interface SubmitFinalVerificationData {
    status: string;
    kycCompleted?: boolean;
}

export type KycStep =
    | 'DOCUMENT_UPLOAD'
    | 'DOCUMENT_SUCCESS'
    | 'DEVICE_SELECTION'
    | 'LIVE_SELFIE'
    | 'LIVENESS_CHALLENGE'
    | 'REVIEW_VERIFICATION'
    | 'RESUBMISSION_PENDING'
    | 'VERIFIED'
    | 'UNDER_REVIEW'
    | 'FAILED'
    | 'SUCCESS';

export interface LivenessPromptResult {
    prompt: string;
    completed: boolean;
}

export interface KycState {
    currentStep: KycStep;
    extractedData: ExtractedKycData | null;
    livenessResults: LivenessPromptResult[];
}

export type MobileBiometricStep = 'SELFIE' | 'LIVENESS' | 'DONE';

export interface BuildPersonaProps {
    onSuccess: () => void;
}

export interface LifestyleBackgroundProps {
    onSuccess: () => void;
}

export interface LiveSelfieCaptureProps {
    onSuccess: () => void;
}

export interface UserPreferencesProps {
    onSuccess: () => void;
}

export interface MediaPipeFaceMeshOptions {
    maxNumFaces: number;
    refineLandmarks: boolean;
    minDetectionConfidence: number;
    minTrackingConfidence: number;
}

export interface MediaPipeFaceMesh {
    setOptions: (options: MediaPipeFaceMeshOptions) => void;
    onResults: (callback: (results: Results) => void) => void;
    send: (input: { image: HTMLVideoElement }) => Promise<void>;
    close: () => void;
}

export interface MediaPipeCamera {
    start: () => Promise<void>;
    stop: () => void;
}

export interface MediaPipeWindow extends Window {
    FaceMesh?: new (config: { locateFile: (file: string) => string }) => MediaPipeFaceMesh;
    Camera?: new (
        videoElement: HTMLVideoElement,
        config: { onFrame: () => Promise<void>; width: number; height: number },
    ) => MediaPipeCamera;
}
