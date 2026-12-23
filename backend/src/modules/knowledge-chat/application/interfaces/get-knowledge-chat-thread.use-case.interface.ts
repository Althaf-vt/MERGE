import { AdminPermission, AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import { KnowledgeChatPrincipalType } from '../../domain/interfaces/knowledge-chat-thread.types';
import { KnowledgeChatThreadDetailDto } from '../dtos/knowledge-chat-thread.dto';

export const GET_KNOWLEDGE_CHAT_THREAD_USE_CASE = 'GET_KNOWLEDGE_CHAT_THREAD_USE_CASE';

export interface GetKnowledgeChatThreadCommand {
  readonly threadId: string;
  readonly principalType: KnowledgeChatPrincipalType;
  readonly principalId: string;
  readonly adminRole?: AdminRole;
  readonly adminPermissions?: readonly AdminPermission[];
}

export interface IGetKnowledgeChatThreadUseCase {
  execute(command: GetKnowledgeChatThreadCommand): Promise<KnowledgeChatThreadDetailDto>;
}
