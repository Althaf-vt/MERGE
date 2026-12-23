import { KnowledgeDocument } from '../../domain/entities/knowledge-document.entity';
import { KnowledgeDocumentStatus } from '../../domain/interfaces/knowledge-catalog.types';
import { KnowledgeDocumentItemDto, KnowledgeDocumentOperationAcceptedDto } from '../dtos/admin-knowledge-document.dto';

export class KnowledgeDocumentMapper {
  static toDto(entity: KnowledgeDocument): KnowledgeDocumentItemDto {
    const snapshot = entity.toSnapshot();
    return {
      documentId: snapshot.documentId,
      title: snapshot.title,
      audience: snapshot.audience,
      requiredAccessGroup: snapshot.requiredAccessGroup,
      effectiveFrom: snapshot.effectiveFrom,
      effectiveUntil: snapshot.effectiveUntil,
      contentRevision: snapshot.contentRevision,
      activeBuildId: snapshot.activeBuildId,
      activeProfileId: snapshot.activeProfileId,
      pendingOperation: snapshot.pendingOperation ? { ...snapshot.pendingOperation } : null,
      status: snapshot.status,
      updatedAt: snapshot.updatedAt,
      updatedByAdminId: snapshot.updatedByAdminId,
    };
  }

  static toDtoList(entities: readonly KnowledgeDocument[]): KnowledgeDocumentItemDto[] {
    return entities.map((entity) => KnowledgeDocumentMapper.toDto(entity));
  }

  static toOperationAcceptedDto(
    documentId: string,
    operationId: string,
    status: KnowledgeDocumentStatus,
  ): KnowledgeDocumentOperationAcceptedDto {
    return { documentId, operationId, status };
  }
}
