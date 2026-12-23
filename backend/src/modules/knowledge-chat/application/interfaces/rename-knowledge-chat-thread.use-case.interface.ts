import { AdminPermission, AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import { KnowledgeChatPrincipalType } from '../../domain/interfaces/knowledge-chat-thread.types';
import { KnowledgeChatThreadSummaryDto } from '../dtos/knowledge-chat-thread.dto';

export const RENAME_KNOWLEDGE_CHAT_THREAD_USE_CASE = 'RENAME_KNOWLEDGE_CHAT_THREAD_USE_CASE';

export interface RenameKnowledgeChatThreadCommand {
  readonly threadId: string;
  readonly principalType: KnowledgeChatPrincipalType;
  readonly principalId: string;
  readonly adminRole?: AdminRole;
  readonly adminPermissions?: readonly AdminPermission[];
  readonly title: string;
}

export interface IRenameKnowledgeChatThreadUseCase {
  execute(command: RenameKnowledgeChatThreadCommand): Promise<KnowledgeChatThreadSummaryDto>;
}
