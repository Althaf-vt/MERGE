export const KNOWLEDGE_ID_GENERATOR_PORT = 'KNOWLEDGE_ID_GENERATOR_PORT';

export interface IKnowledgeIdGeneratorPort {
  generateId(): string;
}
