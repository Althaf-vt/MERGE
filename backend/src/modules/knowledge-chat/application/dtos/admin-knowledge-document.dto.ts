import { IsIn, IsISO8601, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { KNOWLEDGE_AUDIENCE_VALUES } from '../../domain/constants/knowledge-chat.constant';
import {
  KnowledgeAudience,
  KnowledgeDocumentStatus,
  KnowledgePendingOperationType,
} from '../../domain/interfaces/knowledge-catalog.types';
import { KNOWLEDGE_UPLOAD_LIMITS } from '../../domain/constants/knowledge-document-management.constant';

export class UploadKnowledgeDocumentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(KNOWLEDGE_UPLOAD_LIMITS.MAX_TITLE_LENGTH)
  title: string;

  @IsIn(KNOWLEDGE_AUDIENCE_VALUES)
  audience: KnowledgeAudience;

  @IsString()
  @IsNotEmpty()
  requiredAccessGroup: string;

  @IsOptional()
  @IsISO8601()
  effectiveFrom?: string;

  @IsOptional()
  @IsISO8601()
  effectiveUntil?: string;

  @IsOptional()
  @IsString()
  @MaxLength(KNOWLEDGE_UPLOAD_LIMITS.MAX_OPERATION_KEY_LENGTH)
  operationKey?: string;
}

export class KnowledgeDocumentOperationDto {
  @IsOptional()
  @IsString()
  @MaxLength(KNOWLEDGE_UPLOAD_LIMITS.MAX_OPERATION_KEY_LENGTH)
  operationKey?: string;
}

export class DeleteKnowledgeDocumentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(KNOWLEDGE_UPLOAD_LIMITS.MAX_TITLE_LENGTH)
  confirmTitle: string;

  @IsOptional()
  @IsString()
  @MaxLength(KNOWLEDGE_UPLOAD_LIMITS.MAX_OPERATION_KEY_LENGTH)
  operationKey?: string;
}

export class KnowledgePendingOperationDto {
  operationId: string;
  type: KnowledgePendingOperationType;
  targetRevision: number;
  targetBuildId: string;
  startedAt: string;
}

export class KnowledgeDocumentItemDto {
  documentId: string;
  title: string;
  audience: KnowledgeAudience;
  requiredAccessGroup: string;
  effectiveFrom: string | null;
  effectiveUntil: string | null;
  contentRevision: number;
  activeBuildId: string | null;
  activeProfileId: string | null;
  pendingOperation: KnowledgePendingOperationDto | null;
  status: KnowledgeDocumentStatus;
  updatedAt: string;
  updatedByAdminId: string;
}

export class KnowledgeDocumentOperationAcceptedDto {
  documentId: string;
  operationId: string;
  status: KnowledgeDocumentStatus;
}
