import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from './infrastructure/persistence/user.schema';
import { AuthController } from './presentation/controllers/auth.controller';
import { RegisterUserUseCase } from './application/use-cases/register-user.use-case';
import { VerifyOtpUseCase } from './application/use-cases/verify-otp.use-case';
import { USER_REPOSITORY } from './domain/interfaces/user-repository.interface';
import { UserRepository } from './infrastructure/persistence/mongo-user.repository';
import { OTP_SERVICE } from './domain/interfaces/otp-service.interface';
import { RedisOtpService } from './infrastructure/services/redis-otp.service';
import { LOGIN_ATTEMPTS_SERVICE } from './domain/interfaces/login-attempts.interface';
import { RedisLoginAttemptsService } from './infrastructure/services/redis-login-attempts.service';
import { LoginUserUseCase } from './application/use-cases/login-user.use-case';
import { RefreshTokenUseCase } from './application/use-cases/refresh-token.use-case';
import { LogoutUseCase } from './application/use-cases/logout.use-case';
import { KycController } from './presentation/controllers/kyc.controller';
import { SubmitKycDocumentUseCase } from './application/use-cases/submit-kyc-document.use-case';
import { KYC_HASH_SERVICE, PKI_VERIFICATION_SERVICE } from './domain/interfaces/kyc-service.interface';
import { KycHashService } from './infrastructure/services/kyc-hash.service';
import { JwtAuthGuard } from '../../shared/infrastructure/security/guards/jwt-auth.guard';
import { AadhaarPkiService } from './infrastructure/services/aadhaar-pki.service';
import { HandoffController } from './presentation/controllers/handoff.controller';
import { HandoffGateway } from './presentation/gateways/handoff.gateway';
import { ValidateHandoffUseCase } from './application/use-cases/validate-handoff.use-case';
import { GenerateHandoffSessionUseCase } from './application/use-cases/generate-handoff-session.use-case';
import { CompleteHandoffSessionUseCase } from './application/use-cases/complete-handoff-session.use-case';
import { CancelHandoffSessionUseCase } from './application/use-cases/cancel-handoff-session.use-case';
import { HANDOFF_SERVICE } from './application/interfaces/handoff-service.interface';
import { REDIS_CLIENT, RedisHandoffService } from './infrastructure/services/redis-handoff.service';
import { HttpModule, HttpService } from '@nestjs/axios';
import { SubmitLiveSelfieUseCase } from './application/use-cases/submit-live-selfie.use-case';
import { BIOMETRIC_SERVICE } from './domain/interfaces/biometric-service.interface';
import { HttpBiometricService } from './infrastructure/services/http-biometric.service';
import { S3Client } from '@aws-sdk/client-s3';
import { S3_CLIENT, S3StorageService } from './infrastructure/services/s3-storage.service';
import { SubmitLivenessCheckUseCase } from './application/use-cases/submit-liveness-check.use-case';
import { SUBMIT_LIVENESS_CHECK_USE_CASE } from './application/interfaces/submit-liveness-check.use-case.interface';
import { SUBMIT_FINAL_VERIFICATION_USE_CASE } from './application/interfaces/submit-final-verification.use-case.interface';
import { SubmitFinalVerificationUseCase } from './application/use-cases/submit-final-verification.use-case';
import { ResetKycForResubmissionUseCase } from './application/use-cases/reset-kyc-for-resubmission.use-case';
import { RESET_KYC_FOR_RESUBMISSION_USE_CASE } from './application/interfaces/reset-kyc-for-resubmission.use-case.interface';
import { UpdatePersonaUseCase } from './application/use-cases/update-persona.use-case';
import { ProfileController } from './presentation/controllers/profile.controller';
import { UPDATE_PERSONA_USE_CASE } from './application/interfaces/update-persona.use-case.interface';
import { UpdateLifeStyleUseCase } from './application/use-cases/update-lifestyle.use-case';
import { UPDATE_LIFESTYLE_USE_CASE } from './application/interfaces/update-lifestyle.use-case.interface';
import { UpdatePreferencesUseCase } from './application/use-cases/update-preferences.use-case';
import { UPDATE_PREFERENCES_USE_CASE } from './application/interfaces/update-preferences.use-case.interface';
import { GenerateBioUseCase } from './application/use-cases/generate-bio.use-case';
import { SaveBioUseCase } from './application/use-cases/save-bio.use-case';
import { AI_SERVICE } from './domain/interfaces/ai-service.interface';
import { GENERATE_BIO_USE_CASE } from './application/interfaces/generate-bio.use-case.interface';
import { SAVE_BIO_USE_CASE } from './application/interfaces/save-bio.use-case.interface';
import { OpenRouterAiService } from './infrastructure/services/openrouter-ai.service';
import { ResendOtpUseCase } from './application/use-cases/resend-otp.use-case';
import { RESEND_OTP_USE_CASE } from './application/interfaces/resend-otp.use-case.interface';
import { ForgotPasswordUseCase } from './application/use-cases/forgot-password.use-case';
import { ResetPasswordUseCase } from './application/use-cases/reset-password.use-case';
import {
  FORGOT_PASSWORD_USE_CASE,
  RESET_PASSWORD_USE_CASE,
} from './application/interfaces/forgot-password.use-case.interface';
import { GoogleLoginUseCase } from './application/use-cases/google-login.use-case';
import { GOOGLE_LOGIN_USE_CASE } from './application/interfaces/google-login.use-case.interface';
import { GENERATE_HANDOFF_SESSION_USE_CASE } from './application/interfaces/generate-handoff-session.use-case.interface';
import { COMPLETE_HANDOFF_SESSION_USE_CASE } from './application/interfaces/complete-handoff-session.use-case.interface';
import { CANCEL_HANDOFF_SESSION_USE_CASE } from './application/interfaces/cancel-handoff-session.use-case.interface';
import { LOGIN_USER_USE_CASE } from './application/interfaces/login-user.use-case.interface';
import { REFRESH_TOKEN_USE_CASE } from './application/interfaces/refresh-token.use-case.interface';
import { LOGOUT_USE_CASE } from './application/interfaces/logout.use-case.interface';
import { REGISTER_USER_USE_CASE } from './application/interfaces/register-user.use-case.interface';
import { SUBMIT_KYC_DOCUMENT_USE_CASE } from './application/interfaces/submit-kyc-document.use-case.interface';
import { SUBMIT_LIVE_SELFIE_USE_CASE } from './application/interfaces/submit-live-selfie.use-case.interface';
import { VALIDATE_HANDOFF_USE_CASE } from './application/interfaces/validate-handoff.interface.use-case';
import { VERIFY_OTP_USE_CASE } from './application/interfaces/verify-otp.use-case.interface';
import { HANDOFF_NOTIFICATION_SERVICE } from './application/interfaces/handoff-notification.service.interface';
import { STORAGE_SERVICE } from './application/interfaces/storage-service.interface';
import Redis from 'ioredis';
import { ErrorCode } from '../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../shared/domain/exceptions/domain.exception';
import { USER_ERROR_MESSAGES } from './domain/constants/user-error-messages.constant';
import { GET_USER_DASHBOARD_METRICS_USE_CASE } from './application/interfaces/get-user-dashboard-metrics.use-case.interface';
import { GetUserDashboardMetricsUseCase } from './application/use-cases/get-user-dashboard-metrics.use-case';
import { USER_MANAGEMENT_FACADE } from './application/interfaces/user-management-facade.interface';
import { UserManagementFacade } from './application/services/user-management.facade';
import { UserBannedListener } from './application/listeners/user-banned.listener';
import { UserSuspendedListener } from './application/listeners/user-suspended.listener';
import { CASTING_USER_FACADE } from './application/interfaces/casting-user-facade.interface';
import { CastingUserFacade } from './application/services/casting-user.facade';
import {
  REMOVE_PROFILE_PHOTO_USE_CASE,
  SET_PRIMARY_PHOTO_USE_CASE,
  UPDATE_MEDICAL_RECORD_USE_CASE,
  UPDATE_PRIVACY_SETTINGS_USE_CASE,
  UPLOAD_PROFILE_PHOTO_USE_CASE,
} from './application/interfaces/profile-management.use-case.interface';
import { UpdateMedicalRecordUseCase } from './application/use-cases/update-medical-record.use-case';
import { UpdatePrivacySettingsUseCase } from './application/use-cases/update-privacy-settings.use-case';
import { UploadProfilePhotoUseCase } from './application/use-cases/upload-profile-photo.use-case';
import { SetPrimaryPhotoUseCase } from './application/use-cases/set-primary-photos.use-case';
import { RemoveProfilePhotoUseCase } from './application/use-cases/remove-profile-photo.use-case';
import { UPDATE_FULL_PROFILE_USE_CASE } from './application/interfaces/update-full-profile.use-case.interface';
import { UpdateFullProfileUseCase } from './application/use-cases/update-full-profile.use-case';
import { GET_PROFILE_USE_CASE } from './application/interfaces/get-profile.use-case.interface';
import { GetProfileUseCase } from './application/use-cases/get-profile.use-case';
import { UPDATE_FULL_PREFERENCES_USE_CASE } from './application/interfaces/update-full-preferences.use-case.interface';
import { UpdateFullPreferencesUseCase } from './application/use-cases/update-full-preferences.use-case';
import {
  CONFIRM_EMAIL_CHANGE_USE_CASE,
  DEACTIVATE_ACCOUNT_USE_CASE,
  DELETE_ACCOUNT_USE_CASE,
  GET_ACTIVE_SESSIONS_USE_CASE,
  INITIATE_EMAIL_CHANGE_USE_CASE,
  REQUEST_SECURITY_OTP_USE_CASE,
  REVOKE_OTHER_SESSIONS_USE_CASE,
  REVOKE_SESSION_USE_CASE,
  UPDATE_SECURITY_PASSWORD_USE_CASE,
} from './application/interfaces/security-management.use-case.interface';
import { SecurityController } from './presentation/controllers/security.controller';
import { USER_SESSION_SERVICE } from '../../shared/domain/interfaces/user-session.interface';
import { UserRedisSessionService } from '../../shared/infrastructure/security/services/user-redis-session.service';
import { InitiateEmailChangeUseCase } from './application/use-cases/initiate-email-change.use-case';
import { ConfirmEmailChangeUseCase } from './application/use-cases/confirm-email-change.use-case';
import { RequestSecurityOtpUseCase } from './application/use-cases/request-security-otp.use-case';
import { DeactivateAccountUseCase } from './application/use-cases/deactivate-account.use-case';
import { DeleteAccountUseCase } from './application/use-cases/delete-account.use-case';
import { GetActiveSessionsUseCase } from './application/use-cases/get-active-sessions.use-case';
import { RevokeSessionUseCase } from './application/use-cases/revoke-session.use-case';
import { RevokeOtherSessionsUseCase } from './application/use-cases/revoke-other-sessions.use-case';
import { UpdateSecurityPasswordUseCase } from './application/use-cases/update-security-password.use-case';
import {
  BlockedRelationshipSchema,
  BlockedRelationshipSchemaClass,
} from './infrastructure/persistence/blocked-relationship.schema';
import { BlockedUsersController } from './presentation/controllers/blocked-users.controller';
import { BLOCKED_RELATIONSHIP_REPOSITORY } from './domain/interfaces/blocked-relationship-repository.interface';
import { BlockedRelationshipRepository } from './infrastructure/persistence/mongo-blocked-relationship.repository';
import {
  BLOCK_USER_USE_CASE,
  GET_BLOCKED_USERS_USE_CASE,
  UNBLOCK_USER_USE_CASE,
} from './application/interfaces/block-management.use-case.interface';
import { BlockUserUseCase } from './application/use-cases/block-user.use-case';
import { UnblockUserUseCase } from './application/use-cases/unblock-user.use-case';
import { GetBlockedUsersUseCase } from './application/use-cases/get-blocked-users.use-case';
import { AdminPhotoReviewListener } from './application/listeners/admin-photo-review.listener';
import { AdminKycReviewListener } from './application/listeners/admin-kyc-review.listener';
import { GOOGLE_AUTH_SERVICE } from './domain/interfaces/google-auth-service.interface';
import { GoogleAuthService } from './infrastructure/services/google-auth.service';
import { MEDIA_FACADE } from './application/interfaces/media-facade.interface';
import { MediaFacade } from './application/services/media.facade';
import { EnvConfig } from '../../shared/infrastructure/config/env.config';
import { PUBLIC_PROFILE_FACADE } from './application/interfaces/public-profile-facade.interface';
import { PublicProfileFacade } from './application/services/public-profile.facade';
import { UPDATE_USER_TIMEZONE_USE_CASE } from './application/interfaces/update-user-timezone.use-case.interface';
import { UpdateUserTimezoneUseCase } from './application/use-cases/update-user-timezone.use-case';
import { HTTP_CLIENT } from './infrastructure/tokens/http-client.token';
import { USER_APP_CONFIG } from './application/interfaces/user-app-config.interface';
import { SUSPEND_USER_USE_CASE } from './application/interfaces/suspend-user.use-case.interface';
import { SuspendUserUseCase } from './application/use-cases/suspend-user.use-case';
import { UNSUSPEND_USER_USE_CASE } from './application/interfaces/unsuspend-user.use-case.interface';
import { UnsuspendUserUseCase } from './application/use-cases/unsuspend-user.use-case';
import { BAN_USER_USE_CASE } from './application/interfaces/ban-user.use-case.interface';
import { BanUserUseCase } from './application/use-cases/ban-user.use-case';
import { UNBAN_USER_USE_CASE } from './application/interfaces/unban-user.use-case.interface';
import { UnbanUserUseCase } from './application/use-cases/unban-user.use-case';
import { MARK_CASTING_COMPLETE_USE_CASE } from './application/interfaces/mark-casting-complete.use-case.interface';
import { MarkCastingCompleteUseCase } from './application/use-cases/mark-casting-complete.use-case';
import { GET_ADMIN_USERS_USE_CASE } from './application/interfaces/get-admin-users.use-case.interface';
import { GetAdminUsersUseCase } from './application/use-cases/get-admin-users.use-case';
import { GET_ADMIN_USER_BY_ID_USE_CASE } from './application/interfaces/get-admin-user-by-id.use-case.interface';
import { GetAdminUserByIdUseCase } from './application/use-cases/get-admin-user-by-id.use-case';
import { GET_ADMIN_USER_DETAIL_BY_ID_USE_CASE } from './application/interfaces/get-admin-user-detail-by-id.use-case.interface';
import { GetAdminUserDetailByIdUseCase } from './application/use-cases/get-admin-user-detail-by-id.use-case';
import { GET_CASTING_USER_CONTEXT_USE_CASE } from './application/interfaces/get-casting-user-context.use-case.interface';
import { GetCastingUserContextUseCase } from './application/use-cases/get-casting-user-context.use-case';
import { GET_PUBLIC_PROFILE_USE_CASE } from './application/interfaces/get-public-profile.use-case.interface';
import { GetPublicProfileUseCase } from './application/use-cases/get-public-profile.use-case';
import { USER_SUPPORT_APPEAL_LINK_FACTORY } from './application/interfaces/user-support-appeal-link.interface';
import { SupportAppealLinkFactory } from './infrastructure/services/support-appeal-link.factory';
import { USER_LUMEN_FACADE } from './application/interfaces/user-lumen-facade.interface';
import { UserLumenFacade } from './application/services/user-lumen.facade';
import { USER_METRICS_FACADE } from './application/interfaces/user-metrics-facade.interface';
import { UserMetricsFacade } from './application/services/user-metrics.facade';
import {
  CLAIM_USER_LUMEN_MATCH_SLOT_USE_CASE,
  FIND_ELIGIBLE_LUMEN_USERS_USE_CASE,
  FIND_USERS_SCHEDULED_FOR_LUMEN_HOUR_USE_CASE,
  GET_USER_LUMEN_SCHEDULE_USE_CASE,
  INCREMENT_USER_LUMEN_GENERATED_TODAY_USE_CASE,
  SET_USER_LUMEN_ENABLED_USE_CASE,
  UPDATE_USER_LUMEN_SCHEDULE_USE_CASE,
} from './application/interfaces/user-lumen.use-cases.interface';
import {
  ClaimUserLumenMatchSlotUseCase,
  FindEligibleLumenUsersUseCase,
  FindUsersScheduledForLumenHourUseCase,
  GetUserLumenScheduleUseCase,
  IncrementUserLumenGeneratedTodayUseCase,
  SetUserLumenEnabledUseCase,
  UpdateUserLumenScheduleUseCase,
} from './application/use-cases/user-lumen-scheduling.use-cases';
import { SystemSettingsModule } from '../system-settings/system-settings.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: BlockedRelationshipSchemaClass.name, schema: BlockedRelationshipSchema },
    ]),
    HttpModule,
    SystemSettingsModule,
  ],
  controllers: [
    AuthController,
    KycController,
    HandoffController,
    ProfileController,
    SecurityController,
    BlockedUsersController,
  ],
  providers: [
    // Shared Services & Guards
    JwtAuthGuard,
    HandoffGateway,
    OpenRouterAiService,
    UserBannedListener,
    UserSuspendedListener,
    {
      provide: REDIS_CLIENT,
      useFactory: () => {
        return new Redis(EnvConfig.redis.uri);
      },
    },
    {
      provide: S3_CLIENT,
      useFactory: () => {
        const region = EnvConfig.aws.region;
        const accessKeyId = EnvConfig.aws.accessKeyId;
        const secretAccessKey = EnvConfig.aws.secretAccessKey;

        if (!region || !accessKeyId || !secretAccessKey) {
          throw new DomainException(ErrorCode.INVALID_CREDENTIALS, USER_ERROR_MESSAGES.MISSING_AWS_CREDENTIALS);
        }

        return new S3Client({
          region,
          credentials: { accessKeyId, secretAccessKey },
          maxAttempts: 2,
        });
      },
    },
    { provide: USER_REPOSITORY, useClass: UserRepository },
    { provide: OTP_SERVICE, useClass: RedisOtpService },
    { provide: LOGIN_ATTEMPTS_SERVICE, useClass: RedisLoginAttemptsService },
    { provide: USER_SESSION_SERVICE, useClass: UserRedisSessionService },
    { provide: GENERATE_HANDOFF_SESSION_USE_CASE, useClass: GenerateHandoffSessionUseCase },
    { provide: COMPLETE_HANDOFF_SESSION_USE_CASE, useClass: CompleteHandoffSessionUseCase },
    { provide: CANCEL_HANDOFF_SESSION_USE_CASE, useClass: CancelHandoffSessionUseCase },
    { provide: LOGIN_USER_USE_CASE, useClass: LoginUserUseCase },
    { provide: REFRESH_TOKEN_USE_CASE, useClass: RefreshTokenUseCase },
    { provide: LOGOUT_USE_CASE, useClass: LogoutUseCase },
    { provide: REGISTER_USER_USE_CASE, useClass: RegisterUserUseCase },
    { provide: GOOGLE_AUTH_SERVICE, useClass: GoogleAuthService },
    { provide: SUBMIT_KYC_DOCUMENT_USE_CASE, useClass: SubmitKycDocumentUseCase },
    { provide: SUBMIT_LIVE_SELFIE_USE_CASE, useClass: SubmitLiveSelfieUseCase },
    { provide: VALIDATE_HANDOFF_USE_CASE, useClass: ValidateHandoffUseCase },
    { provide: VERIFY_OTP_USE_CASE, useClass: VerifyOtpUseCase },
    { provide: RESEND_OTP_USE_CASE, useClass: ResendOtpUseCase },
    { provide: FORGOT_PASSWORD_USE_CASE, useClass: ForgotPasswordUseCase },
    { provide: RESET_PASSWORD_USE_CASE, useClass: ResetPasswordUseCase },
    { provide: GOOGLE_LOGIN_USE_CASE, useClass: GoogleLoginUseCase },
    { provide: KYC_HASH_SERVICE, useClass: KycHashService },
    { provide: PKI_VERIFICATION_SERVICE, useClass: AadhaarPkiService },
    { provide: HANDOFF_SERVICE, useClass: RedisHandoffService },
    { provide: HANDOFF_NOTIFICATION_SERVICE, useExisting: HandoffGateway },
    { provide: BIOMETRIC_SERVICE, useClass: HttpBiometricService },
    { provide: STORAGE_SERVICE, useClass: S3StorageService },
    { provide: SUBMIT_LIVENESS_CHECK_USE_CASE, useClass: SubmitLivenessCheckUseCase },
    { provide: SUBMIT_FINAL_VERIFICATION_USE_CASE, useClass: SubmitFinalVerificationUseCase },
    { provide: RESET_KYC_FOR_RESUBMISSION_USE_CASE, useClass: ResetKycForResubmissionUseCase },
    { provide: UPDATE_PERSONA_USE_CASE, useClass: UpdatePersonaUseCase },
    { provide: UPDATE_LIFESTYLE_USE_CASE, useClass: UpdateLifeStyleUseCase },
    { provide: UPDATE_PREFERENCES_USE_CASE, useClass: UpdatePreferencesUseCase },
    { provide: AI_SERVICE, useClass: OpenRouterAiService },
    { provide: GENERATE_BIO_USE_CASE, useClass: GenerateBioUseCase },
    { provide: SAVE_BIO_USE_CASE, useClass: SaveBioUseCase },
    { provide: UPDATE_FULL_PROFILE_USE_CASE, useClass: UpdateFullProfileUseCase },
    { provide: UPDATE_MEDICAL_RECORD_USE_CASE, useClass: UpdateMedicalRecordUseCase },
    { provide: UPDATE_PRIVACY_SETTINGS_USE_CASE, useClass: UpdatePrivacySettingsUseCase },
    { provide: UPLOAD_PROFILE_PHOTO_USE_CASE, useClass: UploadProfilePhotoUseCase },
    { provide: SET_PRIMARY_PHOTO_USE_CASE, useClass: SetPrimaryPhotoUseCase },
    { provide: REMOVE_PROFILE_PHOTO_USE_CASE, useClass: RemoveProfilePhotoUseCase },
    { provide: UPDATE_FULL_PREFERENCES_USE_CASE, useClass: UpdateFullPreferencesUseCase },
    {
      provide: HTTP_CLIENT,
      useExisting: HttpService,
    },
    {
      provide: USER_APP_CONFIG,
      useValue: {
        frontendUrl: EnvConfig.app.frontendUrl,
        sessionTtlSeconds: EnvConfig.jwt.refreshExpirationSeconds,
      },
    },
    { provide: SUSPEND_USER_USE_CASE, useClass: SuspendUserUseCase },
    { provide: UNSUSPEND_USER_USE_CASE, useClass: UnsuspendUserUseCase },
    { provide: BAN_USER_USE_CASE, useClass: BanUserUseCase },
    { provide: UNBAN_USER_USE_CASE, useClass: UnbanUserUseCase },
    { provide: MARK_CASTING_COMPLETE_USE_CASE, useClass: MarkCastingCompleteUseCase },
    { provide: GET_ADMIN_USERS_USE_CASE, useClass: GetAdminUsersUseCase },
    { provide: GET_ADMIN_USER_BY_ID_USE_CASE, useClass: GetAdminUserByIdUseCase },
    { provide: GET_ADMIN_USER_DETAIL_BY_ID_USE_CASE, useClass: GetAdminUserDetailByIdUseCase },
    { provide: GET_USER_DASHBOARD_METRICS_USE_CASE, useClass: GetUserDashboardMetricsUseCase },
    { provide: GET_CASTING_USER_CONTEXT_USE_CASE, useClass: GetCastingUserContextUseCase },
    { provide: USER_MANAGEMENT_FACADE, useClass: UserManagementFacade },
    { provide: USER_METRICS_FACADE, useClass: UserMetricsFacade },
    { provide: CASTING_USER_FACADE, useClass: CastingUserFacade },
    { provide: MEDIA_FACADE, useClass: MediaFacade },
    { provide: GET_PROFILE_USE_CASE, useClass: GetProfileUseCase },
    { provide: REQUEST_SECURITY_OTP_USE_CASE, useClass: RequestSecurityOtpUseCase },
    { provide: UPDATE_SECURITY_PASSWORD_USE_CASE, useClass: UpdateSecurityPasswordUseCase },
    { provide: INITIATE_EMAIL_CHANGE_USE_CASE, useClass: InitiateEmailChangeUseCase },
    { provide: CONFIRM_EMAIL_CHANGE_USE_CASE, useClass: ConfirmEmailChangeUseCase },
    { provide: DEACTIVATE_ACCOUNT_USE_CASE, useClass: DeactivateAccountUseCase },
    { provide: DELETE_ACCOUNT_USE_CASE, useClass: DeleteAccountUseCase },
    { provide: GET_ACTIVE_SESSIONS_USE_CASE, useClass: GetActiveSessionsUseCase },
    { provide: REVOKE_SESSION_USE_CASE, useClass: RevokeSessionUseCase },
    { provide: REVOKE_OTHER_SESSIONS_USE_CASE, useClass: RevokeOtherSessionsUseCase },
    { provide: BLOCKED_RELATIONSHIP_REPOSITORY, useClass: BlockedRelationshipRepository },
    { provide: BLOCK_USER_USE_CASE, useClass: BlockUserUseCase },
    { provide: UNBLOCK_USER_USE_CASE, useClass: UnblockUserUseCase },
    { provide: GET_BLOCKED_USERS_USE_CASE, useClass: GetBlockedUsersUseCase },
    { provide: GET_PUBLIC_PROFILE_USE_CASE, useClass: GetPublicProfileUseCase },
    { provide: PUBLIC_PROFILE_FACADE, useClass: PublicProfileFacade },
    { provide: UPDATE_USER_TIMEZONE_USE_CASE, useClass: UpdateUserTimezoneUseCase },
    { provide: USER_SUPPORT_APPEAL_LINK_FACTORY, useClass: SupportAppealLinkFactory },
    { provide: GET_USER_LUMEN_SCHEDULE_USE_CASE, useClass: GetUserLumenScheduleUseCase },
    { provide: FIND_ELIGIBLE_LUMEN_USERS_USE_CASE, useClass: FindEligibleLumenUsersUseCase },
    { provide: FIND_USERS_SCHEDULED_FOR_LUMEN_HOUR_USE_CASE, useClass: FindUsersScheduledForLumenHourUseCase },
    { provide: UPDATE_USER_LUMEN_SCHEDULE_USE_CASE, useClass: UpdateUserLumenScheduleUseCase },
    { provide: CLAIM_USER_LUMEN_MATCH_SLOT_USE_CASE, useClass: ClaimUserLumenMatchSlotUseCase },
    { provide: INCREMENT_USER_LUMEN_GENERATED_TODAY_USE_CASE, useClass: IncrementUserLumenGeneratedTodayUseCase },
    { provide: SET_USER_LUMEN_ENABLED_USE_CASE, useClass: SetUserLumenEnabledUseCase },
    { provide: USER_LUMEN_FACADE, useClass: UserLumenFacade },
    AdminPhotoReviewListener,
    AdminKycReviewListener,
  ],
  exports: [
    USER_MANAGEMENT_FACADE,
    USER_METRICS_FACADE,
    CASTING_USER_FACADE,
    MEDIA_FACADE,
    PUBLIC_PROFILE_FACADE,
    USER_SESSION_SERVICE,
    USER_LUMEN_FACADE,
  ],
})
export class UserModule {}
