import { Test } from '@nestjs/testing';
import { SupportMessage } from '../../../domain/entities/support-message.entity';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SubmissionChannel, SupportMessageVisibility, SupportSenderType } from '../../../domain/enums/support.enums';
import { SUPPORT_TICKET_REPOSITORY } from '../../../domain/interfaces/support-ticket-repository.interface';
import { SupportMessageDtoMapper } from '../../mappers/support-message-dto.mapper';
import { SupportTicketDtoMapper } from '../../mappers/support-ticket-dto.mapper';
import { SUPPORT_MESSAGE_REPLY_CORE_SERVICE } from '../../interfaces/support-message-reply-core.interface';
import { REOPEN_SUPPORT_TICKET_USE_CASE } from '../../interfaces/reopen-support-ticket.use-case.interface';
import { ReopenUserSupportTicketUseCase } from '../reopen-user-support-ticket.use-case';
import { ReplyUserSupportTicketUseCase } from '../reply-user-support-ticket.use-case';

describe('User support ticket reply and reopen use cases', () => {
  const ticketId = '507f1f77bcf86cd799439011';

  function makeTicket(userId = 'user-1'): SupportTicket {
    const ticket = SupportTicket.create({
      ticketCode: 'MRG-TKT-USER-REPLY',
      userId,
      requesterEmail: 'user@example.com',
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: `reply-${userId}`,
      subject: 'Access issue',
      description: 'Cannot sign in.',
    });
    return SupportTicket.restore({ ...ticket.toJSON(), id: ticketId });
  }

  it('posts an owned user reply as a public message through the shared reply core', async () => {
    const ticket = makeTicket();
    const tickets = { findById: jest.fn().mockResolvedValue(ticket) };
    const message = SupportMessage.create({
      ticketId,
      senderType: SupportSenderType.USER,
      senderId: 'user-1',
      visibility: SupportMessageVisibility.PUBLIC,
      body: 'Here is more information.',
    });
    const replyCore = { reply: jest.fn().mockResolvedValue(SupportMessageDtoMapper.toResponseDto(message)) };
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReplyUserSupportTicketUseCase,
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
        { provide: SUPPORT_MESSAGE_REPLY_CORE_SERVICE, useValue: replyCore },
      ],
    }).compile();

    const result = await moduleRef.get(ReplyUserSupportTicketUseCase).execute({
      userId: 'user-1',
      ticketId,
      body: 'Here is more information.',
      attachments: [{ originalName: 'evidence.pdf', buffer: Buffer.from('file') }],
    });

    expect(tickets.findById).toHaveBeenCalledWith(ticketId);
    expect(replyCore.reply).toHaveBeenCalledWith({
      ticketId,
      senderType: SupportSenderType.USER,
      senderId: 'user-1',
      visibility: SupportMessageVisibility.PUBLIC,
      body: 'Here is more information.',
      attachments: [{ originalName: 'evidence.pdf', buffer: Buffer.from('file') }],
    });
    expect(result.visibility).toBe(SupportMessageVisibility.PUBLIC);
  });

  it('does not reply to a ticket owned by another user', async () => {
    const tickets = { findById: jest.fn().mockResolvedValue(makeTicket('ticket-owner')) };
    const replyCore = { reply: jest.fn() };
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReplyUserSupportTicketUseCase,
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
        { provide: SUPPORT_MESSAGE_REPLY_CORE_SERVICE, useValue: replyCore },
      ],
    }).compile();

    await expect(
      moduleRef.get(ReplyUserSupportTicketUseCase).execute({
        userId: 'other-user',
        ticketId,
        body: 'Unauthorized reply.',
      }),
    ).rejects.toThrow();
    expect(replyCore.reply).not.toHaveBeenCalled();
  });

  it('checks ownership before delegating the 7-day reopen transition', async () => {
    const ticket = makeTicket();
    const tickets = { findById: jest.fn().mockResolvedValue(ticket) };
    const reopen = { execute: jest.fn().mockResolvedValue(SupportTicketDtoMapper.toLifecycleResult(ticket, null)) };
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReopenUserSupportTicketUseCase,
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
        { provide: REOPEN_SUPPORT_TICKET_USE_CASE, useValue: reopen },
      ],
    }).compile();

    await moduleRef.get(ReopenUserSupportTicketUseCase).execute('user-1', ticketId);

    expect(tickets.findById).toHaveBeenCalledWith(ticketId);
    expect(reopen.execute).toHaveBeenCalledWith(ticketId);
  });

  it('does not reopen another user ticket', async () => {
    const tickets = { findById: jest.fn().mockResolvedValue(makeTicket('ticket-owner')) };
    const reopen = { execute: jest.fn() };
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReopenUserSupportTicketUseCase,
        { provide: SUPPORT_TICKET_REPOSITORY, useValue: tickets },
        { provide: REOPEN_SUPPORT_TICKET_USE_CASE, useValue: reopen },
      ],
    }).compile();

    await expect(moduleRef.get(ReopenUserSupportTicketUseCase).execute('other-user', ticketId)).rejects.toThrow();
    expect(reopen.execute).not.toHaveBeenCalled();
  });
});
