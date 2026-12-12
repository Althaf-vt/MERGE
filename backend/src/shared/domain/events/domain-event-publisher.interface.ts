import { DomainEvent } from './domain-events.interface';

export const DOMAIN_EVENT_PUBLISHER = 'DOMAIN_EVENT_PUBLISHER';

export interface IDomainEventPublisher {
  publish(event: DomainEvent): Promise<void>;
}
