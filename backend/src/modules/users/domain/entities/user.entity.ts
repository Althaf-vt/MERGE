import { AuthProvider, BlockReason, UserStatus } from '../enums/user.enums';
import { EmailVO } from '../../../../shared/domain/value-objects/email.vo';
import { UserKyc } from './kyc-verification.entity';
import { UserPreference } from './user-preference.entity';
import { UserProfile } from './user-profile.entity';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { SuspensionDurationVO } from '../value-objects/suspension-duration.vo';
import { AggregateRoot } from '../../../../shared/domain/events/aggregate-root';
import { UserSuspendedDomainEvent } from '../events/user-suspended.domain-event';
import { UserBannedDomainEvent } from '../events/user-banned.domain-event';
import { PhotoVerificationStatus, ProfileVisibility } from '../enums/profile.enums';
import { UserMedical } from './user-medical.entity';
import { UserPrivacy } from './user-privacy.entity';
import { UserPhoto } from './user-photo.entity';
import { BlockedRelationship } from './blocked-relationship.entity';
import { UserBlockedDomainEvent } from '../events/user-blocked.domain-event';
import { UserUnblockedDomainEvent } from '../events/user-unblocked.domain-event';
import { UserPhotoFlaggedDomainEvent } from '../events/user-photo-flagged.domain-event';
import { UserKycEscalatedDomainEvent } from '../events/user-kyc-escalated.domain-event';
import { UserKycAutoApprovedDomainEvent } from '../events/user-kyc-auto-approved.domain-event';
import { UserAggregateProps, UserGeoLocation, UserSnapshot } from '../interfaces/user.types';
import { USER_ERROR_MESSAGES } from '../constants/user-error-messages.constant';
import { USER_POLICY, USER_VALIDATION_PATTERNS } from '../constants/user.constants';
import { DateUtil } from '../../../../shared/domain/utils/date.util';

export class UserAggregate extends AggregateRoot {
  private _props: UserAggregateProps;

  constructor(props: UserAggregateProps) {
    super(); // Initialize AggregateRoot
    this._props = {
      ...props,
      authProvider: props.authProvider ?? AuthProvider.EMAIL,
      accountStatus: props.accountStatus ?? UserStatus.ACTIVE,
      isEmailVerified: props.isEmailVerified ?? false,
      kycCompleted: props.kycCompleted ?? false,
      onboardingStep: props.onboardingStep ?? 1,
      onboardingCompleted: props.onboardingCompleted ?? false,
      profileCompleted: props.profileCompleted ?? false,
      castingDirectorCompleted: props.castingDirectorCompleted ?? false,
      personalityVector: props.personalityVector ?? [],
      photos: props.photos ?? [],
      medicalRecord: props.medicalRecord ?? undefined,
      privacySettings: props.privacySettings ?? undefined,
      statusReason: props.statusReason ?? null,
      statusChangedAt: props.statusChangedAt ?? null,
      suspendedUntil: props.suspendedUntil ?? null,
      lumenEnabled: props.lumenEnabled ?? true,
      dailyMatchHours: props.dailyMatchHours ?? [],
      lumenRecommendationGeneratedToday: props.lumenRecommendationGeneratedToday ?? 0,
      timezone: props.timezone?.trim() || USER_POLICY.DEFAULT_TIMEZONE,
      lastLumenResetLocalDate: props.lastLumenResetLocalDate ?? null,
      createdAt: props.createdAt ?? new Date(),
      updatedAt: props.updatedAt ?? new Date(),
    };
  }

