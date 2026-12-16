import type {
    UserMedical,
    UserPhoto,
    UserPreferenceDetails,
    UserPrivacy,
    UserProfileDetails,
} from '../../profile/types/profile.types';

// Represents the current step of the user registration flow
export type RegistrationStep = 'REGISTER' | 'OTP';

// Defines the shape of the authenticated user data stored in the client state
export interface AuthUser {
    id: string;
    email: string;
    authProvider?: string;
    isEmailVerified: boolean;
    kycCompleted?: boolean;
    onboardingStep?: number;
    profileCompleted?: boolean;
    onboardingCompleted?: boolean;
    castingDirectorCompleted?: boolean;
    profile?: UserProfileDetails | null;
    preference?: UserPreferenceDetails | null;
    photos?: UserPhoto[];
    medicalRecord?: UserMedical | null;
    privacySettings?: UserPrivacy | null;
    kycVerification?: {
        verificationStatus: string;
        documentType?: string;
        selfieVerificationStatus?: string;
        verificationSubmitted?: boolean;
        passedPrompts?: string[];
        reviewDecision?: string;
        verifiedDOB?: Date | string;
        resubmissionReasons?: string[];
        resubmissionMessage?: string | null;
        resubmissionRequestedAt?: Date | string;
    };
    createdAt?: Date | string;
}

// Stores the authentication-related UI state used during registration
export interface AuthState {
    currentStep: RegistrationStep;
    registeredEmail: string | null;

    // auth session state
    accessToken: string | null;
    user: AuthUser | null;
    isAuthenticated: boolean;
    isInitializing: boolean;
}

// Payload contract for setting authenticated session credentials
export interface SetCredentialsPayload {
    accessToken: string;
    user?: AuthUser;
}

export interface RegisterUserDto {
    email: string;
    password: string;
    confirmPassword?: string;
}

export interface VerifyOtpDto {
    email: string;
    otp: string;
}

export interface ResendOtpDto {
    email: string;
}

export interface LoginUserDto {
    email: string;
    password: string;
}

export interface ForgotPasswordDto {
    email: string;
}

export interface ResetPasswordDto {
    email: string;
    otp: string;
    newPassword: string;
}

export interface GoogleLoginDto {
    idToken: string;
}

export interface AuthSessionData {
    accessToken: string;
    user: AuthUser;
}

export type RegisterUserResponseData = AuthSessionData | undefined;

export type AuthRefreshOutcome = 'refreshed' | 'invalid-session' | 'maintenance' | 'transient-error';
