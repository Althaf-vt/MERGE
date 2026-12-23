import { AdminPermission, AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import { KnowledgeChatPrincipalType } from '../../domain/interfaces/knowledge-chat-thread.types';

export const DELETE_KNOWLEDGE_CHAT_THREAD_USE_CASE = 'DELETE_KNOWLEDGE_CHAT_THREAD_USE_CASE';

export interface DeleteKnowledgeChatThreadCommand {
  readonly threadId: string;
  readonly principalType: KnowledgeChatPrincipalType;
  readonly principalId: string;
  readonly adminRole?: AdminRole;
  readonly adminPermissions?: readonly AdminPermission[];
}

export interface IDeleteKnowledgeChatThreadUseCase {
  execute(command: DeleteKnowledgeChatThreadCommand): Promise<void>;
}
