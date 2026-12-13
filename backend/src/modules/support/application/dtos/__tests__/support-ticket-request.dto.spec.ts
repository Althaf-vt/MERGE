import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import {
  CreateAppealSupportTicketDto,
  CreateSupportTicketDto,
  VerifySupportAppealOtpDto,
} from '../create-support-ticket.dto';
import {
  AdminReplySupportTicketDto,
  AssignSupportTicketDto,
  ReopenSupportTicketDto,
} from '../support-ticket-action.dto';
import {
  AdminSupportOperationalMetricsQueryDto,
  AdminSupportTicketQueryDto,
  SupportTicketQueryDto,
} from '../support-ticket-query.dto';

function validateDto<T extends object>(dto: new () => T, payload: object) {
  return validateSync(plainToInstance(dto, payload), { whitelist: true, forbidNonWhitelisted: true });
}

describe('Support request DTOs', () => {
  it('validates ticket intake shape, trims boundary strings, and rejects extra fields', () => {
    const request = plainToInstance(CreateSupportTicketDto, {
      subject: '  Login issue  ',
      description: '  Unable to sign in.  ',
      hintCategory: 'ACCOUNT_ACCESS',
    });

    expect(request.subject).toBe('Login issue');
    expect(request.description).toBe('Unable to sign in.');
    expect(validateSync(request)).toHaveLength(0);
    expect(
      validateDto(CreateSupportTicketDto, {
        subject: 'Login issue',
        description: 'Details',
        hintCategory: 'UNKNOWN_CATEGORY',
      }),
    ).not.toHaveLength(0);
    expect(
      validateDto(CreateSupportTicketDto, {
        subject: 'Login issue',
        description: 'Details',
        untrusted: 'value',
      }),
    ).not.toHaveLength(0);
  });

  it('accepts either email OTP or signed appeal token, and rejects incomplete verification', () => {
    const emailOtp = {
      subject: 'Appeal',
      description: 'Please review this decision.',
      email: '  USER@example.com ',
      otp: '123456',
    };
    const token = {
      subject: 'Appeal',
      description: 'Please review this decision.',
      appealToken: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2ln',
    };

    expect(validateDto(CreateAppealSupportTicketDto, emailOtp)).toHaveLength(0);
    expect(validateDto(CreateAppealSupportTicketDto, token)).toHaveLength(0);
    expect(
      validateDto(CreateAppealSupportTicketDto, {
        subject: 'Appeal',
        description: 'Please review this decision.',
        email: 'user@example.com',
      }),
    ).not.toHaveLength(0);
    expect(
      validateDto(CreateAppealSupportTicketDto, {
        subject: 'Appeal',
        description: 'Please review this decision.',
        appealToken: 123,
      }),
    ).not.toHaveLength(0);
    expect(validateDto(VerifySupportAppealOtpDto, { email: 'user@example.com', otp: '12345a' })).not.toHaveLength(0);
  });

  it('accepts an optional ticket code for OTP access recovery and validates its value', () => {
    const verification = plainToInstance(VerifySupportAppealOtpDto, {
      email: ' USER@example.com ',
      otp: '123456',
      ticketCode: ' MRG-TKT-OTP-RECOVERY ',
    });

    expect(verification.email).toBe('user@example.com');
    expect(verification.ticketCode).toBe('MRG-TKT-OTP-RECOVERY');
    expect(validateSync(verification)).toHaveLength(0);
    expect(validateDto(VerifySupportAppealOtpDto, { email: 'user@example.com', otp: '123456' })).toHaveLength(0);
    expect(
      validateDto(VerifySupportAppealOtpDto, {
        email: 'user@example.com',
        otp: '123456',
        ticketCode: '',
      }),
    ).not.toHaveLength(0);
    expect(
      validateDto(VerifySupportAppealOtpDto, {
        email: 'user@example.com',
        otp: '123456',
        ticketCode: null,
      }),
    ).not.toHaveLength(0);
    expect(
      validateDto(VerifySupportAppealOtpDto, {
        email: 'user@example.com',
        otp: '123456',
        ticketCode: 123,
      }),
    ).not.toHaveLength(0);
  });

  it('transforms pagination query values and validates admin queue filters', () => {
    const userQuery = plainToInstance(SupportTicketQueryDto, { page: '2', limit: '25' });
    const adminQuery = plainToInstance(AdminSupportTicketQueryDto, {
      view: 'ESCALATED_SAFETY',
      priority: 'P0',
      slaDueBefore: '2026-12-12T10:00:00.000Z',
    });

    expect(userQuery.page).toBe(2);
    expect(userQuery.limit).toBe(25);
    expect(validateSync(userQuery)).toHaveLength(0);
    expect(adminQuery.view).toBe('ESCALATED_SAFETY');
    expect(adminQuery.slaDueBefore).toBeInstanceOf(Date);
    expect(validateSync(adminQuery)).toHaveLength(0);
    expect(validateDto(AdminSupportTicketQueryDto, { view: 'UNKNOWN' })).not.toHaveLength(0);
  });

  it('requires an assignment reason for capacity overrides and rejects fields on bodyless reopen', () => {
    expect(validateDto(AssignSupportTicketDto, { assigneeId: 'admin-1', capacityOverridden: true })).not.toHaveLength(
      0,
    );
    expect(
      validateDto(AssignSupportTicketDto, {
        assigneeId: 'admin-1',
        capacityOverridden: true,
        reason: '  Emergency coverage  ',
      }),
    ).toHaveLength(0);
    expect(validateDto(ReopenSupportTicketDto, { status: 'OPEN' })).not.toHaveLength(0);
  });

  it('validates admin reply visibility and transforms required metrics dates', () => {
    expect(
      validateDto(AdminReplySupportTicketDto, {
        body: '  We are reviewing this.  ',
        visibility: 'INTERNAL_NOTE',
      }),
    ).toHaveLength(0);
    expect(validateDto(AdminReplySupportTicketDto, { body: 'Message', visibility: 'PRIVATE' })).not.toHaveLength(0);

    const query = plainToInstance(AdminSupportOperationalMetricsQueryDto, {
      from: '2026-12-01T00:00:00.000Z',
      to: '2026-12-13T00:00:00.000Z',
    });
    expect(query.from).toBeInstanceOf(Date);
    expect(query.to).toBeInstanceOf(Date);
    expect(validateSync(query)).toHaveLength(0);
    expect(validateDto(AdminSupportOperationalMetricsQueryDto, { from: 'invalid', to: '2026-12-13' })).not.toHaveLength(
      0,
    );
  });
});
