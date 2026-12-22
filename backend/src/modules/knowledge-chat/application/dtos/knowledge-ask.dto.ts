import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import {
  KnowledgeChatOutcome,
  KnowledgeCitation,
  KnowledgeNavigationTarget,
} from '../../domain/interfaces/knowledge-chat.types';
import {
  KNOWLEDGE_ALLOWED_TOPICS,
  KNOWLEDGE_CHAT_PIPELINE_LIMITS,
} from '../../domain/constants/knowledge-chat-pipeline.constant';

export class AskKnowledgeQuestionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(KNOWLEDGE_CHAT_PIPELINE_LIMITS.MAX_QUESTION_CHARS)
  question: string;

  @IsOptional()
  @IsString()
  @MaxLength(KNOWLEDGE_CHAT_PIPELINE_LIMITS.MAX_TOPIC_LENGTH)
  @IsIn(KNOWLEDGE_ALLOWED_TOPICS)
  topic?: string;
}

export class KnowledgeNavigationLinkDto {
  target: KnowledgeNavigationTarget;
  label: string;
}

export class KnowledgeAskResponseDto {
  requestId: string;
  outcome: KnowledgeChatOutcome;
  answer: string;
  citations: readonly KnowledgeCitation[];
  navigation: readonly KnowledgeNavigationLinkDto[];
}
