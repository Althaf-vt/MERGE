import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { KnowledgePrincipalScopeContext } from '../../application/interfaces/knowledge-chat-scope.interface';
import { IKnowledgeScopeHasherPort } from '../../application/interfaces/knowledge-scope-hasher.interface';
import { resolveKnowledgeScope } from '../../application/use-cases/knowledge-ask-pipeline.helper';

@Injectable()
export class CryptoKnowledgeScopeHasherAdapter implements IKnowledgeScopeHasherPort {
  hashScope(context: KnowledgePrincipalScopeContext): string {
    const { allowedGroups } = resolveKnowledgeScope(context);
    return createHash('sha256')
      .update(
        JSON.stringify({
          principalType: context.principalType,
          groups: allowedGroups,
        }),
      )
      .digest('hex');
  }
}
