export const KNOWLEDGE_DOCUMENT_PROCESSOR_PORT = 'KNOWLEDGE_DOCUMENT_PROCESSOR_PORT';

export interface SplitKnowledgeDocumentInput {
  readonly documentId: string;
  readonly title: string;
  readonly mimeType: string;
  readonly buffer: Buffer;
}

export interface KnowledgeTextChunk {
  readonly ordinal: number;
  readonly text: string;
  readonly section: string | null;
  readonly page: number | null;
}

export interface IKnowledgeDocumentProcessorPort {
  splitDocument(input: SplitKnowledgeDocumentInput): Promise<readonly KnowledgeTextChunk[]>;
}
