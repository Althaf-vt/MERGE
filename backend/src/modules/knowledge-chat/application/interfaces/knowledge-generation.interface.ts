export const KNOWLEDGE_GENERATION_PORT = 'KNOWLEDGE_GENERATION_PORT';

export interface KnowledgeGenerationPromptInput {
  readonly systemPrompt: string;
  readonly userPrompt: string;
  readonly maxOutputTokens: number;
  readonly signal?: AbortSignal;
}

export interface KnowledgeGenerationResult {
  readonly rawText: string;
  readonly model: string;
  readonly finishReason: string | null;
}

export interface IKnowledgeGenerationPort {
  generateAnswer(input: KnowledgeGenerationPromptInput): Promise<KnowledgeGenerationResult>;
}
