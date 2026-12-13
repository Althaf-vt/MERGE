import { Test } from '@nestjs/testing';
import { AdminPermission } from '../../../../../shared/domain/enums/admin-rbac.enums';
import { ADMIN_SUPPORT_FACADE } from '../../../../admin/application/interfaces/admin-support-facade.interface';
import { EMAIL_SERVICE } from '../../../../../shared/domain/interfaces/email-service.interface';
import { SUPPORT_APPEAL_TOKEN_SERVICE } from '../../../../../shared/domain/interfaces/support-appeal-token.interface';
import { SUPPORT_POLICY } from '../../../domain/constants/support.constants';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SubmissionChannel, SupportMessageVisibility, TicketPriority } from '../../../domain/enums/support.enums';
import { SUPPORT_TICKET_REPOSITORY } from '../../../domain/interfaces/support-ticket-repository.interface';
import { SUPPORT_MESSAGE_REPLY_CORE_SERVICE } from '../../interfaces/support-message-reply-core.interface';
import { SUPPORT_ADMIN_REPLY_CONFIG } from '../../interfaces/admin-support-mutation.use-cases.interface';
import { ReplyAdminSupportTicketUseCase } from '../reply-admin-support-ticket.use-case';

describe('ReplyAdminSupportTicketUseCase', () => {
  const ticketId = '507f1f77bcf86cd799439011';

  function makeTicket(priority = TicketPriority.P2, userId: string | null = 'user-1'): SupportTicket {
    const ticket = SupportTicket.create({
      ticketCode: 'MRG-TKT-ADMIN-REPLY',
      userId,
      requesterEmail: 'requester@example.com',
      submissionChannel: userId === null ? SubmissionChannel.PUBLIC_OTP : SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: 'admin-reply',
      subject: 'Access issue',
      description: 'Cannot sign in.',
    });
    return SupportTicket.restore({ ...ticket.toJSON(), id: ticketId, priority });
  }

  async function createFixture(ticket: SupportTicket = makeTicket()) {
    const authorization = { isAdminAuthorizedForSupport: jest.fn().mockResolvedValue(true) };
    const tickets = { findById: jest.fn().mockResolvedValue(ticket) };
    const reply = {
      reply: jest.fn().mockResolvedValue({
        id: 'message-1',
        ticketId,
        visibility: SupportMessageVisibility.PUBLIC,
        senderType: 'ADMIN',
        senderDisplayAlias: SUPPORT_POLICY.STAFF_PUBLIC_DISPLAY_ALIAS,
        body: 'We are looking into this.',
        attachments: [],
        createdAt: new Date(),
      }),
    };
    const email = { sendSupportTicketReplyEmail: jest.fn().mockResolvedValue(undefined) };
    const appealTokens = { signToken: jest.fn().mockReturnValue('fresh-tracking-token') };
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReplyAdminSupportTicketUseCase,
        { provide: ADMIN_SUPPORT_FACADE, useValue: authorization },
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
        { provide: SUPPORT_MESSAGE_REPLY_CORE_SERVICE, useValue: reply },
        { provide: EMAIL_SERVICE, useValue: email },
        {
          provide: SUPPORT_ADMIN_REPLY_CONFIG,
          useValue: {
            supportPortalUrl: 'https://example.com/support',
            supportAppealUrl: 'https://example.com/support/appeal',
          },
        },
        { provide: SUPPORT_APPEAL_TOKEN_SERVICE, useValue: appealTokens },
      ],
    }).compile();
    return {
      useCase: moduleRef.get(ReplyAdminSupportTicketUseCase),
      authorization,
      tickets,
      reply,
      email,
      appealTokens,
    };
  }

  it('posts a public reply under the safe staff alias and emails the requester', async () => {
    const fixture = await createFixture();

    await fixture.useCase.execute({
      ticketId,
      adminId: 'admin-1',
      body: 'We are looking into this.',
      visibility: SupportMessageVisibility.PUBLIC,
    });

    expect(fixture.authorization.isAdminAuthorizedForSupport).toHaveBeenCalledWith({
      adminId: 'admin-1',
      requiredPermissions: [AdminPermission.SUPPORT_MANAGE],
    });
    expect(fixture.reply.reply).toHaveBeenCalledWith({
      ticketId,
      senderType: 'ADMIN',
      senderId: 'admin-1',
      senderDisplayAlias: 'MERGE Support',
      visibility: SupportMessageVisibility.PUBLIC,
      body: 'We are looking into this.',
      attachments: undefined,
    });
    expect(fixture.email.sendSupportTicketReplyEmail).toHaveBeenCalledWith(
      'requester@example.com',
      'MRG-TKT-ADMIN-REPLY',
      'https://example.com/support',
    );
    expect(fixture.appealTokens.signToken).not.toHaveBeenCalled();
  });

  it('issues a fresh ticket-access token for public appeal reply emails', async () => {
    const fixture = await createFixture(makeTicket(TicketPriority.P2, null));

    await fixture.useCase.execute({
      ticketId,
      adminId: 'admin-1',
      body: 'We are looking into this.',
      visibility: SupportMessageVisibility.PUBLIC,
    });

    expect(fixture.appealTokens.signToken).toHaveBeenCalledWith({
      email: 'requester@example.com',
      scope: 'TICKET_ACCESS',
      ticketCode: 'MRG-TKT-ADMIN-REPLY',
    });
    expect(fixture.email.sendSupportTicketReplyEmail).toHaveBeenCalledWith(
      'requester@example.com',
      'MRG-TKT-ADMIN-REPLY',
      'https://example.com/support/appeal?ticketCode=MRG-TKT-ADMIN-REPLY&token=fresh-tracking-token',
    );
  });

  it('adds internal notes without sending requester email', async () => {
    const fixture = await createFixture();

    await fixture.useCase.execute({
      ticketId,
      adminId: 'admin-1',
      body: 'Internal coordination note.',
      visibility: SupportMessageVisibility.INTERNAL_NOTE,
    });

    expect(fixture.reply.reply).toHaveBeenCalledWith(
      expect.objectContaining({
        visibility: SupportMessageVisibility.INTERNAL_NOTE,
        senderDisplayAlias: undefined,
      }),
    );
    expect(fixture.email.sendSupportTicketReplyEmail).not.toHaveBeenCalled();
  });

  it('requires safety-review permission for P0 tickets and rejects access before replying', async () => {
    const fixture = await createFixture(makeTicket(TicketPriority.P0));
    fixture.authorization.isAdminAuthorizedForSupport.mockResolvedValue(false);

    await expect(
      fixture.useCase.execute({
        ticketId,
        adminId: 'admin-1',
        body: 'Safety response.',
        visibility: SupportMessageVisibility.PUBLIC,
      }),
    ).rejects.toThrow();

    expect(fixture.authorization.isAdminAuthorizedForSupport).toHaveBeenCalledWith({
      adminId: 'admin-1',
      requiredPermissions: [AdminPermission.SUPPORT_MANAGE, AdminPermission.SUPPORT_SAFETY_REVIEW],
    });
    expect(fixture.reply.reply).not.toHaveBeenCalled();
    expect(fixture.email.sendSupportTicketReplyEmail).not.toHaveBeenCalled();
  });
});
