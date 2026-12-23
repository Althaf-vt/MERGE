import { AdminPermission, AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import {
  KNOWLEDGE_ADMIN_ACCESS_GROUPS,
  KNOWLEDGE_MEMBER_ACCESS_GROUP,
} from '../../domain/constants/knowledge-access-groups.constant';
import {
  KNOWLEDGE_CHAT_PIPELINE_LIMITS,
  KNOWLEDGE_CHAT_PROMPT,
  KNOWLEDGE_CONTROL_CHAR_BOUNDS,
  KNOWLEDGE_MIXED_QUESTION_INDICATORS,
  KNOWLEDGE_NAVIGATION_RULES,
  KNOWLEDGE_SAFETY_PATTERNS,
} from '../../domain/constants/knowledge-chat-pipeline.constant';
import {
  KNOWLEDGE_CHAT_PRINCIPAL_TYPES,
  KNOWLEDGE_CHAT_THREAD_MESSAGE_ROLES,
} from '../../domain/constants/knowledge-chat-thread.constant';
import { KnowledgeAudience } from '../../domain/interfaces/knowledge-catalog.types';
import {
  AskKnowledgeQuestionCommand,
  KnowledgeChatHistoryTurn,
} from '../interfaces/ask-knowledge-question.use-case.interface';
import { KnowledgePrincipalScopeContext } from '../interfaces/knowledge-chat-scope.interface';
import { NumberedKnowledgeExcerpt } from '../interfaces/knowledge-evidence-verifier.interface';

export function stripControlChars(value: string): string {
  return Array.from(value)
    .filter((char) => {
      const code = char.charCodeAt(0);
      return !(
        code <= KNOWLEDGE_CONTROL_CHAR_BOUNDS.C0_END_BEFORE_TAB ||
        code === KNOWLEDGE_CONTROL_CHAR_BOUNDS.VERTICAL_TAB ||
        code === KNOWLEDGE_CONTROL_CHAR_BOUNDS.FORM_FEED ||
        (code >= KNOWLEDGE_CONTROL_CHAR_BOUNDS.C0_RESUME_AFTER_CR && code <= KNOWLEDGE_CONTROL_CHAR_BOUNDS.C0_END) ||
        code === KNOWLEDGE_CONTROL_CHAR_BOUNDS.DEL
      );
    })
    .join('');
}

export function resolveKnowledgeScope(context: KnowledgePrincipalScopeContext): {
  allowedAudiences: readonly KnowledgeAudience[];
  allowedGroups: readonly string[];
} {
  if (context.principalType === KNOWLEDGE_CHAT_PRINCIPAL_TYPES.MEMBER) {
    return {
      allowedAudiences: [KNOWLEDGE_CHAT_PRINCIPAL_TYPES.MEMBER],
      allowedGroups: [KNOWLEDGE_MEMBER_ACCESS_GROUP],
    };
  }

  const perms = new Set<AdminPermission>(context.adminPermissions ?? []);
  const isSuperAdmin = context.adminRole === AdminRole.SUPER_ADMIN;
  const adminGroups = KNOWLEDGE_ADMIN_ACCESS_GROUPS.filter(
    (rule) => isSuperAdmin || rule.requiredPermissions.every((perm) => perms.has(perm)),
  )
    .map((rule) => rule.groupId)
    .sort();

  return {
    allowedAudiences:
      adminGroups.length > 0
        ? [KNOWLEDGE_CHAT_PRINCIPAL_TYPES.MEMBER, KNOWLEDGE_CHAT_PRINCIPAL_TYPES.ADMIN]
        : [KNOWLEDGE_CHAT_PRINCIPAL_TYPES.MEMBER],
    allowedGroups: [KNOWLEDGE_MEMBER_ACCESS_GROUP, ...adminGroups],
  };
}

export function matchKnowledgeNavigation(question: string, command: AskKnowledgeQuestionCommand) {
  const normalized = question.toLowerCase();
  const perms = new Set<AdminPermission>(command.adminPermissions ?? []);
  const isSuperAdmin = command.adminRole === AdminRole.SUPER_ADMIN;

  return KNOWLEDGE_NAVIGATION_RULES.find((rule) => {
    if (rule.adminOnly && command.principalType !== KNOWLEDGE_CHAT_PRINCIPAL_TYPES.ADMIN) return false;
    if (rule.requiredAdminPermission && !isSuperAdmin && !perms.has(rule.requiredAdminPermission)) return false;
    return rule.keywords.some((kw) => normalized.includes(kw));
  });
}

export function isMixedKnowledgeQuestion(question: string): boolean {
  const normalized = question.toLowerCase();
  return KNOWLEDGE_MIXED_QUESTION_INDICATORS.some((indicator) => normalized.includes(indicator));
}

export function sanitizeKnowledgeHistory(
  history?: readonly KnowledgeChatHistoryTurn[],
): readonly KnowledgeChatHistoryTurn[] {
  if (!history || history.length === 0) return [];
  return history
    .slice(-KNOWLEDGE_CHAT_PIPELINE_LIMITS.MAX_HISTORY_TURNS)
    .map((turn) => ({
      role: turn.role,
      text: stripControlChars(turn.text).slice(0, KNOWLEDGE_CHAT_PIPELINE_LIMITS.MAX_HISTORY_MESSAGE_CHARS).trim(),
    }))
    .filter(
      (turn) =>
        turn.text.length > 0 &&
        !KNOWLEDGE_SAFETY_PATTERNS.PROMPT_INJECTION.some((pattern) => pattern.test(turn.text)) &&
        !KNOWLEDGE_SAFETY_PATTERNS.SENSITIVE_DATA.some((pattern) => pattern.test(turn.text)),
    );
}

export function buildKnowledgeRetrievalQuery(
  cleanQuestion: string,
  topic: string | undefined,
  history: readonly KnowledgeChatHistoryTurn[],
): string {
  const base = topic ? `${topic}: ${cleanQuestion}` : cleanQuestion;
  const isShortFollowUp = cleanQuestion.split(/\s+/).length <= KNOWLEDGE_CHAT_PIPELINE_LIMITS.SHORT_FOLLOW_UP_MAX_WORDS;
  if (!isShortFollowUp || history.length === 0) return base;
  const lastUserTurn = [...history].reverse().find((turn) => turn.role === KNOWLEDGE_CHAT_THREAD_MESSAGE_ROLES.USER);
  return lastUserTurn ? `${lastUserTurn.text} — ${base}` : base;
}

export function buildKnowledgeUserPrompt(
  question: string,
  excerpts: readonly NumberedKnowledgeExcerpt[],
  history: readonly KnowledgeChatHistoryTurn[],
): string {
  const formattedExcerpts =
    excerpts.length > 0
      ? excerpts
          .map((item) => `[${item.sourceId}] ${KNOWLEDGE_CHAT_PROMPT.EXCERPT_MARKER} ${item.passage.text}`)
          .join('\n\n')
      : KNOWLEDGE_CHAT_PROMPT.EMPTY_EXCERPTS_LABEL;
  const historyBlock =
    history.length > 0
      ? `${KNOWLEDGE_CHAT_PROMPT.RECENT_CONVERSATION_HEADER}\n${history.map((t) => `${t.role}: ${t.text}`).join('\n')}\n\n`
      : '';
  return `${historyBlock}${KNOWLEDGE_CHAT_PROMPT.QUESTION_LABEL} ${question}\n\n${KNOWLEDGE_CHAT_PROMPT.EXCERPTS_HEADER}\n${formattedExcerpts}`;
}
