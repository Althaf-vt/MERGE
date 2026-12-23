import { AdminPermission, AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import { KnowledgeChatPrincipalType } from '../../domain/interfaces/knowledge-chat-thread.types';
import { KnowledgeChatThreadSummaryDto } from '../dtos/knowledge-chat-thread.dto';

export const LIST_KNOWLEDGE_CHAT_THREADS_USE_CASE = 'LIST_KNOWLEDGE_CHAT_THREADS_USE_CASE';

export interface ListKnowledgeChatThreadsCommand {
  readonly principalType: KnowledgeChatPrincipalType;
  readonly principalId: string;
  readonly adminRole?: AdminRole;
  readonly adminPermissions?: readonly AdminPermission[];
  readonly limit?: number;
}

export interface IListKnowledgeChatThreadsUseCase {
  execute(command: ListKnowledgeChatThreadsCommand): Promise<readonly KnowledgeChatThreadSummaryDto[]>;
}
