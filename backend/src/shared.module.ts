import { Global, Module } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DOMAIN_EVENT_PUBLISHER, IDomainEventPublisher } from './shared/domain/events/domain-event-publisher.interface';
import { EMAIL_SERVICE } from './shared/domain/interfaces/email-service.interface';
import { NodeMailerEmailService } from './shared/infrastructure/email/nodemailer-email.service';
import { PASSWORD_HASHER } from './shared/domain/interfaces/password-hasher.interface';
import { BcryptService } from './shared/infrastructure/security/services/bcrypt.service';
import { JwtModule } from '@nestjs/jwt';
import { TOKEN_SERVICE } from './shared/domain/interfaces/token-service.interface';
import { JwtTokenService } from './shared/infrastructure/security/services/jwt-token.service';
import { UserSessionGuard } from './shared/infrastructure/security/guards/user-session.guard';
import { JwtAuthGuard } from './shared/infrastructure/security/guards/jwt-auth.guard';
import { USER_SESSION_SERVICE } from './shared/domain/interfaces/user-session.interface';
import { UserRedisSessionService } from './shared/infrastructure/security/services/user-redis-session.service';
import { EnvConfig } from './shared/infrastructure/config/env.config';
import { SystemSettingsModule } from './modules/system-settings/system-settings.module';
import { CONFIG_ERROR_MESSAGES } from './shared/infrastructure/constants/config-errors.constant';
import { PRIVATE_S3_STORAGE_SERVICE } from './shared/domain/interfaces/private-s3-storage.interface';
import { SUPPORT_APPEAL_TOKEN_SERVICE } from './shared/domain/interfaces/support-appeal-token.interface';
import { JwtSupportAppealTokenService } from './shared/infrastructure/security/services/jwt-support-appeal-token.service';
import { PrivateS3StorageService } from './shared/infrastructure/storage/private-s3-storage.service';
import { HealthController } from './shared/presentation/controllers/health.controller';
import { HEALTH_CHECK_SERVICE } from './shared/domain/interfaces/health-check.interface';
import { MongooseHealthCheckService } from './shared/infrastructure/health/mongoose-health-check.service';
import { GET_HEALTH_USE_CASE } from './shared/application/interfaces/get-health.use-case.interface';
import { GetHealthUseCase } from './shared/application/use-cases/get-health.use-case';

@Global()
@Module({
  controllers: [HealthController],
  imports: [
    SystemSettingsModule,
    // Configures JWT support for token generation and verification.
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = EnvConfig.jwt.accessSecret;
        if (!secret) {
          throw new Error(CONFIG_ERROR_MESSAGES.JWT_ACCESS_SECRET_REQUIRED);
        }
        return { secret };
      },
    }),
  ],
  providers: [
    {
      provide: DOMAIN_EVENT_PUBLISHER,
      inject: [EventEmitter2],
      useFactory: (emitter: EventEmitter2): IDomainEventPublisher => ({
        async publish(event): Promise<void> {
          await emitter.emitAsync(event.eventName, event);
        },
      }),
    },
    { provide: PASSWORD_HASHER, useClass: BcryptService },
    { provide: TOKEN_SERVICE, useClass: JwtTokenService },
    { provide: EMAIL_SERVICE, useClass: NodeMailerEmailService },
    { provide: USER_SESSION_SERVICE, useClass: UserRedisSessionService },
    { provide: UserSessionGuard, useClass: UserSessionGuard },
    { provide: JwtAuthGuard, useClass: JwtAuthGuard },
    { provide: PRIVATE_S3_STORAGE_SERVICE, useClass: PrivateS3StorageService },
    { provide: SUPPORT_APPEAL_TOKEN_SERVICE, useClass: JwtSupportAppealTokenService },
    { provide: HEALTH_CHECK_SERVICE, useClass: MongooseHealthCheckService },
    { provide: GET_HEALTH_USE_CASE, useClass: GetHealthUseCase },
  ],
  exports: [
    DOMAIN_EVENT_PUBLISHER,
    PASSWORD_HASHER,
    EMAIL_SERVICE,
    TOKEN_SERVICE,
    USER_SESSION_SERVICE,
    UserSessionGuard,
    JwtAuthGuard,
    JwtModule,
    PRIVATE_S3_STORAGE_SERVICE,
    SUPPORT_APPEAL_TOKEN_SERVICE,
    HEALTH_CHECK_SERVICE,
    GET_HEALTH_USE_CASE,
  ],
})
export class SharedModule {}
