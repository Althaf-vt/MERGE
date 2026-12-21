import { KnowledgeAudience } from '../../../domain/interfaces/knowledge-catalog.types';

export interface AtlasProjectedChunkRow {
  readonly chunk_id: string;
  readonly document_id: string;
  readonly revision: number;
  readonly build_id: string;
  readonly profile_id: string;
  readonly audience: KnowledgeAudience;
  readonly access_group: string;
  readonly text: string;
  readonly score: number;
  readonly citation_title: string;
  readonly citation_section: string | null;
  readonly citation_page: number | null;
  readonly effective_from: Date | null;
  readonly effective_until: Date | null;
}
