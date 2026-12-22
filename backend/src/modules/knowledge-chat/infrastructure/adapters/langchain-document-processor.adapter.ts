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
import { ExtractedTextSegment } from './interfaces/extracted-text-segment.interface';
import { detectNearestHeading, extractDocxText, extractPdfSegments } from './langchain-document-extractor.helper';

@Injectable()
export class LangchainDocumentProcessorAdapter implements IKnowledgeDocumentProcessorPort {
  private readonly _splitter = new RecursiveCharacterTextSplitter({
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

    const segments = await this._extractSegments(input.mimeType, input.buffer);
    if (segments.length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_LANGCHAIN_ERRORS.EMPTY_OR_UNREADABLE_DOCUMENT);
    }

    let lastHeading: string | null = null;
    const chunks: KnowledgeTextChunk[] = [];

    for (const segment of segments) {
      const splitDocs = await this._splitter.createDocuments([segment.text]);
      for (const splitDoc of splitDocs) {
        const content = splitDoc.pageContent.trim();
        if (!content) continue;
        const heading = detectNearestHeading(content);
        if (heading) lastHeading = heading;
        chunks.push({ ordinal: chunks.length, text: content, section: lastHeading, page: segment.page });
        if (chunks.length > KNOWLEDGE_LANGCHAIN_CONSTANTS.MAX_CHUNKS_PER_DOCUMENT) {
          throw new DomainException(
            ErrorCode.VALIDATION_FAILED,
            KNOWLEDGE_LANGCHAIN_ERRORS.DOCUMENT_EXCEEDS_CHUNK_LIMIT,
          );
        }
      }
    }

    if (chunks.length === 0) {
      throw new DomainException(ErrorCode.VALIDATION_FAILED, KNOWLEDGE_LANGCHAIN_ERRORS.EMPTY_OR_UNREADABLE_DOCUMENT);
    }

    return chunks;
  }

  private async _extractSegments(mimeType: string, buffer: Buffer): Promise<readonly ExtractedTextSegment[]> {
    if (mimeType === KNOWLEDGE_LANGCHAIN_CONSTANTS.MIME_PDF) {
      return extractPdfSegments(buffer);
    }
    const text =
      mimeType === KNOWLEDGE_LANGCHAIN_CONSTANTS.MIME_DOCX
        ? extractDocxText(buffer)
        : buffer.toString(KNOWLEDGE_LANGCHAIN_CONSTANTS.TEXT_ENCODING).trim();

    return text ? [{ text, page: null }] : [];
  }
}