  get id(): string | undefined {
    return this._props.id;
  }
  get email(): EmailVO {
    return this._props.email;
  }
  get passwordHash(): string | null | undefined {
    return this._props.passwordHash;
  }
  get authProvider(): AuthProvider {
    return this._props.authProvider;
  }
  get isEmailVerified(): boolean {
    return this._props.isEmailVerified;
  }
  get accountStatus(): UserStatus {
    return this._props.accountStatus;
  }
  get kycCompleted(): boolean {
    return this._props.kycCompleted;
  }
  get onboardingStep(): number {
    return this._props.onboardingStep;
  }
  get onboardingCompleted(): boolean {
    return this._props.onboardingCompleted;
  }
  get profileCompleted(): boolean {
    return this._props.profileCompleted;
  }
  get castingDirectorCompleted(): boolean {
    return this._props.castingDirectorCompleted;
  }
  get personalityVector(): number[] {
    return [...(this._props.personalityVector ?? [])];
  }
  get medicalRecord(): UserMedical | undefined {
    return this._props.medicalRecord;
  }
  get privacySettings(): UserPrivacy | undefined {
    return this._props.privacySettings;
  }
  get photos(): UserPhoto[] {
    return [...(this._props.photos ?? [])];
  }
  get statusReason(): string | null | undefined {
    return this._props.statusReason;
  }
  get statusChangedAt(): Date | null | undefined {
    return this._props.statusChangedAt;
  }
  get suspendedUntil(): Date | null | undefined {
    return this._props.suspendedUntil;
  }
  get lumenEnabled(): boolean {
    return this._props.lumenEnabled;
  }
  get dailyMatchHours(): number[] {
    return this._props.dailyMatchHours;
  }
  get lumenRecommendationsGeneratedToday(): number {
    return this._props.lumenRecommendationGeneratedToday;
  }
  get lastLumenReset(): Date | undefined {
    return this._props.lastLumenReset;
  }
  get timezone(): string {
    return this._props.timezone?.trim() || USER_POLICY.DEFAULT_TIMEZONE;
  }
  get lastLumenResetLocalDate(): string | null {
    return this._props.lastLumenResetLocalDate ?? null;
  }
  get lastLogin(): Date | undefined {
    return this._props.lastLogin;
  }
  get createdAt(): Date | undefined {
    return this._props.createdAt;
  }
  get updatedAt(): Date | undefined {
    return this._props.updatedAt;
  }
  get profile(): UserProfile | undefined {
    return this._props.profile;
  }
  get preference(): UserPreference | undefined {
    return this._props.preferences;
  }
  get kycVerification(): UserKyc | undefined {
    return this._props.kycVerification;
  }
  get location(): UserGeoLocation | undefined {
    if (!this._props.location) {
      return undefined;
    }
    return {
      type: this._props.location.type,
      coordinates: [this._props.location.coordinates[0], this._props.location.coordinates[1]],
    };
  }

  recordLogin(): void {
    // Auto-lift expired suspension
    if (this._props.accountStatus === UserStatus.SUSPENDED) {
      if (this._props.suspendedUntil && new Date() > this._props.suspendedUntil) {
        this.unsuspendAccount();
      } else {
        throw new DomainException(ErrorCode.INVALID_CREDENTIALS, USER_ERROR_MESSAGES.ACCOUNT_SUSPENDED);
      }
    }

    // Auto-reactivate account upon successful credential authorization
    if (this._props.accountStatus === UserStatus.DEACTIVATED) {
      this.reactivateAccount();
    }

    if (this._props.accountStatus !== UserStatus.ACTIVE) {
      throw new DomainException(ErrorCode.INVALID_CREDENTIALS, USER_ERROR_MESSAGES.INACTIVE_ACCOUNT_CANNOT_LOGIN);
    }

    this._props.lastLogin = new Date();
    this.markUpdatedAt();
  }

