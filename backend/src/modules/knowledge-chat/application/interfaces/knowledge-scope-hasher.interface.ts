import { KnowledgePrincipalScopeContext } from './knowledge-chat-scope.interface';

export const KNOWLEDGE_SCOPE_HASHER_PORT = 'KNOWLEDGE_SCOPE_HASHER_PORT';

export interface IKnowledgeScopeHasherPort {
  hashScope(context: KnowledgePrincipalScopeContext): string;
}
