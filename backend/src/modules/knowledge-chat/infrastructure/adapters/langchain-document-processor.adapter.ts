import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';
import { Injectable } from '@nestjs/common';
import { ErrorCode } from '../../../../shared/domain/enums/error-code.enum';
import { DomainException } from '../../../../shared/domain/exceptions/domain.exception';
import {
  IKnowledgeDocumentProcessorPort,
  KnowledgeTextChunk,
  SplitKnowledgeDocumentInput,
} from '../../application/interfaces/knowledge-document-processor.interface';
import {
  KNOWLEDGE_LANGCHAIN_CONSTANTS,
  KNOWLEDGE_LANGCHAIN_ERRORS,
} from '../constants/knowledge-langchain-adapters.constant';

function extractTextFromPdfBuffer(buffer: Buffer): string {
  const raw = buffer.toString(KNOWLEDGE_LANGCHAIN_CONSTANTS.PDF_BUFFER_ENCODING);
  if (!raw.startsWith(KNOWLEDGE_LANGCHAIN_CONSTANTS.PDF_HEADER_MARKER)) {
    throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_LANGCHAIN_ERRORS.EMPTY_OR_UNREADABLE_DOCUMENT);
  }
  const matches = raw.match(/\(([^()\\]|\\.)+\)/g) ?? [];
  const extracted = matches
    .map((token) => token.slice(1, -1).replace(/\\([()\\])/g, '$1'))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
  return extracted;
}

function detectNearestHeading(text: string): string | null {
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith(KNOWLEDGE_LANGCHAIN_CONSTANTS.MARKDOWN_HEADING_PREFIX)) {
      const heading = trimmed.replace(/^#+\s*/, '').trim();
      if (heading) return heading;
    }
  }
  return null;
}

@Injectable()
export class LangchainDocumentProcessorAdapter implements IKnowledgeDocumentProcessorPort {
  private readonly splitter = new RecursiveCharacterTextSplitter({
    chunkSize: KNOWLEDGE_LANGCHAIN_CONSTANTS.CHUNK_SIZE_CHARS,
    chunkOverlap: KNOWLEDGE_LANGCHAIN_CONSTANTS.CHUNK_OVERLAP_CHARS,
  });

  async splitDocument(input: SplitKnowledgeDocumentInput): Promise<readonly KnowledgeTextChunk[]> {
    if (!KNOWLEDGE_LANGCHAIN_CONSTANTS.SUPPORTED_MIME_TYPES.includes(input.mimeType)) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_LANGCHAIN_ERRORS.UNSUPPORTED_FILE_FORMAT);
    }

    if (!Buffer.isBuffer(input.buffer) || input.buffer.length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_LANGCHAIN_ERRORS.EMPTY_OR_UNREADABLE_DOCUMENT);
    }

    const rawText =
      input.mimeType === KNOWLEDGE_LANGCHAIN_CONSTANTS.MIME_PDF
        ? extractTextFromPdfBuffer(input.buffer)
        : input.buffer.toString(KNOWLEDGE_LANGCHAIN_CONSTANTS.TEXT_ENCODING).trim();

    if (!rawText) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_LANGCHAIN_ERRORS.EMPTY_OR_UNREADABLE_DOCUMENT);
    }

    const splitDocs = await this.splitter.createDocuments([rawText]);
    if (splitDocs.length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_LANGCHAIN_ERRORS.EMPTY_OR_UNREADABLE_DOCUMENT);
    }
    if (splitDocs.length > KNOWLEDGE_LANGCHAIN_CONSTANTS.MAX_CHUNKS_PER_DOCUMENT) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_LANGCHAIN_ERRORS.DOCUMENT_EXCEEDS_CHUNK_LIMIT);
    }

    let lastHeading: string | null = null;
    const chunks: KnowledgeTextChunk[] = [];
    for (let index = 0; index < splitDocs.length; index += 1) {
      const content = splitDocs[index].pageContent.trim();
      if (!content) continue;
      const heading = detectNearestHeading(content);
      if (heading) lastHeading = heading;
      chunks.push({
        ordinal: chunks.length,
        text: content,
        section: lastHeading,
        page: null,
      });
    }

    if (chunks.length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_LANGCHAIN_ERRORS.EMPTY_OR_UNREADABLE_DOCUMENT);
    }

    return chunks;
  }
}
