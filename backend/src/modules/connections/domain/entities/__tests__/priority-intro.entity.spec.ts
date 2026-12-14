import { DomainException } from '../../../../../shared/domain/exceptions/domain.exception';
import { CONNECTION_DOMAIN_EVENTS } from '../../constants/connection.constants';
import { PRIORITY_INTRO_CONSTANTS } from '../../constants/priority-intro.constants';
import { PriorityIntroSentDomainEvent } from '../../events/priority-intro-sent.domain-event';
import { PriorityIntroAggregate } from '../priority-intro.entity';

describe('PriorityIntroAggregate', () => {
  it('emits PriorityIntroSentDomainEvent when sent', () => {
    const intro = PriorityIntroAggregate.send({
      senderId: 'user-1',
      recipientId: 'user-2',
      icebreakerMessage: '  Hi! Loved your bio.  ',
    });

    expect(intro.senderId).toBe('user-1');
    expect(intro.recipientId).toBe('user-2');
    expect(intro.icebreakerMessage).toBe('Hi! Loved your bio.');
    expect(intro.domainEvents).toHaveLength(1);
    const event = intro.domainEvents[0];
    expect(event).toBeInstanceOf(PriorityIntroSentDomainEvent);
    expect(event.eventName).toBe(CONNECTION_DOMAIN_EVENTS.PRIORITY_INTRO_SENT);
  });

  it('does not emit domain events on reconstitution', () => {
    const intro = new PriorityIntroAggregate({
      id: 'intro-1',
      senderId: 'user-1',
      recipientId: 'user-2',
      icebreakerMessage: 'Hello',
    });

    expect(intro.domainEvents).toHaveLength(0);
  });

  it('rejects self-send, empty icebreaker, and oversized icebreaker', () => {
    expect(() =>
      PriorityIntroAggregate.send({
        senderId: 'user-1',
        recipientId: 'user-1',
        icebreakerMessage: 'Hello',
      }),
    ).toThrow(DomainException);

    expect(() =>
      PriorityIntroAggregate.send({
        senderId: 'user-1',
        recipientId: 'user-2',
        icebreakerMessage: '   ',
      }),
    ).toThrow(DomainException);

    expect(() =>
      PriorityIntroAggregate.send({
        senderId: 'user-1',
        recipientId: 'user-2',
        icebreakerMessage: 'a'.repeat(PRIORITY_INTRO_CONSTANTS.ICEBREAKER.MAX_LENGTH + 1),
      }),
    ).toThrow(DomainException);
  });
});
