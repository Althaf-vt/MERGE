import { KnowledgeDocument } from '../../../domain/entities/knowledge-document.entity';
import { KnowledgeCatalogDocument, KnowledgeCatalogEntry } from '../../../domain/interfaces/knowledge-catalog.types';

export class KnowledgeCatalogPersistenceMapper {
  static toDomain(entry: KnowledgeCatalogEntry): KnowledgeDocument {
    return KnowledgeDocument.reconstitute(entry);
  }

  static toDomainList(entries: readonly KnowledgeCatalogEntry[]): KnowledgeDocument[] {
    return entries.map((entry) => KnowledgeCatalogPersistenceMapper.toDomain(entry));
  }

  static toCatalogEntry(entity: KnowledgeDocument): KnowledgeCatalogEntry {
    return entity.toSnapshot();
  }

  static toCatalogDocument(
    version: number,
    updatedAt: string,
    entities: readonly KnowledgeDocument[],
  ): KnowledgeCatalogDocument {
    return {
      version,
      updatedAt,
      entries: entities.map((entity) => KnowledgeCatalogPersistenceMapper.toCatalogEntry(entity)),
    };
  }
}
