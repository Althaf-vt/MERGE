jest.mock('@nestjs/event-emitter', () => ({ OnEvent: () => () => undefined }));

import { IEmailService } from '../../../../../shared/domain/interfaces/email-service.interface';
import { EmailVO } from '../../../../../shared/domain/value-objects/email.vo';
import { UserAggregate } from '../../../domain/entities/user.entity';
import { AuthProvider, UserStatus } from '../../../domain/enums/user.enums';
import { IUserRepository } from '../../../domain/interfaces/user-repository.interface';
import { UserBannedDomainEvent } from '../../../domain/events/user-banned.domain-event';
import { UserSuspendedDomainEvent } from '../../../domain/events/user-suspended.domain-event';
import { UserBannedListener } from '../user-banned.listener';
import { UserSuspendedListener } from '../user-suspended.listener';
import { IUserSupportAppealLinkFactory } from '../../interfaces/user-support-appeal-link.interface';

const SUPPORT_APPEAL_URL = 'https://app.example.com/support/appeal?token=signed-intake-token';
const USER_EMAIL = 'appeal-user@example.com';

function createUser(): UserAggregate {
  return new UserAggregate({
    id: 'user-1',
    email: new EmailVO(USER_EMAIL),
    authProvider: AuthProvider.EMAIL,
    isEmailVerified: true,
    accountStatus: UserStatus.ACTIVE,
    kycCompleted: false,
    onboardingStep: 1,
    onboardingCompleted: false,
    profileCompleted: false,
    castingDirectorCompleted: false,
    lumenEnabled: true,
    dailyMatchHours: [],
    lumenRecommendationGeneratedToday: 0,
    lastLumenReset: new Date(),
  });
}

function createEmailService(): IEmailService {
  return {
    sendSupportSupervisorAlertEmail: jest.fn().mockResolvedValue(undefined),
    sendSupportOtpEmail: jest.fn().mockResolvedValue(undefined),
    sendSupportTicketCreatedEmail: jest.fn().mockResolvedValue(undefined),
    sendSupportTicketReplyEmail: jest.fn().mockResolvedValue(undefined),
    sendSupportTicketResolvedEmail: jest.fn().mockResolvedValue(undefined),
    sendOtpEmail: jest.fn().mockResolvedValue(undefined),
    sendAdminResetOtpEmail: jest.fn().mockResolvedValue(undefined),
    sendAdminInviteEmail: jest.fn().mockResolvedValue(undefined),
    sendBanNotificationEmail: jest.fn().mockResolvedValue(undefined),
    sendSuspensionNotificationEmail: jest.fn().mockResolvedValue(undefined),
  };
}

function createUserRepository(user: UserAggregate): IUserRepository {
  return {
    findById: jest.fn().mockResolvedValue(user),
    create: jest.fn(),
    update: jest.fn(),
    findByEmail: jest.fn(),
    findByDocumentHash: jest.fn(),
    findByIds: jest.fn(),
    addLivenessResult: jest.fn(),
    saveLivenessUpdate: jest.fn(),
    findAllPaginated: jest.fn(),
    findEligibleLumenUsers: jest.fn(),
    findUserIdsScheduledForLumenHour: jest.fn(),
    updateLumenSchedule: jest.fn(),
    claimLumenMatchSlot: jest.fn(),
    incrementLumenGeneratedToday: jest.fn(),
  };
}

describe('User appeal notification listeners', () => {
  it('creates an intake appeal link through the application port for ban emails', async () => {
    const user = createUser();
    const repository = createUserRepository(user);
    const emailService = createEmailService();
    const createAppealLink = jest.fn().mockReturnValue(SUPPORT_APPEAL_URL);
    const sendBanNotificationEmail = jest.fn().mockResolvedValue(undefined);
    emailService.sendBanNotificationEmail = sendBanNotificationEmail;
    const appealLinks: IUserSupportAppealLinkFactory = {
      createIntakeAppealLink: createAppealLink,
    };
    const listener = new UserBannedListener(repository, emailService, appealLinks);

    await listener.handle(new UserBannedDomainEvent(user.id ?? '', 'Policy violation'));

    expect(createAppealLink).toHaveBeenCalledWith(USER_EMAIL);
    expect(sendBanNotificationEmail).toHaveBeenCalledWith(USER_EMAIL, 'Policy violation', SUPPORT_APPEAL_URL);
  });

  it('creates an intake appeal link through the application port for suspension emails', async () => {
    const user = createUser();
    const repository = createUserRepository(user);
    const emailService = createEmailService();
    const createAppealLink = jest.fn().mockReturnValue(SUPPORT_APPEAL_URL);
    const sendSuspensionNotificationEmail = jest.fn().mockResolvedValue(undefined);
    emailService.sendSuspensionNotificationEmail = sendSuspensionNotificationEmail;
    const appealLinks: IUserSupportAppealLinkFactory = {
      createIntakeAppealLink: createAppealLink,
    };
    const listener = new UserSuspendedListener(repository, emailService, appealLinks);
    const suspendedUntil = new Date('2027-01-01T00:00:00.000Z');

    await listener.handle(new UserSuspendedDomainEvent(user.id ?? '', 'Policy review', suspendedUntil));

    expect(createAppealLink).toHaveBeenCalledWith(USER_EMAIL);
    expect(sendSuspensionNotificationEmail).toHaveBeenCalledWith(
      USER_EMAIL,
      'Policy review',
      suspendedUntil,
      SUPPORT_APPEAL_URL,
    );
  });
});