  updatePassword(newPasswordHash: string): void {
    if (!newPasswordHash || newPasswordHash.trim().length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.PASSWORD_HASH_EMPTY);
    }
    if (this._props.accountStatus !== UserStatus.ACTIVE) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        USER_ERROR_MESSAGES.CANNOT_UPDATE_PASSWORD_FOR_STATUS(this._props.accountStatus),
      );
    }
    this._props.passwordHash = newPasswordHash;
    this.markUpdatedAt();
  }

  markEmailVerified(): void {
    this._props.isEmailVerified = true;
    this.markUpdatedAt();
  }

  completeCastingDirector(vector: number[]): void {
    if (!vector || vector.length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.PERSONALITY_VECTOR_EMPTY);
    }
    this._props.personalityVector = vector;
    this._props.castingDirectorCompleted = true;
    this.markUpdatedAt();
  }

  suspendAccount(duration: SuspensionDurationVO, reason: string): void {
    if (this._props.accountStatus === UserStatus.BANNED) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.CANNOT_SUSPEND_BANNED);
    }
    if (this._props.accountStatus === UserStatus.DELETED) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.CANNOT_SUSPEND_DELETED);
    }
    if (!reason || reason.trim().length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.SUSPENSION_REASON_REQUIRED);
    }
    const now = new Date();
    this._props.accountStatus = UserStatus.SUSPENDED;
    this._props.suspendedUntil = duration.until;
    this._props.statusReason = reason.trim();
    this._props.statusChangedAt = now;
    this.markUpdatedAt();

    // Emit internal domain event
    if (this.id) {
      this.addDomainEvent(new UserSuspendedDomainEvent(this.id, reason, duration.until));
    }
  }

  unsuspendAccount(): void {
    if (this._props.accountStatus !== UserStatus.SUSPENDED) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.ACCOUNT_NOT_SUSPENDED);
    }
    this._props.accountStatus = UserStatus.ACTIVE;
    this._props.suspendedUntil = null;
    this._props.statusReason = null;
    this._props.statusChangedAt = new Date();
    this.markUpdatedAt();
  }

  banAccount(reason: string): void {
    if (this._props.accountStatus === UserStatus.DELETED) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.CANNOT_BAN_DELETED);
    }
    if (!reason || reason.trim().length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.BAN_REASON_REQUIRED);
    }
    this._props.accountStatus = UserStatus.BANNED;
    this._props.statusChangedAt = new Date();
    this._props.statusReason = reason.trim();
    // Clear any existing temporary suspension values
    this._props.suspendedUntil = null;
    this.markUpdatedAt();

    // Emit internal domain event
    if (this.id) {
      this.addDomainEvent(new UserBannedDomainEvent(this.id, reason));
    }
  }

  unbanAccount(): void {
    if (this._props.accountStatus !== UserStatus.BANNED) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.ACCOUNT_NOT_BANNED);
    }
    this._props.accountStatus = UserStatus.ACTIVE;
    this._props.statusReason = null;
    this._props.statusChangedAt = new Date();
    this.markUpdatedAt();
  }

  updateKycVerification(kycEntity: UserKyc): void {
    this._props.kycVerification = kycEntity;
  }

  resetKycVerification(): void {
    if (this._props.kycVerification) {
      this._props.kycVerification.resetLiveness();
    }
    this._props.kycCompleted = false;
    this._props.onboardingStep = USER_POLICY.ONBOARDING_STEPS.EMAIL_VERIFY;
    this.markUpdatedAt();
  }

  resetKycForResubmission(): void {
    if (!this._props.kycVerification) {
      throw new DomainException(ErrorCode.USER_NOT_FOUND, USER_ERROR_MESSAGES.USER_OR_KYC_NOT_FOUND);
    }
    this._props.kycVerification.resetForResubmission();
    this._props.kycCompleted = false;
    this.markUpdatedAt();
  }

  advanceOnboardingStep(step: number): void {
    this._props.onboardingStep = step;
    this.markUpdatedAt();
  }

  attachProfile(profile: UserProfile): void {
    this._props.profile = profile;
    this.markUpdatedAt();
  }

  // Assigns validated GeoJSON [longitude, latitude] coordinates to the user aggregate.
  assignGeoLocation(longitude: number, latitude: number): void {
    const isValidLongitude =
      Number.isFinite(longitude) && longitude >= USER_POLICY.MIN_LONGITUDE && longitude <= USER_POLICY.MAX_LONGITUDE;
    const isValidLatitude =
      Number.isFinite(latitude) && latitude >= USER_POLICY.MIN_LATITUDE && latitude <= USER_POLICY.MAX_LATITUDE;

    if (!isValidLongitude || !isValidLatitude) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.INVALID_GEO_COORDINATES);
    }

    this._props.location = {
      type: USER_POLICY.GEO_POINT_TYPE,
      coordinates: [longitude, latitude],
    };
    this.markUpdatedAt();
  }

  markProfileCompleted(): void {
    this._props.profileCompleted = true;
    this.markUpdatedAt();
  }

  attachPreferences(preferences: UserPreference): void {
    this._props.preferences = preferences;
    this.markUpdatedAt();
  }

  attatchPreferences(preferences: UserPreference): void {
    this.attachPreferences(preferences);
  }

  completeKyc(): void {
    this._props.kycCompleted = true;
    this.advanceOnboardingStep(USER_POLICY.ONBOARDING_STEPS.KYC_COMPLETE);
    this.markUpdatedAt();
  }

  escalateKycForManualReview(payload: {
    documentType: string;
    issuingCountry: string;
    kycSelfieUrl: string;
    uploadedDocumentUrl: string;
    livenessScore: number;
    faceMatchScore: number;
    legalName?: string;
  }): void {
    if (!this.id) return;
    this.addDomainEvent(
      new UserKycEscalatedDomainEvent(
        this.id,
        payload.documentType,
        payload.issuingCountry,
        payload.kycSelfieUrl,
        payload.uploadedDocumentUrl,
        payload.livenessScore,
        payload.faceMatchScore,
        payload.legalName,
      ),
    );
    this.markUpdatedAt();
  }

  recordKycAutoApproved(payload: {
    documentType: string;
    issuingCountry: string;
    kycSelfieUrl: string;
    uploadedDocumentUrl: string;
    livenessScore: number;
    faceMatchScore: number;
    legalName?: string;
  }): void {
    if (!this.id) return;
    this.addDomainEvent(
      new UserKycAutoApprovedDomainEvent(
        this.id,
        payload.documentType,
        payload.issuingCountry,
        payload.kycSelfieUrl,
        payload.uploadedDocumentUrl,
        payload.livenessScore,
        payload.faceMatchScore,
        payload.legalName,
      ),
    );
    this.markUpdatedAt();
  }

  finalizeOnboarding(): void {
    if (!this._props.isEmailVerified)
      throw new DomainException(ErrorCode.EMAIL_NOT_VERIFIED, USER_ERROR_MESSAGES.EMAIL_MUST_BE_VERIFIED);
    if (!this._props.kycCompleted)
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.KYC_MUST_BE_COMPLETED);
    if (!this._props.profileCompleted)
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.PROFILE_MUST_BE_COMPLETED);

    this._props.onboardingCompleted = true;
    this._props.onboardingStep = USER_POLICY.ONBOARDING_STEPS.FINAL_STEP;
    this.markUpdatedAt();
  }

  attachMedicalRecord(medical: UserMedical): void {
    this._props.medicalRecord = medical;
    this.markUpdatedAt();
  }

  attachPrivacySettings(privacy: UserPrivacy): void {
    this._props.privacySettings = privacy;
    this.markUpdatedAt();
  }

  addPhoto(photo: UserPhoto, kycSelfieUrl?: string): void {
    if (this._props.photos && this._props.photos.length >= USER_POLICY.MAX_PHOTOS) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        USER_ERROR_MESSAGES.MAX_PHOTOS_EXCEEDED(USER_POLICY.MAX_PHOTOS),
      );
    }
    this._props.photos?.push(photo);

    // EDA Trigger: If the photo requires manual review, alert the Admin module
    if (photo.status === PhotoVerificationStatus.PENDING && kycSelfieUrl && this.id) {
      this.addDomainEvent(
        new UserPhotoFlaggedDomainEvent(this.id, photo.id, kycSelfieUrl, photo.url, photo.faceMatchScore ?? 0),
      );
    }
    this.markUpdatedAt();
  }

  approvePhoto(photoId: string): void {
    if (!this._props.photos) return;
    const photo = this._props.photos.find((p) => p.id === photoId);
    if (!photo) return; // Fail silently if user already deleted the photo

    photo.updateVerificationStatus(PhotoVerificationStatus.APPROVED);
    this.markUpdatedAt();
  }

  appovePhoto(photoId: string): void {
    this.approvePhoto(photoId);
  }

  rejectPhoto(photoId: string, reason: string): void {
    if (!this._props.photos) return;
    const photo = this._props.photos.find((p) => p.id === photoId);
    if (!photo) return;

    photo.updateVerificationStatus(PhotoVerificationStatus.REJECTED, undefined, reason);
    this.markUpdatedAt();
  }

  setPrimaryPhoto(photoId: string): void {
    if (!this._props.photos) return;
    const photoExists = this._props.photos.find((p) => p.id === photoId);
    if (!photoExists) throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.PHOTO_NOT_FOUND);
    if (photoExists.status !== PhotoVerificationStatus.APPROVED) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.ONLY_APPROVED_PHOTOS_PRIMARY);
    }
    this._props.photos.forEach((p) => {
      if (p.id === photoId) {
        p.markAsPrimary();
      } else {
        p.removePrimaryStatus();
      }
    });
    this.markUpdatedAt();
  }

  removePhoto(photoId: string): void {
    if (!this._props.photos) return;
    this._props.photos = this._props.photos.filter((p) => p.id !== photoId);
    this.markUpdatedAt();
  }

  validatePhotoLimit(): void {
    if (this._props.photos && this._props.photos.length >= USER_POLICY.MAX_PHOTOS) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        USER_ERROR_MESSAGES.PHOTO_LIMIT_REACHED(USER_POLICY.MAX_PHOTOS),
      );
    }
  }

  deactivateAccount(): void {
    if (this._props.accountStatus === UserStatus.DELETED) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.CANNOT_DEACTIVATE_DELETED);
    }
    this._props.accountStatus = UserStatus.DEACTIVATED;
    this.markUpdatedAt();
  }

  reactivateAccount(): void {
    if (this._props.accountStatus !== UserStatus.DEACTIVATED) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.ONLY_DEACTIVATED_CAN_REACTIVATE);
    }
    this._props.accountStatus = UserStatus.ACTIVE;
    this.markUpdatedAt();
  }

  deleteAccount(): void {
    this._props.accountStatus = UserStatus.DELETED;
    this.markUpdatedAt();
  }

  updateEmail(newEmail: EmailVO): void {
    if (this._props.authProvider === AuthProvider.GOOGLE) {
      throw new DomainException(ErrorCode.FORBIDDEN, USER_ERROR_MESSAGES.GOOGLE_AUTH_CANNOT_CHANGE_EMAIL);
    }
    this._props.email = newEmail;
    this._props.isEmailVerified = true;
    this.markUpdatedAt();
  }

  blockUser(targetUserId: string, reason: BlockReason = BlockReason.PERSONAL_PREFERENCE): BlockedRelationship {
    if (!this.id) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.CANNOT_BLOCK_FROM_UNSAVED);
    }
    if (this.id === targetUserId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.CANNOT_BLOCK_SELF);
    }

    // Emit domain event to sever downstream states asynchronously
    this.addDomainEvent(new UserBlockedDomainEvent(this.id, targetUserId, reason));

    return new BlockedRelationship({
      blockerId: this.id,
      blockedId: targetUserId,
      reason,
    });
  }

  unblockUser(targetUserId: string): void {
    if (!this.id) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.CANNOT_UNBLOCK_FROM_UNSAVED);
    }
    if (this.id === targetUserId) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.CANNOT_UNBLOCK_SELF);
    }

    this.addDomainEvent(new UserUnblockedDomainEvent(this.id, targetUserId));
  }

  // 3. LUMEN AGENT SCHEDULING & QUOTAS
  updateTimezone(timezone: string): void {
    const trimmed = timezone?.trim();
    if (!trimmed || trimmed.length > USER_POLICY.TIMEZONE_MAX_LENGTH) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.INVALID_TIMEZONE);
    }
    let canonicalTimezone: string;
    try {
      canonicalTimezone = new Intl.DateTimeFormat('en-US', { timeZone: trimmed }).resolvedOptions().timeZone;
    } catch {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.INVALID_TIMEZONE);
    }
    this._props.timezone = canonicalTimezone;
    this.markUpdatedAt();
  }

  toggleLumen(enabled: boolean): void {
    this._props.lumenEnabled = enabled;
    this.markUpdatedAt();
  }

  incrementLumenRecommendations(maxDailyQuota: number): void {
    if (!this._props.lumenEnabled) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.LUMEN_NOT_ENABLED);
    }
    if (this._props.lumenRecommendationGeneratedToday >= maxDailyQuota) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.LUMEN_DAILY_QUOTA_REACHED);
    }
    this._props.lumenRecommendationGeneratedToday += 1;
    this.markUpdatedAt();
  }

  resetLumenDailyCounters(newHours: number[], resetLocalDate?: string | null): void {
    if (resetLocalDate !== undefined) {
      if (resetLocalDate !== null) {
        if (!USER_VALIDATION_PATTERNS.LOCAL_DATE.test(resetLocalDate)) {
          throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.INVALID_LUMEN_RESET_LOCAL_DATE);
        }
        const [year, month, day] = resetLocalDate.split('-').map(Number);
        const parsed = new Date(Date.UTC(year, month - 1, day));
        if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) {
          throw new DomainException(ErrorCode.VALIDATION_FAILED, USER_ERROR_MESSAGES.INVALID_LUMEN_RESET_LOCAL_DATE);
        }
      }
      this._props.lastLumenResetLocalDate = resetLocalDate;
    }
    this._props.lumenRecommendationGeneratedToday = 0;
    this._props.dailyMatchHours = newHours;
    this._props.lastLumenReset = new Date();
    this.markUpdatedAt();
  }

  isInteractable(): boolean {
    const isActive = this._props.accountStatus === UserStatus.ACTIVE;
    const isNotHidden = this._props.privacySettings?.profileVisibility !== ProfileVisibility.HIDDEN;
    const isProfileVisible = this._props.profile?.isProfileVisible !== false;
    return isActive && isNotHidden && isProfileVisible;
  }

  isProfileEligible(requireProfileCompletion: boolean): boolean {
    if (!this.isInteractable()) {
      return false;
    }

    return !requireProfileCompletion || this._props.profileCompleted;
  }

  calculateAge(ignorePrivacy = false): number | null {
    if (!ignorePrivacy && this._props.privacySettings?.showAge === false) {
      return null;
    }
    const dob = this._props.kycVerification?.verifiedDOB;
    if (!dob) return null;
    return DateUtil.calculateAge(dob);
  }

  markUpdatedAt(): void {
    this._props.updatedAt = new Date();
  }

  toJSON(): UserSnapshot {
    return {
      ...this._props,
      timezone: this.timezone,
      lastLumenResetLocalDate: this.lastLumenResetLocalDate,
      location: this.location,
      email: this._props.email.getValue(), // EmailVO needs to be unwrapped.
      profile: this._props.profile?.toJSON(),
      preference: this._props.preferences?.toJSON(),
      kycVerification: this._props.kycVerification?.toJSON(),
      medicalRecord: this._props.medicalRecord?.toJSON(),
      privacySettings: this._props.privacySettings?.toJSON(),
      photos: this._props.photos?.map((p) => p.toJSON()),
    };
  }
}
