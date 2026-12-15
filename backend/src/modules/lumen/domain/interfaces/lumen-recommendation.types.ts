import { LumenRecommendationStatus } from '../enums/lumen.enums';

export interface LumenRecommendationProps {
  id?: string;
  recommendationCode: string;
  userId: string;
  candidateId: string;
  matchScore: number;
  assessment: string;
  compatibilityHighlights: string[];
  selectionReasons: string[];
  alignmentAreas: string[];
  initialDraftMessage: string | null;
  aiFallbackUsed: boolean;
  modelUsed: string;
  status: LumenRecommendationStatus;
  finalSentMessage: string | null;
  draftEdited: boolean;
  resultingConnectionId: string | null;
  isInstantMatch: boolean;
  actedAt: Date | null;
  expiresAt: Date;
  scheduledForLocalDate: string;
  scheduledUtcHour: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface LumenRecommendationSnapshot {
  id?: string;
  recommendationCode: string;
  userId: string;
  candidateId: string;
  matchScore: number;
  assessment: string;
  compatibilityHighlights: string[];
  selectionReasons: string[];
  alignmentAreas: string[];
  initialDraftMessage: string | null;
  aiFallbackUsed: boolean;
  modelUsed: string;
  status: LumenRecommendationStatus;
  finalSentMessage: string | null;
  draftEdited: boolean;
  resultingConnectionId: string | null;
  isInstantMatch: boolean;
  actedAt: Date | null;
  expiresAt: Date;
  scheduledForLocalDate: string;
  scheduledUtcHour: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ApproveLumenRecommendationInput {
  finalSentMessage: string | null;
  resultingConnectionId: string | null;
  isInstantMatch: boolean;
  actedAt?: Date;
}
