import { SendMailOptions } from 'nodemailer';
import { SUPPORT_SUPERVISOR_ALERT_EMAIL } from '../constants/support-supervisor-alert-email.constant';
import { NodeMailerEmailService } from '../nodemailer-email.service';

const mockSendMail = jest.fn<Promise<unknown>, [SendMailOptions]>();
jest.mock('nodemailer', () => ({ createTransport: () => ({ sendMail: mockSendMail }) }));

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
    const env = { ...process.env, APP_URL: frontendOrigin };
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
});
