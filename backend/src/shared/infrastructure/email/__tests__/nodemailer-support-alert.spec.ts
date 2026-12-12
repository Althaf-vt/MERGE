import { SendMailOptions } from 'nodemailer';
import { SUPPORT_SUPERVISOR_ALERT_EMAIL } from '../constants/support-supervisor-alert-email.constant';
import { NodeMailerEmailService } from '../nodemailer-email.service';

const mockSendMail = jest.fn<Promise<unknown>, [SendMailOptions]>();
jest.mock('nodemailer', () => ({ createTransport: () => ({ sendMail: mockSendMail }) }));

describe('Support supervisor alert email', () => {
  const to = 'supervisor@example.com';
  const ticketReference = 'MRG-TKT-001';
  const staffPortal = 'https://staff.example.com/support';

  beforeEach(() => {
    mockSendMail.mockReset();
    jest.replaceProperty(process, 'env', {
      ...process.env,
      SUPPORT_STAFF_PORTAL_URL: staffPortal,
      SMTP_FROM: 'noreply@example.com',
      APP_NAME: 'MERGE',
    });
  });

  afterEach(() => jest.restoreAllMocks());

  it('uses no-reply and renders only the ticket reference and configured staff portal as plain text', async () => {
    mockSendMail.mockResolvedValue(undefined);
    await new NodeMailerEmailService().sendSupportSupervisorAlertEmail(to, ticketReference);

    expect(mockSendMail).toHaveBeenCalledWith({
      from: '"MERGE" <noreply@example.com>',
      to,
      subject: SUPPORT_SUPERVISOR_ALERT_EMAIL.SUBJECT,
      text: `Ticket reference: ${ticketReference}\nStaff support portal: ${staffPortal}`,
      html: undefined,
    });
  });

  it.each([undefined, 'javascript:alert(1)', 'https://name:secret@staff.example.com/support'])(
    'rejects an absent or invalid staff URL before contacting the transport',
    async (url) => {
      jest.replaceProperty(process, 'env', { ...process.env, SUPPORT_STAFF_PORTAL_URL: url });
      await expect(new NodeMailerEmailService().sendSupportSupervisorAlertEmail(to, ticketReference)).rejects.toThrow(
        SUPPORT_SUPERVISOR_ALERT_EMAIL.INVALID_STAFF_URL,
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
