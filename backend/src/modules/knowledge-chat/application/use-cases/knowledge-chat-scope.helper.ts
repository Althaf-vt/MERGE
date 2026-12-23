import { createHash } from 'crypto';
import { AdminPermission, AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import {
  KNOWLEDGE_ADMIN_ACCESS_GROUPS,
  KNOWLEDGE_MEMBER_ACCESS_GROUP,
} from '../../domain/constants/knowledge-access-groups.constant';
import { KNOWLEDGE_CHAT_PRINCIPAL_TYPES } from '../../domain/constants/knowledge-chat-thread.constant';
import { KnowledgePrincipalScopeContext } from '../interfaces/knowledge-chat-scope.interface';

export function computeKnowledgeScopeHash(context: KnowledgePrincipalScopeContext): string {
  if (context.principalType === KNOWLEDGE_CHAT_PRINCIPAL_TYPES.MEMBER) {
    return createHash('sha256')
      .update(
        JSON.stringify({
          principalType: KNOWLEDGE_CHAT_PRINCIPAL_TYPES.MEMBER,
          groups: [KNOWLEDGE_MEMBER_ACCESS_GROUP],
        }),
      )
      .digest('hex');
  }

  const perms = new Set<AdminPermission>(context.adminPermissions ?? []);
  const isSuperAdmin = context.adminRole === AdminRole.SUPER_ADMIN;
  const adminGroups = KNOWLEDGE_ADMIN_ACCESS_GROUPS.filter(
    (rule) => isSuperAdmin || rule.requiredPermissions.every((perm) => perms.has(perm)),
  )
    .map((rule) => rule.groupId)
    .sort();

  return createHash('sha256')
    .update(
      JSON.stringify({
        principalType: KNOWLEDGE_CHAT_PRINCIPAL_TYPES.ADMIN,
        groups: [KNOWLEDGE_MEMBER_ACCESS_GROUP, ...adminGroups],
      }),
    )
    .digest('hex');
}
