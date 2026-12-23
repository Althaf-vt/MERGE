import { AdminPermission, AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import {
  KnowledgeChatPrincipalType,
  KnowledgeChatThreadMessageRole,
} from '../../domain/interfaces/knowledge-chat-thread.types';
import { KnowledgeAskResponseDto } from '../dtos/knowledge-ask.dto';

export const ASK_KNOWLEDGE_QUESTION_USE_CASE = 'ASK_KNOWLEDGE_QUESTION_USE_CASE';

export interface KnowledgeChatHistoryTurn {
  readonly role: KnowledgeChatThreadMessageRole;
  readonly text: string;
}

export interface AskKnowledgeQuestionCommand {
  readonly requestId?: string;
  readonly principalType: KnowledgeChatPrincipalType;
  readonly principalId: string;
  readonly adminRole?: AdminRole;
  readonly adminPermissions?: readonly AdminPermission[];
  readonly threadId?: string;
  readonly question: string;
  readonly topic?: string;
  readonly history?: readonly KnowledgeChatHistoryTurn[];
  readonly signal?: AbortSignal;
}

export interface IAskKnowledgeQuestionUseCase {
  execute(command: AskKnowledgeQuestionCommand): Promise<KnowledgeAskResponseDto>;
}
