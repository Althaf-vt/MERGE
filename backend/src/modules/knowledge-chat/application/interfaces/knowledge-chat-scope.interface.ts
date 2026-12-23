import { AdminPermission, AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import { KnowledgeChatPrincipalType } from '../../domain/interfaces/knowledge-chat-thread.types';

export interface KnowledgePrincipalScopeContext {
  readonly principalType: KnowledgeChatPrincipalType;
  readonly adminRole?: AdminRole;
  readonly adminPermissions?: readonly AdminPermission[];
}
