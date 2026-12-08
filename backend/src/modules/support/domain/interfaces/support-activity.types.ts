import { SupportActivityType, SupportSenderType } from '../enums/support.enums';

export type SupportActivityMetadata = Record<string, string | number | boolean | null>;

export interface SupportTicketActivityProps {
  id?: string;
  ticketId: string;
  activityType: SupportActivityType;
  actorType: SupportSenderType;
  actorId: string | null;
  summary: string;
  capacityOverridden: boolean;
  metadata: SupportActivityMetadata;
  createdAt: Date;
}

export interface SupportTicketActivitySnapshot {
  id?: string;
  ticketId: string;
  activityType: SupportActivityType;
  actorType: SupportSenderType;
  actorId: string | null;
  summary: string;
  capacityOverridden: boolean;
  metadata: SupportActivityMetadata;
  createdAt: Date;
}

export interface CreateSupportTicketActivityParams {
  ticketId: string;
  activityType: SupportActivityType;
  actorType: SupportSenderType;
  actorId?: string | null;
  summary: string;
  capacityOverridden?: boolean;
  metadata?: SupportActivityMetadata;
  now?: Date;
}
