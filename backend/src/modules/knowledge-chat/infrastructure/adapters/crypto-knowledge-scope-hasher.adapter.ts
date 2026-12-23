import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { KnowledgePrincipalScopeContext } from '../../application/interfaces/knowledge-chat-scope.interface';
import { IKnowledgeScopeHasherPort } from '../../application/interfaces/knowledge-scope-hasher.interface';
import { resolveKnowledgeScope } from '../../application/use-cases/knowledge-ask-pipeline.helper';
import {
  KNOWLEDGE_SCOPE_HASH_ALGORITHM,
  KNOWLEDGE_SCOPE_HASH_DIGEST_ENCODING,
} from '../constants/knowledge-scope-hasher.constant';

@Injectable()
export class CryptoKnowledgeScopeHasherAdapter implements IKnowledgeScopeHasherPort {
  hashScope(context: KnowledgePrincipalScopeContext): string {
    const { allowedGroups } = resolveKnowledgeScope(context);
    return createHash(KNOWLEDGE_SCOPE_HASH_ALGORITHM)
      .update(
        JSON.stringify({
          principalType: context.principalType,
          groups: allowedGroups,
        }),
      )
      .digest(KNOWLEDGE_SCOPE_HASH_DIGEST_ENCODING);
  }
}
