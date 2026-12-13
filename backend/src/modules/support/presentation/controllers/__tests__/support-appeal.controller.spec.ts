import 'reflect-metadata';
import { Readable } from 'node:stream';
import { ErrorCode } from '../../../../../shared/domain/enums/error-code.enum';
import {
  CreateAppealSupportTicketDto,
  RequestSupportAppealOtpDto,
  VerifySupportAppealOtpDto,
} from '../../../application/dtos/create-support-ticket.dto';
import { ReplySupportTicketDto } from '../../../application/dtos/support-ticket-action.dto';
import { SupportMessage } from '../../../domain/entities/support-message.entity';
import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SubmissionChannel, SupportMessageVisibility, SupportSenderType } from '../../../domain/enums/support.enums';
import { SUPPORT_ATTACHMENT_STORAGE } from '../../../domain/constants/support.constants';
import { SupportMessageDtoMapper } from '../../../application/mappers/support-message-dto.mapper';
import { SupportTicketDtoMapper } from '../../../application/mappers/support-ticket-dto.mapper';
import { SupportAppealController } from '../support-appeal.controller';

describe('SupportAppealController', () => {
  const ticketCode = 'MRG-TKT-APPEAL-CONTROLLER';
  const trackingToken = 'valid-tracking-token';
  const messageId = '507f1f77bcf86cd799439012';

  function makeTicket(): SupportTicket {
    return SupportTicket.create({
      id: '507f1f77bcf86cd799439011',
      ticketCode,
      userId: null,
      requesterEmail: 'requester@example.com',
      submissionChannel: SubmissionChannel.PUBLIC_OTP,
      idempotencyKey: 'appeal-controller',
      subject: 'Appeal request',
      description: 'Please review this appeal.',
    });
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
      SupportMessage.restore({
        id: messageId,
        ticketId: ticket.id ?? '',
        visibility: SupportMessageVisibility.PUBLIC,
        senderType: SupportSenderType.USER,
        senderId: null,
        senderDisplayAlias: 'Requester',
        body: 'Additional appeal information.',
        attachments: [],
        createdAt: new Date('2026-12-13T00:00:00.000Z'),
      }),
    );
    const detailResponse = { ticket: ticketResponse, messages: [] };
    const createdResponse = { ticket: ticketResponse, trackingToken };
    const lifecycleResponse = SupportTicketDtoMapper.toLifecycleResult(ticket, null);
    const requestOtp = { execute: jest.fn().mockResolvedValue(undefined) };
    const verifyOtp = { execute: jest.fn().mockResolvedValue({ verified: true, appealToken: 'intake-token' }) };
    const createTicket = { execute: jest.fn().mockResolvedValue(createdResponse) };
    const getTicketDetail = { execute: jest.fn().mockResolvedValue(detailResponse) };
    const replyToTicket = { execute: jest.fn().mockResolvedValue(messageResponse) };
    const reopenTicket = { execute: jest.fn().mockResolvedValue(lifecycleResponse) };
    const presignAttachment = {
      execute: jest.fn().mockResolvedValue({
        url: 'https://signed.example/attachment',
        expiresInSeconds: SUPPORT_ATTACHMENT_STORAGE.PRESIGN_EXPIRY_SECONDS,
      }),
    };

    return {
      controller: new SupportAppealController(
        requestOtp,
        verifyOtp,
        createTicket,
        getTicketDetail,
        replyToTicket,
        reopenTicket,
        presignAttachment,
      ),
      requestOtp,
      verifyOtp,
      createTicket,
      getTicketDetail,
      replyToTicket,
      reopenTicket,
      presignAttachment,
      ticketResponse,
      createdResponse,
      messageResponse,
      detailResponse,
      lifecycleResponse,
    };
  }

  it('requests and verifies an appeal OTP through the rate-limited use cases', async () => {
    const fixture = createFixture();
    const request = new RequestSupportAppealOtpDto();
    request.email = 'requester@example.com';
    const verify = new VerifySupportAppealOtpDto();
    verify.email = request.email;
    verify.otp = '123456';
    verify.ticketCode = ticketCode;

    await fixture.controller.requestOtp(request);
    const response = await fixture.controller.verifyOtp(verify);

    expect(fixture.requestOtp.execute).toHaveBeenCalledWith({ email: request.email });
    expect(fixture.verifyOtp.execute).toHaveBeenCalledWith({
      email: request.email,
      otp: verify.otp,
      ticketCode,
    });
    expect(response.data).toEqual({ verified: true, appealToken: 'intake-token' });
  });

  it('creates an OTP-verified appeal ticket and adapts uploaded files', async () => {
    const fixture = createFixture();
    const dto = new CreateAppealSupportTicketDto();
    dto.subject = 'Appeal request';
    dto.description = 'Please review this appeal.';
    dto.email = 'requester@example.com';
    dto.otp = '123456';

    const response = await fixture.controller.createTicket('  appeal-key  ', dto, [makeUpload()]);

    expect(fixture.createTicket.execute).toHaveBeenCalledWith({
      idempotencyKey: 'appeal-key',
      content: dto,
      email: dto.email,
      otp: dto.otp,
      appealToken: undefined,
      attachments: [{ originalName: 'evidence.pdf', buffer: Buffer.from('file') }],
    });
    expect(response.data).toEqual(fixture.createdResponse);
  });

  it('rejects appeal creation without an idempotency key', async () => {
    const fixture = createFixture();

    await expect(fixture.controller.createTicket(undefined, new CreateAppealSupportTicketDto())).rejects.toMatchObject({
      code: ErrorCode.VALIDATION_FAILED,
    });
    expect(fixture.createTicket.execute).not.toHaveBeenCalled();
  });

  it('uses the tracking token header for ticket detail, reply, and reopen', async () => {
    const fixture = createFixture();
    const reply = new ReplySupportTicketDto();
    reply.body = 'Additional appeal information.';

    await fixture.controller.getTicket(ticketCode, ` ${trackingToken} `);
    await fixture.controller.replyToTicket(ticketCode, trackingToken, reply, [makeUpload()]);
    await fixture.controller.reopenTicket(ticketCode, trackingToken);

    expect(fixture.getTicketDetail.execute).toHaveBeenCalledWith(ticketCode, trackingToken);
    expect(fixture.replyToTicket.execute).toHaveBeenCalledWith({
      ticketCode,
      trackingToken,
      body: reply.body,
      attachments: [{ originalName: 'evidence.pdf', buffer: Buffer.from('file') }],
    });
    expect(fixture.reopenTicket.execute).toHaveBeenCalledWith(ticketCode, trackingToken);
  });

  it('rejects missing tracking tokens before accessing protected ticket operations', async () => {
    const fixture = createFixture();

    await expect(fixture.controller.getTicket(ticketCode, undefined)).rejects.toMatchObject({
      code: ErrorCode.TOKEN_INVALID,
    });

    expect(fixture.getTicketDetail.execute).not.toHaveBeenCalled();
  });

  it('presigns an appeal attachment with the verified tracking token', async () => {
    const fixture = createFixture();

    const response = await fixture.controller.presignAttachment(ticketCode, trackingToken, messageId, 0);

    expect(fixture.presignAttachment.execute).toHaveBeenCalledWith(ticketCode, trackingToken, messageId, 0);
    expect(response.data).toEqual({
      url: 'https://signed.example/attachment',
      expiresInSeconds: SUPPORT_ATTACHMENT_STORAGE.PRESIGN_EXPIRY_SECONDS,
    });
  });
});
