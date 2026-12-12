import { SupportTicket } from '../../../domain/entities/support-ticket.entity';
import { SubmissionChannel } from '../../../domain/enums/support.enums';
import { SupportTicketPersistenceMapper } from '../mappers/support-ticket-persistence.mapper';

describe('SupportTicketPersistenceMapper create serialization', () => {
  it('persists a preassigned ticket ID only on create, never in update fields', () => {
    const ticket = SupportTicket.create({
      id: '0123456789abcdef01234567',
      ticketCode: 'MRG-TKT-PREASSIGNED',
      userId: 'user-1',
      requesterEmail: 'user@example.com',
      submissionChannel: SubmissionChannel.AUTHENTICATED_IN_APP,
      idempotencyKey: 'request-key',
      subject: 'Sign-in problem',
      description: 'I cannot sign in.',
    });

    expect(SupportTicketPersistenceMapper.toCreatePersistence(ticket)).toHaveProperty('_id', ticket.id);
    expect(SupportTicketPersistenceMapper.toPersistence(ticket)).not.toHaveProperty('_id');
    expect(SupportTicketPersistenceMapper.toOptimisticUpdateFields(ticket)).not.toHaveProperty('_id');
  });
});
