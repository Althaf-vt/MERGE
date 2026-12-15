import { LumenActivityEventType } from '../enums/lumen.enums';

export type LumenActivityMetadataValue = string | number | boolean | null;

export type LumenActivityMetadata = Record<string, LumenActivityMetadataValue>;

export interface LumenActivityLogProps {
  id?: string;
  userId: string;
  candidateId: string | null;
  eventType: LumenActivityEventType;
  metadata: LumenActivityMetadata;
  createdAt?: Date;
}

export interface LumenActivityLogSnapshot {
  id?: string;
  userId: string;
  candidateId: string | null;
  eventType: LumenActivityEventType;
  metadata: LumenActivityMetadata;
  createdAt?: Date;
}
