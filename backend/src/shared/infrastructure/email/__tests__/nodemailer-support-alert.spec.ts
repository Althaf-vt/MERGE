import { Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { SendMailOptions } from 'nodemailer';
import { SharedModule } from '../../../../shared.module';
import {
  GENERAL_SETTINGS_FACADE,
  IGeneralSettingsFacade,
} from '../../../../modules/system-settings/application/interfaces/general-settings-facade.interface';
import {
  INotificationSettingsFacade,
  NOTIFICATION_SETTINGS_FACADE,
} from '../../../../modules/system-settings/application/interfaces/notification-settings-facade.interface';
import { DEFAULT_SYSTEM_SETTINGS } from '../../../../modules/system-settings/domain/constants/system-settings.constants';
import type {
  GeneralSettingsProps,
  NotificationSettingsProps,
} from '../../../../modules/system-settings/domain/interfaces/system-settings.types';
import { SystemSettingsModule } from '../../../../modules/system-settings/system-settings.module';
import { DOMAIN_EVENT_PUBLISHER } from '../../../domain/events/domain-event-publisher.interface';
import { EMAIL_SERVICE, IEmailService } from '../../../domain/interfaces/email-service.interface';
import { HEALTH_CHECK_SERVICE } from '../../../domain/interfaces/health-check.interface';
import { USER_SESSION_SERVICE } from '../../../domain/interfaces/user-session.interface';
import { SUPPORT_SUPERVISOR_ALERT_EMAIL } from '../constants/support-supervisor-alert-email.constant';
import { NodeMailerEmailService } from '../nodemailer-email.service';

const mockSendMail = jest.fn<Promise<unknown>, [SendMailOptions]>();
jest.mock('nodemailer', () => ({ createTransport: () => ({ sendMail: mockSendMail }) }));
jest.mock('@nestjs/event-emitter', () => ({ EventEmitter2: class {} }));
jest.mock('uuid', () => ({ v4: () => 'test-uuid' }));

const createGeneralPolicyFixture = (overrides: Partial<GeneralSettingsProps> = {}): GeneralSettingsProps => ({
  platformName: 'MERGE',
  platformDescription: 'Platform description',
  supportEmail: 'support@merge.test',
  logoUrl: '',
  faviconUrl: '',
  maintenanceMode: false,
  maintenanceMessage: '',
  helpCenterUrl: '',
  privacyPolicyUrl: '',
  termsOfServiceUrl: '',
  contactPhone: '',
  contactAddress: '',
  ...overrides,
});

const createNotificationPolicyFixture = (
  overrides: Partial<NotificationSettingsProps> = {},
): NotificationSettingsProps => ({
  pushNotificationsEnabled: true,
  emailNotificationsEnabled: true,
  recommendationRemindersEnabled: true,
  subscriptionExpiryWarningsEnabled: true,
  inactiveUserPromptDays: 7,
  templates: DEFAULT_SYSTEM_SETTINGS.notifications.templates.map((template) => ({ ...template })),
  ...overrides,
});

describe('Support supervisor alert email', () => {
  const to = 'supervisor@example.com';
  const ticketReference = 'MRG-TKT-001';
  const frontendOrigin = 'https://merge.example.com';
  const staffPortal = 'https://merge.example.com/admin/support';

  beforeEach(() => {
    mockSendMail.mockReset();
    jest.replaceProperty(process, 'env', {
      ...process.env,
      FRONTEND_URL: frontendOrigin,
      SMTP_FROM: 'noreply@example.com',
      APP_NAME: 'MERGE',
    });
  });

  afterEach(() => jest.restoreAllMocks());

  it.each([frontendOrigin, `${frontendOrigin}/`, `${frontendOrigin}/existing?query=1#section`])(
    'uses no-reply and renders the ticket reference and Support route on frontend %s',
    async (url) => {
      jest.replaceProperty(process, 'env', { ...process.env, FRONTEND_URL: url });
      mockSendMail.mockResolvedValue(undefined);
      await new NodeMailerEmailService().sendSupportSupervisorAlertEmail(to, ticketReference);

      expect(mockSendMail).toHaveBeenCalledWith({
        from: '"MERGE" <noreply@example.com>',
        to,
        subject: SUPPORT_SUPERVISOR_ALERT_EMAIL.SUBJECT,
        text: `Ticket reference: ${ticketReference}\nStaff support portal: ${staffPortal}`,
        html: undefined,
      });
    },
  );

  it('uses the existing APP_URL fallback when FRONTEND_URL is unset', async () => {
    const env: NodeJS.ProcessEnv = { ...process.env, APP_URL: frontendOrigin };
    delete env.FRONTEND_URL;
    jest.replaceProperty(process, 'env', env);
    mockSendMail.mockResolvedValue(undefined);

    await new NodeMailerEmailService().sendSupportSupervisorAlertEmail(to, ticketReference);
    expect(mockSendMail.mock.calls[0][0].text).toContain(staffPortal);
  });

  it.each(['not a url', 'javascript:alert(1)', 'https://name:secret@merge.example.com'])(
    'rejects an invalid frontend URL before contacting the transport',
    async (url) => {
      jest.replaceProperty(process, 'env', { ...process.env, FRONTEND_URL: url });
      await expect(new NodeMailerEmailService().sendSupportSupervisorAlertEmail(to, ticketReference)).rejects.toThrow(
        SUPPORT_SUPERVISOR_ALERT_EMAIL.INVALID_FRONTEND_URL,
      );
      expect(mockSendMail).not.toHaveBeenCalled();
    },
  );

  it('propagates an SMTP failure so the delivery cannot be acknowledged as sent', async () => {
    mockSendMail.mockRejectedValue(new Error('SMTP unavailable'));
    await expect(new NodeMailerEmailService().sendSupportSupervisorAlertEmail(to, ticketReference)).rejects.toThrow(
      SUPPORT_SUPERVISOR_ALERT_EMAIL.DELIVERY_FAILED,
    );
  });

  it('applies live platformName and supportEmail, escapes HTML, and omits empty support links', async () => {
    const facade = {
      getGeneralPolicy: jest.fn().mockResolvedValue(
        createGeneralPolicyFixture({
          platformName: 'Merge <Live> & "Co"',
          supportEmail: 'help@merge.test',
        }),
      ),
    } as unknown as jest.Mocked<IGeneralSettingsFacade>;
    mockSendMail.mockResolvedValue(undefined);
    const service = new NodeMailerEmailService(facade);

    await service.sendOtpEmail('user@example.com', '654321');
    const firstCall = mockSendMail.mock.calls[0][0];
    expect(firstCall.from).toBe('"Merge <Live> & "Co"" <noreply@example.com>');
    expect(firstCall.html).toContain('Merge &lt;Live&gt; &amp; &quot;Co&quot;');
    expect(firstCall.html).toContain('mailto:help@merge.test');

    facade.getGeneralPolicy.mockResolvedValueOnce(
      createGeneralPolicyFixture({
        platformName: 'CleanBrand',
        supportEmail: '   ',
      }),
    );
    await service.sendOtpEmail('user@example.com', '654321');
    const secondCall = mockSendMail.mock.calls[1][0];
    expect(secondCall.html).not.toContain('mailto:');

    facade.getGeneralPolicy.mockRejectedValueOnce(new Error('Settings unavailable'));
    await service.sendSupportSupervisorAlertEmail(to, ticketReference);
    expect(mockSendMail.mock.calls[2][0].from).toBe('"MERGE" <noreply@example.com>');
  });

  it('resolves EMAIL_SERVICE with GENERAL_SETTINGS_FACADE in SharedModule', async () => {
    jest.replaceProperty(process, 'env', {
      ...process.env,
      JWT_ACCESS_SECRET: 'test-access-secret',
      JWT_REFRESH_SECRET: 'test-refresh-secret',
    });

    const liveFacade: IGeneralSettingsFacade = {
      getGeneralPolicy: jest.fn().mockResolvedValue(
        createGeneralPolicyFixture({
          platformName: 'Live Nest Brand',
          supportEmail: 'nest-support@example.com',
        }),
      ),
    };

    const liveNotificationFacade: INotificationSettingsFacade = {
      getNotificationPolicy: jest.fn().mockResolvedValue(createNotificationPolicyFixture()),
      getTemplateByKey: jest.fn().mockResolvedValue(null),
    };

    @Module({
      providers: [
        { provide: GENERAL_SETTINGS_FACADE, useValue: liveFacade },
        { provide: NOTIFICATION_SETTINGS_FACADE, useValue: liveNotificationFacade },
      ],
      exports: [GENERAL_SETTINGS_FACADE, NOTIFICATION_SETTINGS_FACADE],
    })
    class StubSystemSettingsModule {}

    const moduleRef = await Test.createTestingModule({
      imports: [SharedModule],
    })
      .overrideModule(SystemSettingsModule)
      .useModule(StubSystemSettingsModule)
      .overrideProvider(DOMAIN_EVENT_PUBLISHER)
      .useValue({ publish: jest.fn() })
      .overrideProvider(USER_SESSION_SERVICE)
      .useValue({})
      .overrideProvider(HEALTH_CHECK_SERVICE)
      .useValue({ checkDatabase: jest.fn() })
      .compile();

    const emailService = moduleRef.get<IEmailService>(EMAIL_SERVICE);
    mockSendMail.mockResolvedValue(undefined);
    await emailService.sendOtpEmail('nest-user@example.com', '111222');

    expect(mockSendMail.mock.calls[0][0].from).toBe('"Live Nest Brand" <noreply@example.com>');
    expect(mockSendMail.mock.calls[0][0].html).toContain('mailto:nest-support@example.com');
    await moduleRef.close();
  });

  it('skips support status and supervisor alerts when emailNotificationsEnabled is false while keeping critical emails active', async () => {
    const generalFacade: IGeneralSettingsFacade = {
      getGeneralPolicy: jest.fn().mockResolvedValue(createGeneralPolicyFixture()),
    };
    const notificationFacade = {
      getNotificationPolicy: jest
        .fn()
        .mockResolvedValue(createNotificationPolicyFixture({ emailNotificationsEnabled: false })),
    } as unknown as jest.Mocked<INotificationSettingsFacade>;
    mockSendMail.mockResolvedValue(undefined);
    const service = new NodeMailerEmailService(generalFacade, notificationFacade);

    await expect(
      service.sendSupportTicketCreatedEmail('user@example.com', 'TKT-1', 'https://merge.example.com/t/1'),
    ).resolves.toBeUndefined();
    await expect(
      service.sendSupportTicketReplyEmail('user@example.com', 'TKT-1', 'https://merge.example.com/t/1'),
    ).resolves.toBeUndefined();
    await expect(
      service.sendSupportTicketResolvedEmail('user@example.com', 'TKT-1', 'https://merge.example.com/t/1'),
    ).resolves.toBeUndefined();
    await expect(service.sendSupportSupervisorAlertEmail(to, ticketReference)).resolves.toBeUndefined();
    expect(mockSendMail).not.toHaveBeenCalled();

    await service.sendOtpEmail('user@example.com', '123456');
    await service.sendAdminResetOtpEmail('admin@example.com', '654321');
    await service.sendSupportOtpEmail('user@example.com', '111222', 300);
    await service.sendAdminInviteEmail('newadmin@example.com', 'invite-token', 'Super Admin');
    await service.sendBanNotificationEmail('user@example.com', 'Policy violation');
    await service.sendSuspensionNotificationEmail('user@example.com', 'Temporary hold', new Date());
    expect(mockSendMail).toHaveBeenCalledTimes(6);

    notificationFacade.getNotificationPolicy.mockResolvedValueOnce(
      createNotificationPolicyFixture({ emailNotificationsEnabled: true }),
    );
    await service.sendSupportTicketCreatedEmail('user@example.com', 'TKT-2', 'https://merge.example.com/t/2');
    expect(mockSendMail).toHaveBeenCalledTimes(7);

    notificationFacade.getNotificationPolicy.mockRejectedValueOnce(new Error('Settings outage'));
    await service.sendSupportSupervisorAlertEmail(to, ticketReference);
    expect(mockSendMail).toHaveBeenCalledTimes(8);
  });
});
