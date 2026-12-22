export const KNOWLEDGE_RATE_LIMIT_PORT = 'KNOWLEDGE_RATE_LIMIT_PORT';

export type KnowledgeQuotaScope = 'embedding' | 'generation';

export interface IKnowledgeRateLimitPort {
  acquireSessionSlot(principalKey: string, maxConcurrent: number): Promise<() => Promise<void>>;
  reserveProviderQuota(scope: KnowledgeQuotaScope, rpm: number, rpd: number): Promise<void>;
}
