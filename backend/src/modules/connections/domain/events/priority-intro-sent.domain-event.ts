import { DomainEvent } from '../../../../shared/domain/events/domain-events.interface';
import { CONNECTION_DOMAIN_EVENTS } from '../constants/connection.constants';

export class PriorityIntroSentDomainEvent implements DomainEvent {
  public readonly occuredOn: Date = new Date();
  public readonly eventName: string = CONNECTION_DOMAIN_EVENTS.PRIORITY_INTRO_SENT;

  constructor(
    public readonly introId: string,
    public readonly senderId: string,
    public readonly recipientId: string,
    public readonly icebreakerMessage: string,
    public readonly sentAt: Date,
  ) {}
}
