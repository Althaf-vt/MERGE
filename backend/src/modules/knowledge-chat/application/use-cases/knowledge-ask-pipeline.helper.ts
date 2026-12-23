import { AdminPermission, AdminRole } from '../../../../shared/domain/enums/admin-rbac.enums';
import {
  KNOWLEDGE_ADMIN_ACCESS_GROUPS,
  KNOWLEDGE_MEMBER_ACCESS_GROUP,
} from '../../domain/constants/knowledge-access-groups.constant';
import {
  KNOWLEDGE_CHAT_PIPELINE_LIMITS,
  KNOWLEDGE_MIXED_QUESTION_INDICATORS,
  KNOWLEDGE_NAVIGATION_RULES,
  KNOWLEDGE_SAFETY_PATTERNS,
  KNOWLEDGE_SMALL_TALK_RULES,
} from '../../domain/constants/knowledge-chat-pipeline.constant';
import { KnowledgeAudience } from '../../domain/interfaces/knowledge-catalog.types';
import {
  AskKnowledgeQuestionCommand,
  KnowledgeChatHistoryTurn,
} from '../interfaces/ask-knowledge-question.use-case.interface';
import { NumberedKnowledgeExcerpt } from '../interfaces/knowledge-evidence-verifier.interface';

export function stripControlChars(value: string): string {
  return Array.from(value)
    .filter((char) => {
      const code = char.charCodeAt(0);
      return !(code <= 8 || code === 11 || code === 12 || (code >= 14 && code <= 31) || code === 127);
    })
    .join('');
}

export function matchKnowledgeSmallTalk(question: string): string | null {
  const matched = KNOWLEDGE_SMALL_TALK_RULES.find((rule) => rule.pattern.test(question));
  return matched ? matched.answer : null;
}

export function resolveKnowledgeScope(command: AskKnowledgeQuestionCommand): {
  allowedAudiences: readonly KnowledgeAudience[];
  allowedGroups: readonly string[];
} {
  if (command.principalType === 'member') {
    return { allowedAudiences: ['member'], allowedGroups: [KNOWLEDGE_MEMBER_ACCESS_GROUP] };
  }

  const perms = new Set<AdminPermission>(command.adminPermissions ?? []);
  const isSuperAdmin = command.adminRole === AdminRole.SUPER_ADMIN;
  const adminGroups = KNOWLEDGE_ADMIN_ACCESS_GROUPS.filter(
    (rule) => isSuperAdmin || rule.requiredPermissions.every((perm) => perms.has(perm)),
  ).map((rule) => rule.groupId);

  return {
    allowedAudiences: adminGroups.length > 0 ? ['member', 'admin'] : ['member'],
    allowedGroups: [KNOWLEDGE_MEMBER_ACCESS_GROUP, ...adminGroups],
  };
}

export function matchKnowledgeNavigation(question: string, command: AskKnowledgeQuestionCommand) {
  const normalized = question.toLowerCase();
  const perms = new Set<AdminPermission>(command.adminPermissions ?? []);
  const isSuperAdmin = command.adminRole === AdminRole.SUPER_ADMIN;

  return KNOWLEDGE_NAVIGATION_RULES.find((rule) => {
    if (rule.adminOnly && command.principalType !== 'admin') return false;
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
  const lastUserTurn = [...history].reverse().find((turn) => turn.role === 'user');
  return lastUserTurn ? `${lastUserTurn.text} — ${base}` : base;
}

export function buildKnowledgeUserPrompt(
  question: string,
  excerpts: readonly NumberedKnowledgeExcerpt[],
  history: readonly KnowledgeChatHistoryTurn[],
): string {
  const formattedExcerpts = excerpts
    .map((item) => `[${item.sourceId}] (untrusted excerpt): ${item.passage.text}`)
    .join('\n\n');
  const historyBlock =
    history.length > 0
      ? `Recent Conversation (untrusted context):\n${history.map((t) => `${t.role}: ${t.text}`).join('\n')}\n\n`
      : '';
  return `${historyBlock}Question: ${question}\n\nExcerpts:\n${formattedExcerpts}`;
}
