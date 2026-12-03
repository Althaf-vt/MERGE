export interface DiscoveryGeoLocation {
    type: string;
    coordinates: [number, number]; // [longitude, latitude]
}

export interface DiscoveryCandidateProfile {
    displayName?: string;
    customLabel?: string;
    bio?: string;
    city?: string;
    state?: string;
    country?: string;
}

export interface DiscoveryCandidatePreference {
    immigrationReady?: boolean;
}

export interface DiscoveryCandidateKyc {
    verifiedDOB?: Date | string;
}

export interface DiscoveryCandidatePhoto {
    url?: string;
    isPrimary?: boolean;
    status?: string;
}

export interface DiscoveryCandidatePrivacy {
    showAge?: boolean;
    showOccupation?: boolean;
    blurPhotos?: boolean;
    profileVisibility?: string;
}

export interface DiscoveryUserSearchContext {
    id: string;
    personalityVector: number[];
    location: DiscoveryGeoLocation;
    preference?: DiscoveryCandidatePreference;
}

export interface DiscoveryCandidate {
    id: string;
    profile?: DiscoveryCandidateProfile;
    preference?: DiscoveryCandidatePreference;
    kycVerification?: DiscoveryCandidateKyc;
    privacySettings?: DiscoveryCandidatePrivacy;
    photos?: DiscoveryCandidatePhoto[];
    location: DiscoveryGeoLocation;
    matchScore: number; // Derived from Atlas $meta: 'vectorSearchScore'
}

export interface VectorSearchParams {
    userContext: DiscoveryUserSearchContext;
    isGlobal: boolean;
    excludedIds: string[];
    limit: number;
    skip: number;
}
