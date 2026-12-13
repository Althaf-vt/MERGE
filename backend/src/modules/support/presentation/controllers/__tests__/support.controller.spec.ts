import 'reflect-metadata';
import { Readable } from 'node:stream';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import { AuthenticatedRequest } from '../../../../../shared/infrastructure/security/interfaces/authenticated-request.interface';
import { CreateSupportTicketDto } from '../../../application/dtos/create-support-ticket.dto';
import { ReplySupportTicketDto } from '../../../application/dtos/support-ticket-action.dto';
import { SupportMessage } from '../../../domain/entities/support-message.entity';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SubmissionChannel, SupportMessageVisibility, SupportSenderType } from '../../../domain/enums/support.enums';
import { SUPPORT_ATTACHMENT_STORAGE } from '../../../domain/constants/support.constants';
import { SupportMessageDtoMapper } from '../../../application/mappers/support-message-dto.mapper';
import { SupportTicketDtoMapper } from '../../../application/mappers/support-ticket-dto.mapper';
import { SupportController } from '../support.controller';

describe('SupportController', () => {
  const ticketId = '507f1f77bcf86cd799439011';
  const messageId = '507f1f77bcf86cd799439012';

  function makeTicket(): SupportTicket {
    return SupportTicket.create({
      id: ticketId,
      ticketCode: 'MRG-TKT-CONTROLLER',
      userId: 'user-1',
      requesterEmail: 'user@example.com',
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: 'controller-request',
      subject: 'Access issue',
      description: 'Cannot sign in.',
    });
  }

  function makeAuthenticatedRequest(): AuthenticatedRequest {
    return {
      user: { userId: 'user-1', email: 'user@example.com', role: 'USER' },
    } as AuthenticatedRequest;
  }

  function makeUpload(): Express.Multer.File {
    return {
      fieldname: 'attachments',
      originalname: 'evidence.pdf',
      encoding: '7bit',
      mimetype: 'application/pdf',
      size: 4,
      destination: '',
      filename: '',
      path: '',
      buffer: Buffer.from('file'),
      stream: Readable.from([]),
    };
  }

  function createFixture() {
    const ticket = makeTicket();
    const ticketResponse = SupportTicketDtoMapper.toDetailResponseDto(ticket);
    const messageResponse = SupportMessageDtoMapper.toResponseDto(
      SupportMessage.create({
        ticketId,
        visibility: SupportMessageVisibility.PUBLIC,
        senderType: SupportSenderType.USER,
        senderId: 'user-1',
        body: 'Here is more information.',
      }),
    );
    const pageResponse = { items: [], total: 0, page: 1, limit: 20, totalPages: 0 };
    const createTicket = { execute: jest.fn().mockResolvedValue(ticketResponse) };
    const getTickets = { execute: jest.fn().mockResolvedValue(pageResponse) };
    const getTicketDetail = {
      execute: jest.fn().mockResolvedValue({ ticket: ticketResponse, messages: [] }),
    };
    const replyToTicket = { execute: jest.fn().mockResolvedValue(messageResponse) };
    const reopenTicket = {
      execute: jest.fn().mockResolvedValue(SupportTicketDtoMapper.toLifecycleResult(ticket, null)),
    };
    const presignAttachment = {
      execute: jest.fn().mockResolvedValue({
        url: 'https://signed.example/attachment',
        expiresInSeconds: SUPPORT_ATTACHMENT_STORAGE.PRESIGN_EXPIRY_SECONDS,
      }),
    };
    return {
      controller: new SupportController(
        createTicket,
        getTickets,
        getTicketDetail,
        replyToTicket,
        reopenTicket,
        presignAttachment,
      ),
      createTicket,
      getTickets,
      getTicketDetail,
      replyToTicket,
      reopenTicket,
      presignAttachment,
      ticketResponse,
      messageResponse,
    };
  }

  it('creates an authenticated ticket and adapts uploaded attachments', async () => {
    const fixture = createFixture();
    const dto = new CreateSupportTicketDto();
    dto.subject = 'Access issue';
    dto.description = 'Cannot sign in.';

    const response = await fixture.controller.createTicket(makeAuthenticatedRequest(), '  request-key  ', dto, [
      makeUpload(),
    ]);

    expect(fixture.createTicket.execute).toHaveBeenCalledWith({
      userId: 'user-1',
      idempotencyKey: 'request-key',
      content: dto,
      attachments: [{ originalName: 'evidence.pdf', buffer: Buffer.from('file') }],
    });
    expect(response.data).toEqual(fixture.ticketResponse);
  });

  it('rejects ticket creation without an idempotency key before calling the use case', async () => {
    const fixture = createFixture();
    const dto = new CreateSupportTicketDto();

    await expect(fixture.controller.createTicket(makeAuthenticatedRequest(), undefined, dto)).rejects.toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
    });
    expect(fixture.createTicket.execute).not.toHaveBeenCalled();
  });

  it('passes the authenticated identity and validated page query to the list use case', async () => {
    const fixture = createFixture();
    const query = { page: 1, limit: 20 } as const;

    const response = await fixture.controller.getTickets(makeAuthenticatedRequest(), query);

    expect(fixture.getTickets.execute).toHaveBeenCalledWith('user-1', query);
    expect(response.data).toEqual({ items: [], total: 0, page: 1, limit: 20, totalPages: 0 });
  });

  it('delegates ticket detail, reply, and reopen operations with the authenticated user ID', async () => {
    const fixture = createFixture();
    const dto = new ReplySupportTicketDto();
    dto.body = 'Here is more information.';

    await fixture.controller.getTicket(makeAuthenticatedRequest(), ticketId);
    await fixture.controller.replyToTicket(makeAuthenticatedRequest(), ticketId, dto, [makeUpload()]);
    await fixture.controller.reopenTicket(makeAuthenticatedRequest(), ticketId);

    expect(fixture.getTicketDetail.execute).toHaveBeenCalledWith('user-1', ticketId);
    expect(fixture.replyToTicket.execute).toHaveBeenCalledWith({
      userId: 'user-1',
      ticketId,
      body: dto.body,
      attachments: [{ originalName: 'evidence.pdf', buffer: Buffer.from('file') }],
    });
    expect(fixture.reopenTicket.execute).toHaveBeenCalledWith('user-1', ticketId);
  });

  it('delegates attachment presigning with a parsed index and authenticated user ID', async () => {
    const fixture = createFixture();

    const response = await fixture.controller.presignAttachment(makeAuthenticatedRequest(), ticketId, messageId, 0);

    expect(fixture.presignAttachment.execute).toHaveBeenCalledWith('user-1', ticketId, messageId, 0);
    expect(response.data).toEqual({
      url: 'https://signed.example/attachment',
      expiresInSeconds: SUPPORT_ATTACHMENT_STORAGE.PRESIGN_EXPIRY_SECONDS,
    });
  });
});
